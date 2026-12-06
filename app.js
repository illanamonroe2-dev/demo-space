/**
 * KALA SPACE & ROASTERY — Aplikasi Utama & Mesin Validasi (app.js)
 * ---------------------------------------------------------------------------
 * Mengelola seluruh interaksi tanpa reload:
 * - Navigasi antar-modul & indikator operasional live
 * - Modul A: Reservasi ruang & meja dengan logika anti-bentrok ketat
 * - Modul B: Katalog menu F&B, varian harga live, diskon 10%, & keranjang localStorage
 * - Modul C: Kalkulator paket sewa venue, kapasitas dinamis >40 pax, DP 30% & Pelunasan 70%
 * - Modul D: Undangan digital dinamis (?to=Nama+Tamu), simulasi cepat, countdown, & RSVP localStorage
 * - Generator pratinjau pesan WhatsApp real-time
 */

(function () {
  'use strict';

  const DATA = window.KALA_DATA;
  if (!DATA) {
    console.error('Konfigurasi KALA_DATA tidak ditemukan. Pastikan data.js dimuat sebelum app.js.');
    return;
  }

  const STORAGE_KEYS = {
    CART: 'kala_space_fnb_cart_v1',
    FNB_PREFS: 'kala_space_fnb_prefs_v1',
    RSVP: 'kala_space_rsvp_guestbook_v1'
  };

  // =========================================================================
  // UTILITAS FORMAT & WAKTU LOKAL
  // =========================================================================

  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  function formatRupiah(amount) {
    const rounded = Math.round(Number(amount) || 0);
    const isNegative = rounded < 0;
    const formatted = Math.abs(rounded)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (isNegative ? '-Rp' : 'Rp') + formatted;
  }

  function getLocalTodayStr() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  }

  function getLocalFutureDateStr(daysAhead) {
    const target = new Date();
    target.setDate(target.getDate() + (Number(daysAhead) || 0));
    return `${target.getFullYear()}-${pad2(target.getMonth() + 1)}-${pad2(target.getDate())}`;
  }

  function formatDateIndo(dateStr) {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '-';
    const [year, month, day] = dateStr.split('-').map(Number);
    const dateObj = new Date(year, month - 1, day);
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return `${days[dateObj.getDay()]}, ${day} ${months[dateObj.getMonth()]} ${year}`;
  }

  function formatHourLabel(hourInt) {
    return `${pad2(hourInt)}:00`;
  }

  function safeStorageGet(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Abaikan jika mode privat penuh membatasi quota
    }
  }

  function showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'editorial-toast';
    toast.textContent = message;
    container.appendChild(toast);

    window.setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 180ms ease';
      window.setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 200);
    }, 2800);
  }

  async function copyToClipboard(text, toastMessage) {
    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (_err) {
        copied = false;
      }
    }

    if (!copied) {
      const tempArea = document.createElement('textarea');
      tempArea.value = text;
      tempArea.setAttribute('readonly', '');
      tempArea.style.position = 'fixed';
      tempArea.style.left = '-9999px';
      document.body.appendChild(tempArea);
      tempArea.select();
      try {
        copied = document.execCommand('copy');
      } catch (_err) {
        copied = false;
      }
      document.body.removeChild(tempArea);
    }

    if (copied) {
      showToast(toastMessage || 'Berhasil disalin ke papan klip.');
    } else {
      showToast('Gagal menyalin otomatis. Silakan salin teks secara manual.');
    }
  }

  // =========================================================================
  // CENTRAL APPLICATION STATE
  // =========================================================================

  const savedFnbPrefs = safeStorageGet(STORAGE_KEYS.FNB_PREFS, {});

  const state = {
    activeTab: 'modul-a',

    // Modul A: Reservasi Ruang & Meja
    booking: {
      roomId: DATA.spaces[0].id,
      date: getLocalTodayStr(),
      duration: 2,
      startHour: null,
      customerName: '',
      notes: '',
      autoClearedNotice: ''
    },

    // Modul B: Menu Digital & Order F&B
    fnb: {
      activeCategory: 'all',
      selectedVariants: {}, // { [itemId]: [optIdxGroup0, optIdxGroup1, ...] }
      cart: safeStorageGet(STORAGE_KEYS.CART, []),
      orderMode: savedFnbPrefs.orderMode === 'takeaway' ? 'takeaway' : 'dine-in',
      tableNumber: savedFnbPrefs.tableNumber || '',
      pickupTime: savedFnbPrefs.pickupTime || '',
      customerNote: savedFnbPrefs.customerNote || ''
    },

    // Modul C: Kalkulator Paket Sewa Venue
    venue: {
      guests: DATA.venueCalculator.defaultGuests,
      duration: DATA.venueCalculator.defaultDuration,
      roomId: DATA.venueCalculator.rooms[0].id,
      cateringId: 'coffee-break',
      addonIds: new Set(),
      clientName: '',
      preferredDate: getLocalFutureDateStr(7)
    },

    // Modul D: Undangan Digital & RSVP
    invitation: {
      guestName: DATA.invitation.defaultGuestName,
      hasUrlParam: false,
      guestbook: []
    },

    // Payload aktif panel WhatsApp
    whatsapp: {
      isReady: false,
      message: '',
      hint: ''
    }
  };

  // Inisialisasi default pilihan varian per item menu
  DATA.menuItems.forEach((item) => {
    state.fnb.selectedVariants[item.id] = (item.variantGroups || []).map(() => 0);
  });

  // Inisialisasi daftar buku tamu dari localStorage atau data awal
  const storedRsvp = safeStorageGet(STORAGE_KEYS.RSVP, null);
  if (Array.isArray(storedRsvp) && storedRsvp.length > 0) {
    state.invitation.guestbook = storedRsvp;
  } else {
    state.invitation.guestbook = [...DATA.invitation.initialGuestbook];
    safeStorageSet(STORAGE_KEYS.RSVP, state.invitation.guestbook);
  }

  // =========================================================================
  // IDENTITAS STATIS & JAM OPERASIONAL LIVE
  // =========================================================================

  function initBrandStaticInfo() {
    const editionEl = document.getElementById('brandEditionText');
    const waTargetEl = document.getElementById('waTargetDisplay');
    const footerTagline = document.getElementById('footerTagline');
    const footerAddress = document.getElementById('footerAddress');
    const footerWa = document.getElementById('footerWhatsapp');
    const footerEmail = document.getElementById('footerEmail');
    const footerIg = document.getElementById('footerInstagram');

    if (editionEl) editionEl.textContent = DATA.brand.edition;
    if (waTargetEl) waTargetEl.textContent = DATA.brand.whatsappDisplay;
    if (footerTagline) footerTagline.textContent = DATA.brand.tagline;
    if (footerAddress) footerAddress.textContent = DATA.brand.address;
    if (footerWa) footerWa.textContent = DATA.brand.whatsappDisplay;
    if (footerEmail) footerEmail.textContent = DATA.brand.email;
    if (footerIg) footerIg.textContent = DATA.brand.instagram;
  }

  let lastCheckedMinute = -1;

  function updateLiveOperationalClock() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const { openHour, closeHour, timezoneLabel } = DATA.operationalHours;

    const clockEl = document.getElementById('liveClockDisplay');
    const statusEl = document.getElementById('liveOperationalStatus');
    const headerStatusEl = document.getElementById('headerOperationalStatus');

    if (clockEl) {
      clockEl.textContent = `${pad2(hours)}:${pad2(minutes)} ${timezoneLabel}`;
    }

    const isOpen = hours >= openHour && hours < closeHour;
    const statusShortText = isOpen ? 'Buka Sekarang' : 'Tutup Sekarang';
    const hoursRangeText = `${pad2(openHour)}:00–${pad2(closeHour)}:00 ${timezoneLabel}`;

    if (statusEl) {
      statusEl.classList.toggle('is-open', isOpen);
      statusEl.classList.toggle('is-closed', !isOpen);
      const labelSpan = statusEl.querySelector('.status-text') || statusEl.querySelector('span:last-child');
      if (labelSpan) {
        labelSpan.textContent = `${statusShortText} · ${hoursRangeText}`;
      }
    }

    if (headerStatusEl) {
      headerStatusEl.classList.toggle('is-open', isOpen);
      headerStatusEl.classList.toggle('is-closed', !isOpen);
      const headerLabel = headerStatusEl.querySelector('.status-text');
      if (headerLabel) {
        headerLabel.textContent = statusShortText;
      }
    }

    // Jika menit berganti & tanggal reservasi adalah hari ini, segarkan validasi slot jam
    const minuteStamp = hours * 60 + minutes;
    if (lastCheckedMinute !== -1 && minuteStamp !== lastCheckedMinute) {
      if (state.booking.date === getLocalTodayStr()) {
        revalidateBookingSelection();
        renderBookingSlots();
        if (state.activeTab === 'modul-a') updateWhatsAppPanel();
      }
    }
    lastCheckedMinute = minuteStamp;
  }

  // =========================================================================
  // NAVIGASI ANTAR-MODUL (TANPA RELOAD)
  // =========================================================================

  function switchTab(tabId, options = {}) {
    const validTabs = ['modul-a', 'modul-b', 'modul-c', 'modul-d'];
    if (!validTabs.includes(tabId)) return;

    state.activeTab = tabId;

    // Update tombol tab utama
    document.querySelectorAll('.module-tab').forEach((btn) => {
      const isMatch = btn.getAttribute('data-tab') === tabId;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    // Update indikator navigasi header
    document.querySelectorAll('.nav-tab-trigger').forEach((btn) => {
      const isMatch = btn.getAttribute('data-goto-tab') === tabId;
      btn.classList.toggle('is-active', isMatch);
    });

    // Tampilkan panel modul aktif
    validTabs.forEach((id) => {
      const panel = document.getElementById(id);
      if (!panel) return;
      const isMatch = id === tabId;
      panel.hidden = !isMatch;
      panel.classList.toggle('is-active', isMatch);
    });

    // Atur visibilitas panel pratinjau WhatsApp (aktif untuk Modul A, B, C; spread penuh untuk Modul D)
    const workspaceGrid = document.getElementById('workspaceGrid');
    const waAside = document.getElementById('waPreviewAside');
    const isInvitationTab = tabId === 'modul-d';

    if (workspaceGrid) {
      workspaceGrid.classList.toggle('is-full-spread', isInvitationTab);
    }
    if (waAside) {
      waAside.hidden = isInvitationTab;
    }

    if (!isInvitationTab) {
      updateWhatsAppPanel();
    }

    // Tutup drawer mobile bila terbuka
    closeMobileDrawer();

    if (options.scrollToWorkspace) {
      const section = document.getElementById('sistem-interaktif');
      if (section) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function closeMobileDrawer() {
    const drawer = document.getElementById('mobileDrawer');
    const toggle = document.getElementById('mobileMenuToggle');
    if (drawer) drawer.hidden = true;
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }

  function initNavigationListeners() {
    document.querySelectorAll('.module-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab');
        switchTab(target, { scrollToWorkspace: false });
      });
    });

    document.querySelectorAll('[data-goto-tab]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const target = trigger.getAttribute('data-goto-tab');
        switchTab(target, { scrollToWorkspace: true });
      });
    });

    document.querySelectorAll('[data-close-drawer]').forEach((el) => {
      el.addEventListener('click', closeMobileDrawer);
    });

    const mobileToggle = document.getElementById('mobileMenuToggle');
    const mobileDrawer = document.getElementById('mobileDrawer');
    if (mobileToggle && mobileDrawer) {
      mobileToggle.addEventListener('click', () => {
        const willOpen = mobileDrawer.hidden;
        mobileDrawer.hidden = !willOpen;
        mobileToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    }
  }

  // =========================================================================
  // MODUL A: RESERVASI RUANG & MEJA (LOGIKA SLOT ANTI-BENTROK)
  // =========================================================================

  function getSelectedSpace() {
    return DATA.spaces.find((s) => s.id === state.booking.roomId) || DATA.spaces[0];
  }

  function getBookedHoursSet(roomId, dateStr) {
    const roomCfg = DATA.bookedSlots[roomId];
    if (!roomCfg) return new Set();

    if (roomCfg.dateOverrides && Array.isArray(roomCfg.dateOverrides[dateStr])) {
      return new Set(roomCfg.dateOverrides[dateStr]);
    }

    if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-').map(Number);
      const dayOfWeek = new Date(y, m - 1, d).getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      if (isWeekend && Array.isArray(roomCfg.weekendBookedHours)) {
        return new Set(roomCfg.weekendBookedHours);
      }
    }

    return new Set(roomCfg.defaultBookedHours || []);
  }

  /**
   * Mengevaluasi kelayakan satu slot jam mulai berdasarkan:
   * 1. Tanggal valid (>= hari ini)
   * 2. Jika tanggal === hari ini, jam yang sudah lewat dari waktu lokal perangkat terkunci
   * 3. Slot yang berstatus booked terkunci
   * 4. Jika jam mulai + durasi > jam tutup (22:00), slot terkunci
   * 5. Jika rentang [jam mulai .. jam mulai + durasi - 1] menabrak slot booked berikutnya, terkunci
   */
  function evaluateSlotStatus(hour, roomId, dateStr, duration) {
    const todayStr = getLocalTodayStr();
    const { closeHour } = DATA.operationalHours;

    if (!dateStr || dateStr < todayStr) {
      return { valid: false, type: 'past-date', label: 'Tanggal Lewat' };
    }

    // 1. Cek waktu lokal perangkat jika tanggal adalah hari ini
    if (dateStr === todayStr) {
      const now = new Date();
      const nowTotalMinutes = now.getHours() * 60 + now.getMinutes();
      const slotStartMinutes = hour * 60;
      if (slotStartMinutes <= nowTotalMinutes) {
        return { valid: false, type: 'passed', label: 'Sudah Lewat' };
      }
    }

    const bookedSet = getBookedHoursSet(roomId, dateStr);

    // 2. Cek apakah jam mulai tersebut memang sudah terisi (booked)
    if (bookedSet.has(hour)) {
      return { valid: false, type: 'booked', label: 'Terisi' };
    }

    // 3. Cek batas jam tutup operasional (22:00)
    if (hour + duration > closeHour) {
      return { valid: false, type: 'exceeds-close', label: `Lewat ${pad2(closeHour)}:00` };
    }

    // 4. Cek bentrokan durasi dengan slot terisi (booked) pada jam-jam berikutnya
    for (let nextH = hour + 1; nextH < hour + duration; nextH += 1) {
      if (bookedSet.has(nextH)) {
        return {
          valid: false,
          type: 'conflict',
          label: `Bentrok ${pad2(nextH)}:00`
        };
      }
    }

    return { valid: true, type: 'available', label: 'Tersedia' };
  }

  function revalidateBookingSelection() {
    state.booking.autoClearedNotice = '';
    if (state.booking.startHour === null) return;

    const check = evaluateSlotStatus(
      state.booking.startHour,
      state.booking.roomId,
      state.booking.date,
      state.booking.duration
    );

    if (!check.valid) {
      const prevLabel = formatHourLabel(state.booking.startHour);
      state.booking.startHour = null;
      state.booking.autoClearedNotice = `Slot pukul ${prevLabel} tidak lagi tersedia (${check.label}) untuk pilihan ruang/durasi ini. Silakan pilih jam mulai lain.`;
    }
  }

  function renderRoomSelector() {
    const container = document.getElementById('roomSelectorList');
    if (!container) return;

    container.innerHTML = '';
    DATA.spaces.forEach((space) => {
      const isSelected = space.id === state.booking.roomId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `room-option${isSelected ? ' is-selected' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');

      const highlightsHtml = (space.highlights || [])
        .map((tag) => `<span>${tag}</span>`)
        .join('');

      btn.innerHTML = `
        <div>
          <div class="room-opt-top">
            <span class="room-code tabular-nums">${space.code}</span>
            <strong class="room-name">${space.name}</strong>
            <span class="room-badge">${space.capacityLabel}</span>
            <span class="room-badge">${space.areaLabel}</span>
          </div>
          <p class="room-desc">${space.description}</p>
          <div class="room-tags">${highlightsHtml}</div>
        </div>
        <div class="room-price-col tabular-nums">
          <span class="room-price-val">${formatRupiah(space.pricePerHour)}</span>
          <span class="room-price-unit">per jam</span>
        </div>
      `;

      btn.addEventListener('click', () => {
        if (state.booking.roomId === space.id) return;
        state.booking.roomId = space.id;
        revalidateBookingSelection();
        renderRoomSelector();
        renderBookingSlots();
        renderBookingSummary();
        updateWhatsAppPanel();
      });

      container.appendChild(btn);
    });
  }

  function renderDurationSelector() {
    const container = document.getElementById('durationSelector');
    const display = document.getElementById('selectedDurationDisplay');
    if (!container) return;

    const { minBookingDuration, maxBookingDuration } = DATA.operationalHours;
    if (display) display.textContent = `${state.booking.duration} Jam`;

    container.innerHTML = '';
    for (let dur = minBookingDuration; dur <= maxBookingDuration; dur += 1) {
      const isSelected = dur === state.booking.duration;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `duration-btn tabular-nums${isSelected ? ' is-selected' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      btn.textContent = `${dur} Jam`;

      btn.addEventListener('click', () => {
        if (state.booking.duration === dur) return;
        state.booking.duration = dur;
        revalidateBookingSelection();
        renderDurationSelector();
        renderBookingSlots();
        renderBookingSummary();
        updateWhatsAppPanel();
      });

      container.appendChild(btn);
    }
  }

  function renderBookingSlots() {
    const grid = document.getElementById('timeSlotGrid');
    const rangeLabel = document.getElementById('selectedSlotRangeLabel');
    const statusNote = document.getElementById('slotStatusNote');
    const dateHelper = document.getElementById('bookingDateHelper');
    if (!grid) return;

    const { openHour, closeHour, timezoneLabel } = DATA.operationalHours;
    const { roomId, date, duration, startHour } = state.booking;
    const todayStr = getLocalTodayStr();

    if (dateHelper) {
      dateHelper.textContent = date
        ? `${formatDateIndo(date)}${date === todayStr ? ' (Hari Ini)' : ''}`
        : 'Pilih tanggal kunjungan yang valid.';
    }

    grid.innerHTML = '';
    let availableCount = 0;

    for (let h = openHour; h < closeHour; h += 1) {
      const evaluation = evaluateSlotStatus(h, roomId, date, duration);
      if (evaluation.valid) availableCount += 1;

      const isSelected = startHour === h;
      const isInSelectedSpan =
        startHour !== null && h > startHour && h < startHour + duration;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = !evaluation.valid;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');

      const classes = ['slot-btn', 'tabular-nums'];
      if (isSelected) classes.push('is-selected');
      if (isInSelectedSpan) classes.push('is-in-span');
      if (evaluation.type === 'booked') classes.push('is-booked');
      btn.className = classes.join(' ');

      let subText = evaluation.label;
      if (isSelected) {
        subText = `s/d ${formatHourLabel(h + duration)}`;
      } else if (isInSelectedSpan) {
        subText = 'Dalam Sewa';
      }

      btn.innerHTML = `
        <span class="slot-time">${formatHourLabel(h)}</span>
        <span class="slot-state">${subText}</span>
      `;

      btn.addEventListener('click', () => {
        const freshCheck = evaluateSlotStatus(h, roomId, state.booking.date, state.booking.duration);
        if (!freshCheck.valid) {
          renderBookingSlots();
          return;
        }
        state.booking.startHour = h;
        state.booking.autoClearedNotice = '';
        renderBookingSlots();
        renderBookingSummary();
        updateWhatsAppPanel();
      });

      grid.appendChild(btn);
    }

    if (rangeLabel) {
      if (startHour !== null) {
        rangeLabel.textContent = `${formatHourLabel(startHour)} – ${formatHourLabel(
          startHour + duration
        )} ${timezoneLabel} (${duration} Jam)`;
      } else {
        rangeLabel.textContent = 'Belum dipilih';
      }
    }

    if (statusNote) {
      if (state.booking.autoClearedNotice) {
        statusNote.className = 'inline-notice is-alert';
        statusNote.textContent = state.booking.autoClearedNotice;
      } else if (availableCount === 0) {
        statusNote.className = 'inline-notice is-alert';
        statusNote.textContent =
          date === todayStr
            ? 'Seluruh slot untuk durasi ini pada hari ini telah terlewat atau penuh. Silakan kurangi durasi atau pilih tanggal esok hari.'
            : 'Tidak ada slot yang cukup untuk durasi tersebut pada tanggal ini. Silakan sesuaikan durasi atau pilih ruang/tanggal lain.';
      } else if (startHour !== null) {
        statusNote.className = 'inline-notice';
        statusNote.textContent = `Slot terpilih: ${formatHourLabel(startHour)} – ${formatHourLabel(
          startHour + duration
        )} ${timezoneLabel} di ${getSelectedSpace().name}.`;
      } else {
        statusNote.className = 'inline-notice';
        statusNote.textContent = `Tersedia ${availableCount} pilihan jam mulai untuk durasi ${duration} jam pada ${formatDateIndo(
          date
        )}.`;
      }
    }
  }

  function renderBookingSummary() {
    const space = getSelectedSpace();
    const total = space.pricePerHour * state.booking.duration;
    const formulaEl = document.getElementById('bookingFormulaText');
    const totalEl = document.getElementById('bookingTotalDisplay');

    if (formulaEl) {
      formulaEl.textContent = `${space.name} · ${formatRupiah(space.pricePerHour)} × ${
        state.booking.duration
      } jam`;
    }
    if (totalEl) {
      totalEl.textContent = formatRupiah(total);
    }
  }

  function initModuleA() {
    const dateInput = document.getElementById('bookingDate');
    const nameInput = document.getElementById('bookingCustomerName');
    const notesInput = document.getElementById('bookingNotes');

    const todayStr = getLocalTodayStr();
    if (dateInput) {
      dateInput.min = todayStr;
      dateInput.value = state.booking.date;

      dateInput.addEventListener('change', () => {
        const currentToday = getLocalTodayStr();
        dateInput.min = currentToday;
        let val = dateInput.value;
        if (!val || val < currentToday) {
          val = currentToday;
          dateInput.value = currentToday;
          showToast('Tanggal reservasi tidak boleh sebelum hari ini.');
        }
        state.booking.date = val;
        revalidateBookingSelection();
        renderBookingSlots();
        updateWhatsAppPanel();
      });
    }

    if (nameInput) {
      nameInput.addEventListener('input', () => {
        state.booking.customerName = nameInput.value;
        updateWhatsAppPanel();
      });
    }

    if (notesInput) {
      notesInput.addEventListener('input', () => {
        state.booking.notes = notesInput.value;
        updateWhatsAppPanel();
      });
    }

    renderRoomSelector();
    renderDurationSelector();
    renderBookingSlots();
    renderBookingSummary();
  }

  // =========================================================================
  // MODUL B: MENU DIGITAL & ORDER F&B (KERANJANG LOCALSTORAGE)
  // =========================================================================

  function persistCart() {
    safeStorageSet(STORAGE_KEYS.CART, state.fnb.cart);
  }

  function persistFnbPrefs() {
    safeStorageSet(STORAGE_KEYS.FNB_PREFS, {
      orderMode: state.fnb.orderMode,
      tableNumber: state.fnb.tableNumber,
      pickupTime: state.fnb.pickupTime,
      customerNote: state.fnb.customerNote
    });
  }

  function getMenuItemConfiguredData(item) {
    const chosenIndices = state.fnb.selectedVariants[item.id] || [];
    let deltaTotal = 0;
    const chosenLabels = [];

    (item.variantGroups || []).forEach((group, gIdx) => {
      const optIdx = chosenIndices[gIdx] || 0;
      const option = group.options[optIdx] || group.options[0];
      if (option) {
        deltaTotal += option.priceDelta || 0;
        chosenLabels.push(option.label);
      }
    });

    return {
      unitPrice: item.basePrice + deltaTotal,
      variantsLabel: chosenLabels.join(' · '),
      cartKey: `${item.id}::${chosenLabels.join('|')}`
    };
  }

  function calculateFnbTotals() {
    const subtotal = state.fnb.cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
    const totalQty = state.fnb.cart.reduce((sum, item) => sum + item.qty, 0);
    const { discountThreshold, discountRate } = DATA.fnbConfig;
    const hasDiscount = subtotal >= discountThreshold;
    const discountAmount = hasDiscount ? Math.round(subtotal * discountRate) : 0;
    const grandTotal = subtotal - discountAmount;
    const remainingForDiscount = Math.max(0, discountThreshold - subtotal);
    const progressPercent = Math.min(100, Math.round((subtotal / discountThreshold) * 100));

    return {
      subtotal,
      totalQty,
      hasDiscount,
      discountAmount,
      grandTotal,
      remainingForDiscount,
      progressPercent
    };
  }

  function renderCategoryFilters() {
    const bar = document.getElementById('fnbCategoryTabs');
    if (!bar) return;

    bar.innerHTML = '';
    DATA.fnbConfig.categories.forEach((cat) => {
      const isActive = state.fnb.activeCategory === cat.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `cat-filter-btn${isActive ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
      btn.textContent = cat.label;

      btn.addEventListener('click', () => {
        state.fnb.activeCategory = cat.id;
        renderCategoryFilters();
        renderMenuCatalog();
      });

      bar.appendChild(btn);
    });
  }

  function renderMenuCatalog() {
    const listEl = document.getElementById('fnbMenuGrid');
    if (!listEl) return;

    const filtered =
      state.fnb.activeCategory === 'all'
        ? DATA.menuItems
        : DATA.menuItems.filter((item) => item.category === state.fnb.activeCategory);

    listEl.innerHTML = '';
    filtered.forEach((item) => {
      const configured = getMenuItemConfiguredData(item);
      const row = document.createElement('article');
      row.className = 'menu-item-row';

      const chosenIndices = state.fnb.selectedVariants[item.id] || [];
      const groupsHtml = (item.variantGroups || [])
        .map((group, gIdx) => {
          const pillsHtml = group.options
            .map((opt, oIdx) => {
              const isAct = (chosenIndices[gIdx] || 0) === oIdx;
              const deltaText = opt.priceDelta > 0 ? ` (+${formatRupiah(opt.priceDelta)})` : '';
              return `
                <button
                  type="button"
                  class="variant-pill-btn tabular-nums${isAct ? ' is-active' : ''}"
                  data-item-id="${item.id}"
                  data-group-idx="${gIdx}"
                  data-opt-idx="${oIdx}"
                >${opt.label}${deltaText}</button>
              `;
            })
            .join('');

          return `
            <div class="variant-group">
              <span class="variant-group-label">${group.name}</span>
              <div class="variant-pills">${pillsHtml}</div>
            </div>
          `;
        })
        .join('');

      row.innerHTML = `
        <div class="menu-item-info">
          <div class="menu-item-meta">
            <span class="tabular-nums">${item.code}</span>
            <span>·</span>
            <span class="menu-item-cat">${item.category}</span>
          </div>
          <h4 class="menu-item-title">${item.name}</h4>
          <p class="menu-item-desc">${item.description}</p>
          <div class="variant-groups-wrap">${groupsHtml}</div>
        </div>
        <div class="menu-item-action-col">
          <div>
            <span class="menu-live-price tabular-nums">${formatRupiah(configured.unitPrice)}</span>
            <span class="menu-base-hint tabular-nums">Harga dasar ${formatRupiah(item.basePrice)}</span>
          </div>
          <button type="button" class="btn-primary btn-sm add-to-cart-btn" data-add-item="${item.id}">
            + Tambah ke Keranjang
          </button>
        </div>
      `;

      // Event klik varian (langsung perbarui harga sebelum masuk keranjang)
      row.querySelectorAll('.variant-pill-btn').forEach((pillBtn) => {
        pillBtn.addEventListener('click', () => {
          const gIdx = Number(pillBtn.getAttribute('data-group-idx'));
          const oIdx = Number(pillBtn.getAttribute('data-opt-idx'));
          state.fnb.selectedVariants[item.id][gIdx] = oIdx;
          renderMenuCatalog();
        });
      });

      // Event tambah ke keranjang
      const addBtn = row.querySelector('[data-add-item]');
      if (addBtn) {
        addBtn.addEventListener('click', () => {
          addToCart(item);
        });
      }

      listEl.appendChild(row);
    });
  }

  function addToCart(item) {
    const configured = getMenuItemConfiguredData(item);
    const existing = state.fnb.cart.find((c) => c.cartKey === configured.cartKey);

    if (existing) {
      existing.qty += 1;
    } else {
      state.fnb.cart.push({
        cartKey: configured.cartKey,
        itemId: item.id,
        name: item.name,
        variantsLabel: configured.variantsLabel,
        unitPrice: configured.unitPrice,
        qty: 1
      });
    }

    persistCart();
    renderCartAndDiscountUI();
    if (state.activeTab === 'modul-b') updateWhatsAppPanel();
    showToast(`${item.name} (${configured.variantsLabel}) ditambahkan.`);
  }

  function updateCartItemQty(cartKey, delta) {
    const idx = state.fnb.cart.findIndex((c) => c.cartKey === cartKey);
    if (idx === -1) return;

    state.fnb.cart[idx].qty += delta;
    if (state.fnb.cart[idx].qty <= 0) {
      state.fnb.cart.splice(idx, 1);
    }

    persistCart();
    renderCartAndDiscountUI();
    if (state.activeTab === 'modul-b') updateWhatsAppPanel();
  }

  function removeCartItem(cartKey) {
    state.fnb.cart = state.fnb.cart.filter((c) => c.cartKey !== cartKey);
    persistCart();
    renderCartAndDiscountUI();
    if (state.activeTab === 'modul-b') updateWhatsAppPanel();
  }

  function populatePickupTimes() {
    const select = document.getElementById('fnbPickupTime');
    if (!select) return;

    const { openHour, closeHour, timezoneLabel } = DATA.operationalHours;
    select.innerHTML = '';

    const placeholderOpt = document.createElement('option');
    placeholderOpt.value = '';
    placeholderOpt.textContent = '-- Pilih Jam Pengambilan --';
    select.appendChild(placeholderOpt);

    const asapOpt = document.createElement('option');
    asapOpt.value = 'Segera (±15–20 Menit)';
    asapOpt.textContent = 'Segera (±15–20 Menit setelah konfirmasi)';
    select.appendChild(asapOpt);

    for (let h = openHour; h < closeHour; h += 1) {
      ['00', '30'].forEach((minStr) => {
        if (h === openHour && minStr === '00') return;
        const val = `${pad2(h)}:${minStr} ${timezoneLabel}`;
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = `Pukul ${val}`;
        select.appendChild(opt);
      });
    }

    if (state.fnb.pickupTime) {
      select.value = state.fnb.pickupTime;
    }
  }

  function renderOrderModeUI() {
    const isDineIn = state.fnb.orderMode === 'dine-in';
    const dineInGroup = document.getElementById('dineInFieldGroup');
    const takeawayGroup = document.getElementById('takeawayFieldGroup');

    if (dineInGroup) dineInGroup.hidden = !isDineIn;
    if (takeawayGroup) takeawayGroup.hidden = isDineIn;

    document.querySelectorAll('[data-order-mode]').forEach((btn) => {
      const mode = btn.getAttribute('data-order-mode');
      const isMatch = mode === state.fnb.orderMode;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-checked', isMatch ? 'true' : 'false');
    });
  }

  function renderCartAndDiscountUI() {
    const calc = calculateFnbTotals();

    // Update badge di header, mobile drawer, & tab
    const headerCount = document.getElementById('headerCartCount');
    const mobileCount = document.getElementById('mobileCartCount');
    const tabBadge = document.getElementById('tabCartBadge');

    if (headerCount) {
      headerCount.textContent = String(calc.totalQty);
      headerCount.classList.toggle('has-items', calc.totalQty > 0);
    }
    if (mobileCount) mobileCount.textContent = String(calc.totalQty);
    if (tabBadge) tabBadge.textContent = `(${calc.totalQty} item)`;

    // Update banner progres diskon 10%
    const discountBanner = document.getElementById('fnbDiscountBanner');
    const discountText = document.getElementById('fnbDiscountText');
    const progressFill = document.getElementById('fnbDiscountProgressFill');

    if (discountBanner) {
      discountBanner.classList.toggle('is-unlocked', calc.hasDiscount);
    }
    if (progressFill) {
      progressFill.style.width = `${calc.progressPercent}%`;
    }
    if (discountText) {
      if (calc.subtotal === 0) {
        discountText.textContent = `Belanja minimal ${formatRupiah(
          DATA.fnbConfig.discountThreshold
        )} untuk menikmati diskon otomatis 10%.`;
      } else if (!calc.hasDiscount) {
        discountText.textContent = `Tambah ${formatRupiah(
          calc.remainingForDiscount
        )} lagi untuk mengaktifkan diskon otomatis 10%!`;
      } else {
        discountText.textContent = `Selamat! Diskon otomatis 10% aktif — Anda hemat ${formatRupiah(
          calc.discountAmount
        )}.`;
      }
    }

    // Render daftar item keranjang
    const cartContainer = document.getElementById('fnbCartItems');
    const clearBtn = document.getElementById('clearCartBtn');

    if (clearBtn) {
      clearBtn.hidden = state.fnb.cart.length === 0;
    }

    if (cartContainer) {
      cartContainer.innerHTML = '';
      if (state.fnb.cart.length === 0) {
        cartContainer.innerHTML = `
          <div class="cart-empty-state">
            Keranjang Anda masih kosong. Pilih varian menu kopi atau hidangan di atas untuk mulai memesan.
          </div>
        `;
      } else {
        state.fnb.cart.forEach((entry) => {
          const lineEl = document.createElement('div');
          lineEl.className = 'cart-line-item';
          const lineTotal = entry.unitPrice * entry.qty;

          lineEl.innerHTML = `
            <div>
              <div class="cart-item-name">${entry.name}</div>
              <div class="cart-item-variants tabular-nums">
                ${entry.variantsLabel} · ${formatRupiah(entry.unitPrice)}/item
              </div>
            </div>
            <div class="cart-qty-controls tabular-nums">
              <button type="button" class="qty-step-btn" aria-label="Kurangi jumlah">−</button>
              <span class="qty-val">${entry.qty}</span>
              <button type="button" class="qty-step-btn" aria-label="Tambah jumlah">+</button>
            </div>
            <div class="cart-line-right tabular-nums">
              <span class="cart-line-subtotal">${formatRupiah(lineTotal)}</span>
              <button type="button" class="cart-remove-btn" aria-label="Hapus item">Hapus</button>
            </div>
          `;

          const [minusBtn, plusBtn] = lineEl.querySelectorAll('.qty-step-btn');
          const removeBtn = lineEl.querySelector('.cart-remove-btn');

          minusBtn.addEventListener('click', () => updateCartItemQty(entry.cartKey, -1));
          plusBtn.addEventListener('click', () => updateCartItemQty(entry.cartKey, 1));
          removeBtn.addEventListener('click', () => removeCartItem(entry.cartKey));

          cartContainer.appendChild(lineEl);
        });
      }
    }

    // Render total harga
    const subEl = document.getElementById('fnbSubtotalDisplay');
    const discRow = document.getElementById('fnbDiscountRow');
    const discEl = document.getElementById('fnbDiscountAmountDisplay');
    const grandEl = document.getElementById('fnbGrandTotalDisplay');

    if (subEl) subEl.textContent = formatRupiah(calc.subtotal);
    if (discRow) discRow.classList.toggle('is-active', calc.hasDiscount);
    if (discEl) {
      discEl.textContent = calc.hasDiscount ? `-${formatRupiah(calc.discountAmount)}` : '-Rp0';
    }
    if (grandEl) grandEl.textContent = formatRupiah(calc.grandTotal);
  }

  function initModuleB() {
    populatePickupTimes();
    renderCategoryFilters();
    renderMenuCatalog();
    renderOrderModeUI();
    renderCartAndDiscountUI();

    const tableInput = document.getElementById('fnbTableNumber');
    const pickupSelect = document.getElementById('fnbPickupTime');
    const noteInput = document.getElementById('fnbCustomerNote');
    const clearBtn = document.getElementById('clearCartBtn');

    if (tableInput) {
      tableInput.value = state.fnb.tableNumber;
      tableInput.addEventListener('input', () => {
        state.fnb.tableNumber = tableInput.value;
        persistFnbPrefs();
        updateWhatsAppPanel();
      });
    }

    if (pickupSelect) {
      pickupSelect.addEventListener('change', () => {
        state.fnb.pickupTime = pickupSelect.value;
        persistFnbPrefs();
        updateWhatsAppPanel();
      });
    }

    if (noteInput) {
      noteInput.value = state.fnb.customerNote;
      noteInput.addEventListener('input', () => {
        state.fnb.customerNote = noteInput.value;
        persistFnbPrefs();
        updateWhatsAppPanel();
      });
    }

    document.querySelectorAll('[data-order-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-order-mode');
        if (mode === state.fnb.orderMode) return;
        state.fnb.orderMode = mode;
        persistFnbPrefs();
        renderOrderModeUI();
        updateWhatsAppPanel();
      });
    });

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.fnb.cart = [];
        persistCart();
        renderCartAndDiscountUI();
        updateWhatsAppPanel();
        showToast('Keranjang belanja telah dikosongkan.');
      });
    }
  }

  // =========================================================================
  // MODUL C: KALKULATOR PAKET SEWA VENUE & GATHERING
  // =========================================================================

  function enforceVenueDynamicCapacity() {
    const { smallRoomMaxCapacity, rooms } = DATA.venueCalculator;
    const mainHall = rooms.find((r) => r.id === 'main-event-hall') || rooms[rooms.length - 1];

    if (state.venue.guests > smallRoomMaxCapacity) {
      state.venue.roomId = mainHall.id;
    }
  }

  function calculateVenueEstimate() {
    const cfg = DATA.venueCalculator;
    const room = cfg.rooms.find((r) => r.id === state.venue.roomId) || cfg.rooms[0];
    const catering =
      cfg.cateringPackages.find((c) => c.id === state.venue.cateringId) || cfg.cateringPackages[0];
    const selectedAddons = cfg.addons.filter((a) => state.venue.addonIds.has(a.id));

    const roomTotal = room.pricePerHour * state.venue.duration;
    const cateringTotal = catering.pricePerPax * state.venue.guests;
    const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);

    const totalEstimate = roomTotal + cateringTotal + addonsTotal;
    const pricePerPax = Math.round(totalEstimate / state.venue.guests);
    const downPayment = Math.round(totalEstimate * cfg.dpPercentage);
    const settlement = totalEstimate - downPayment;

    return {
      room,
      catering,
      selectedAddons,
      roomTotal,
      cateringTotal,
      addonsTotal,
      totalEstimate,
      pricePerPax,
      downPayment,
      settlement
    };
  }

  function renderVenueRooms() {
    const container = document.getElementById('venueRoomList');
    const noticeEl = document.getElementById('venueCapacityNotice');
    if (!container) return;

    const { smallRoomMaxCapacity, rooms } = DATA.venueCalculator;
    const exceedsStudio = state.venue.guests > smallRoomMaxCapacity;

    if (noticeEl) {
      noticeEl.classList.toggle('is-locked-hall', exceedsStudio);
      if (exceedsStudio) {
        noticeEl.innerHTML = `
          <strong>Kapasitas Dinamis Aktif (${state.venue.guests} Tamu &gt; ${smallRoomMaxCapacity} Orang):</strong>
          Pilihan ruang otomatis dialihkan dan dikunci ke <strong>Main Event Hall</strong> (kapasitas hingga 150 orang) demi kenyamanan tata ruang acara Anda.
        `;
      } else {
        noticeEl.innerHTML = `
          Kapasitas <strong>${state.venue.guests} tamu</strong> memenuhi syarat untuk <em>Intimate Studio Lounge</em> (maks. 40 pax) maupun <em>Main Event Hall</em> (maks. 150 pax).
        `;
      }
    }

    container.innerHTML = '';
    rooms.forEach((room) => {
      const isLocked = exceedsStudio && room.maxCapacity < state.venue.guests;
      const isSelected = state.venue.roomId === room.id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.disabled = isLocked;
      btn.className = `venue-room-card${isSelected ? ' is-selected' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');

      btn.innerHTML = `
        <div class="venue-room-head">
          <strong class="venue-room-title">${room.name}</strong>
          <span class="venue-room-rate tabular-nums">${formatRupiah(room.pricePerHour)}/jam</span>
        </div>
        <span class="venue-room-sub">${
          isLocked ? 'Terkunci — Kapasitas Maks. 40 Tamu' : room.subtitle
        }</span>
        <p class="venue-room-desc">${room.description}</p>
      `;

      btn.addEventListener('click', () => {
        if (isLocked || state.venue.roomId === room.id) return;
        state.venue.roomId = room.id;
        renderVenueRooms();
        renderVenueLedger();
        updateWhatsAppPanel();
      });

      container.appendChild(btn);
    });
  }

  function renderVenueCatering() {
    const container = document.getElementById('venueCateringList');
    if (!container) return;

    container.innerHTML = '';
    DATA.venueCalculator.cateringPackages.forEach((pkg) => {
      const isSelected = state.venue.cateringId === pkg.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `catering-card${isSelected ? ' is-selected' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');

      btn.innerHTML = `
        <div>
          <div class="catering-name">${pkg.name}</div>
          <div class="catering-detail">${pkg.detail}</div>
        </div>
        <div class="catering-price tabular-nums">
          ${pkg.pricePerPax === 0 ? 'Rp0 (Tanpa Paket)' : `${formatRupiah(pkg.pricePerPax)} / pax`}
        </div>
      `;

      btn.addEventListener('click', () => {
        state.venue.cateringId = pkg.id;
        renderVenueCatering();
        renderVenueLedger();
        updateWhatsAppPanel();
      });

      container.appendChild(btn);
    });
  }

  function renderVenueAddons() {
    const container = document.getElementById('venueAddonsList');
    if (!container) return;

    container.innerHTML = '';
    DATA.venueCalculator.addons.forEach((addon) => {
      const isChecked = state.venue.addonIds.has(addon.id);
      const label = document.createElement('label');
      label.className = `addon-row${isChecked ? ' is-checked' : ''}`;

      label.innerHTML = `
        <div class="addon-left">
          <input type="checkbox" class="addon-checkbox" ${isChecked ? 'checked' : ''} />
          <div>
            <span class="addon-title">${addon.name}</span>
            <span class="addon-detail">${addon.detail}</span>
          </div>
        </div>
        <span class="addon-price tabular-nums">+${formatRupiah(addon.price)}</span>
      `;

      const checkbox = label.querySelector('input');
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
          state.venue.addonIds.add(addon.id);
        } else {
          state.venue.addonIds.delete(addon.id);
        }
        renderVenueAddons();
        renderVenueLedger();
        updateWhatsAppPanel();
      });

      container.appendChild(label);
    });
  }

  function renderVenueLedger() {
    const est = calculateVenueEstimate();

    const totalEl = document.getElementById('calcTotalEstimate');
    const paxEl = document.getElementById('calcPricePerPax');
    const dpEl = document.getElementById('calcDownPayment');
    const settleEl = document.getElementById('calcSettlement');
    const breakdownEl = document.getElementById('calcComponentBreakdown');

    if (totalEl) totalEl.textContent = formatRupiah(est.totalEstimate);
    if (paxEl) paxEl.textContent = `${formatRupiah(est.pricePerPax)} / pax`;
    if (dpEl) dpEl.textContent = formatRupiah(est.downPayment);
    if (settleEl) settleEl.textContent = formatRupiah(est.settlement);

    if (breakdownEl) {
      const addonSummary =
        est.selectedAddons.length > 0
          ? est.selectedAddons.map((a) => a.name).join(', ')
          : 'Tidak ada add-on dipilih';

      breakdownEl.innerHTML = `
        <div class="ledger-line tabular-nums">
          <span>Sewa Ruang (${est.room.name} × ${state.venue.duration} jam)</span>
          <span>${formatRupiah(est.roomTotal)}</span>
        </div>
        <div class="ledger-line tabular-nums">
          <span>Konsumsi (${est.catering.name} × ${state.venue.guests} pax)</span>
          <span>${formatRupiah(est.cateringTotal)}</span>
        </div>
        <div class="ledger-line tabular-nums">
          <span>Add-on (${addonSummary})</span>
          <span>${formatRupiah(est.addonsTotal)}</span>
        </div>
      `;
    }
  }

  function initModuleC() {
    const guestsSlider = document.getElementById('venueGuestsSlider');
    const guestsVal = document.getElementById('venueGuestsValue');
    const durSlider = document.getElementById('venueDurationSlider');
    const durVal = document.getElementById('venueDurationValue');
    const clientInput = document.getElementById('venueClientName');
    const prefDateInput = document.getElementById('venuePreferredDate');

    if (prefDateInput) {
      const todayMin = getLocalTodayStr();
      prefDateInput.min = todayMin;
      prefDateInput.value = state.venue.preferredDate;
      prefDateInput.addEventListener('change', () => {
        const currentMin = getLocalTodayStr();
        prefDateInput.min = currentMin;
        if (prefDateInput.value && prefDateInput.value < currentMin) {
          prefDateInput.value = getLocalFutureDateStr(7);
        }
        state.venue.preferredDate = prefDateInput.value;
        updateWhatsAppPanel();
      });
    }

    if (clientInput) {
      clientInput.addEventListener('input', () => {
        state.venue.clientName = clientInput.value;
        updateWhatsAppPanel();
      });
    }

    if (guestsSlider) {
      guestsSlider.value = String(state.venue.guests);
      guestsSlider.addEventListener('input', () => {
        state.venue.guests = Number(guestsSlider.value);
        if (guestsVal) guestsVal.textContent = `${state.venue.guests} Orang`;
        enforceVenueDynamicCapacity();
        renderVenueRooms();
        renderVenueLedger();
        updateWhatsAppPanel();
      });
    }

    if (durSlider) {
      durSlider.value = String(state.venue.duration);
      durSlider.addEventListener('input', () => {
        state.venue.duration = Number(durSlider.value);
        if (durVal) durVal.textContent = `${state.venue.duration} Jam`;
        renderVenueLedger();
        updateWhatsAppPanel();
      });
    }

    enforceVenueDynamicCapacity();
    renderVenueRooms();
    renderVenueCatering();
    renderVenueAddons();
    renderVenueLedger();
  }

  // =========================================================================
  // MODUL D: UNDANGAN DIGITAL DINAMIS (?to=Nama+Tamu) & RSVP LOCALSTORAGE
  // =========================================================================

  function buildShareableInvitationUrl(guestName) {
    const cleanBase =
      window.location.origin && window.location.origin !== 'null'
        ? `${window.location.origin}${window.location.pathname}`
        : window.location.href.split('?')[0].split('#')[0];

    const trimmed = (guestName || '').trim() || DATA.invitation.defaultGuestName;
    const params = new URLSearchParams();
    params.set('to', trimmed);
    return `${cleanBase}?${params.toString()}`;
  }

  function syncUrlQueryParam(rawTypedName) {
    try {
      const trimmed = (rawTypedName || '').trim();
      const url = new URL(window.location.href);
      if (trimmed) {
        url.searchParams.set('to', trimmed);
      } else {
        url.searchParams.delete('to');
      }
      window.history.replaceState({}, '', url.toString());
    } catch (_err) {
      // Abaikan jika dijalankan dari protokol file lokal yang membatasi replaceState
    }
  }

  function renderInvitationRecipientUI() {
    const effectiveName = state.invitation.guestName || DATA.invitation.defaultGuestName;
    const nameEl = document.getElementById('invitationGuestName');
    const urlPreviewEl = document.getElementById('guestShareUrlPreview');

    if (nameEl) nameEl.textContent = effectiveName;
    if (urlPreviewEl) urlPreviewEl.textContent = buildShareableInvitationUrl(effectiveName);
  }

  function startInvitationCountdown() {
    const inv = DATA.invitation;
    let targetTime = new Date(inv.eventDateISO).getTime();

    // Fallback aman apabila tanggal konfigurasi suatu saat telah terlewat jauh
    if (Number.isNaN(targetTime) || targetTime <= Date.now()) {
      targetTime = Date.now() + 30 * 24 * 60 * 60 * 1000;
    }

    const daysEl = document.getElementById('cdDays');
    const hoursEl = document.getElementById('cdHours');
    const minsEl = document.getElementById('cdMinutes');
    const secsEl = document.getElementById('cdSeconds');

    function tick() {
      const diffMs = Math.max(0, targetTime - Date.now());
      const totalSeconds = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      if (daysEl) daysEl.textContent = pad2(days);
      if (hoursEl) hoursEl.textContent = pad2(hours);
      if (minsEl) minsEl.textContent = pad2(minutes);
      if (secsEl) secsEl.textContent = pad2(seconds);
    }

    tick();
    window.setInterval(tick, 1000);
  }

  function renderRsvpGuestbook() {
    const listEl = document.getElementById('rsvpGuestbookList');
    const statsEl = document.getElementById('rsvpStatsSummary');
    if (!listEl) return;

    const entries = state.invitation.guestbook;
    const attendingEntries = entries.filter((e) => e.attendance === 'Hadir');
    const totalPax = attendingEntries.reduce((sum, e) => sum + (Number(e.guestsCount) || 0), 0);

    if (statsEl) {
      statsEl.textContent = `${entries.length} Ucapan · ${totalPax} Tamu Hadir`;
    }

    listEl.innerHTML = '';
    entries.forEach((entry) => {
      const card = document.createElement('article');
      card.className = 'guestbook-entry';

      const isAttending = entry.attendance === 'Hadir';
      const badgeEl = document.createElement('span');
      badgeEl.className = `attendance-tag tabular-nums ${
        isAttending ? 'is-attending' : 'is-absent'
      }`;
      badgeEl.textContent = isAttending
        ? `Hadir (${entry.guestsCount} Org)`
        : 'Tidak Hadir';

      const topRow = document.createElement('div');
      topRow.className = 'guestbook-entry-top';

      const authorEl = document.createElement('strong');
      authorEl.className = 'guestbook-author';
      authorEl.textContent = entry.name;

      topRow.appendChild(authorEl);
      topRow.appendChild(badgeEl);

      const msgEl = document.createElement('p');
      msgEl.className = 'guestbook-msg';
      msgEl.textContent = entry.message;

      const timeEl = document.createElement('span');
      timeEl.className = 'guestbook-time tabular-nums';
      timeEl.textContent = entry.createdAt || 'Baru saja';

      card.appendChild(topRow);
      card.appendChild(msgEl);
      card.appendChild(timeEl);

      listEl.appendChild(card);
    });
  }

  function initModuleD() {
    const inv = DATA.invitation;

    // Set konten detail undangan dari data.js
    const setTxt = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setTxt('invEventCategory', inv.eventCategory);
    setTxt('invHostsTitle', inv.hostsTitle);
    setTxt('invEventSubtitle', inv.eventSubtitle);
    setTxt('invDateFormatted', inv.eventDateFormatted);
    setTxt('invTimeFormatted', inv.eventTimeFormatted);
    setTxt('invDressCode', `Busana: ${inv.dressCode}`);
    setTxt('invVenueName', inv.venueName);
    setTxt('invVenueAddress', inv.venueAddress);
    setTxt('invBankName', inv.bankInfo.bankName);
    setTxt('invAccountNumber', inv.bankInfo.accountNumber);
    setTxt('invAccountHolder', inv.bankInfo.accountHolder);

    // Baca parameter URL ?to=Nama+Tamu
    const urlParams = new URLSearchParams(window.location.search);
    const toParam = urlParams.get('to');
    const simInput = document.getElementById('guestSimulatorInput');

    if (toParam && toParam.trim().length > 0) {
      state.invitation.guestName = toParam.trim();
      state.invitation.hasUrlParam = true;
      if (simInput) simInput.value = state.invitation.guestName;
    } else {
      state.invitation.guestName = inv.defaultGuestName;
    }

    renderInvitationRecipientUI();
    startInvitationCountdown();
    renderRsvpGuestbook();

    // Bar Uji Cepat: Simulasi Nama Tamu
    if (simInput) {
      simInput.addEventListener('input', () => {
        const val = simInput.value.trim();
        state.invitation.guestName = val || inv.defaultGuestName;
        renderInvitationRecipientUI();
        syncUrlQueryParam(val);
      });
    }

    const copyLinkBtn = document.getElementById('copyInvitationLinkBtn');
    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', () => {
        const shareUrl = buildShareableInvitationUrl(state.invitation.guestName);
        copyToClipboard(
          shareUrl,
          `Link undangan untuk "${state.invitation.guestName}" berhasil disalin.`
        );
      });
    }

    const resetSimBtn = document.getElementById('resetGuestSimulatorBtn');
    if (resetSimBtn) {
      resetSimBtn.addEventListener('click', () => {
        if (simInput) simInput.value = '';
        state.invitation.guestName = inv.defaultGuestName;
        renderInvitationRecipientUI();
        syncUrlQueryParam('');
        showToast('Simulasi nama tamu dikembalikan ke default.');
      });
    }

    // Copy to Clipboard: Alamat Venue & Info Rekening
    const copyVenueBtn = document.getElementById('copyVenueAddressBtn');
    if (copyVenueBtn) {
      copyVenueBtn.addEventListener('click', () => {
        copyToClipboard(
          `${inv.venueName} — ${inv.venueAddress}`,
          'Alamat venue Kala Space berhasil disalin.'
        );
      });
    }

    const copyBankBtn = document.getElementById('copyBankAccountBtn');
    if (copyBankBtn) {
      copyBankBtn.addEventListener('click', () => {
        copyToClipboard(
          inv.bankInfo.accountNumber,
          `Nomor rekening ${inv.bankInfo.bankName} (${inv.bankInfo.accountNumber}) berhasil disalin.`
        );
      });
    }

    // Form RSVP & Buku Tamu
    const rsvpForm = document.getElementById('rsvpForm');
    const rsvpNameInput = document.getElementById('rsvpNameInput');
    const useSimNameBtn = document.getElementById('useSimulatedNameBtn');
    const attendanceSelect = document.getElementById('rsvpAttendanceSelect');
    const guestsSelect = document.getElementById('rsvpGuestsSelect');
    const messageInput = document.getElementById('rsvpMessageInput');
    const errorMsg = document.getElementById('rsvpErrorMsg');

    if (useSimNameBtn && rsvpNameInput) {
      useSimNameBtn.addEventListener('click', () => {
        rsvpNameInput.value = state.invitation.guestName;
        rsvpNameInput.focus();
      });
    }

    if (attendanceSelect && guestsSelect) {
      attendanceSelect.addEventListener('change', () => {
        const isAttending = attendanceSelect.value === 'Hadir';
        guestsSelect.innerHTML = '';
        if (isAttending) {
          guestsSelect.disabled = false;
          [1, 2, 3, 4].forEach((n) => {
            const opt = document.createElement('option');
            opt.value = String(n);
            opt.textContent = `${n} Orang`;
            guestsSelect.appendChild(opt);
          });
        } else {
          guestsSelect.disabled = true;
          const opt = document.createElement('option');
          opt.value = '0';
          opt.textContent = '0 Orang (Tidak Hadir)';
          guestsSelect.appendChild(opt);
        }
      });
    }

    if (rsvpForm) {
      rsvpForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const nameVal = (rsvpNameInput ? rsvpNameInput.value : '').trim();
        const attendanceVal = attendanceSelect ? attendanceSelect.value : 'Hadir';
        const guestsVal =
          attendanceVal === 'Hadir' ? Number(guestsSelect ? guestsSelect.value : 1) : 0;
        const msgVal = (messageInput ? messageInput.value : '').trim();

        if (!nameVal || !msgVal) {
          if (errorMsg) {
            errorMsg.hidden = false;
            errorMsg.textContent = 'Mohon lengkapi nama tamu dan ucapan sebelum mengirim konfirmasi.';
          }
          return;
        }

        if (errorMsg) errorMsg.hidden = true;

        const now = new Date();
        const timestamp = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()} · ${pad2(
          now.getHours()
        )}:${pad2(now.getMinutes())} WIB`;

        const newEntry = {
          id: `rsvp-${Date.now()}`,
          name: nameVal,
          attendance: attendanceVal,
          guestsCount: guestsVal,
          message: msgVal,
          createdAt: timestamp
        };

        state.invitation.guestbook.unshift(newEntry);
        safeStorageSet(STORAGE_KEYS.RSVP, state.invitation.guestbook);
        renderRsvpGuestbook();

        if (rsvpNameInput) rsvpNameInput.value = '';
        if (messageInput) messageInput.value = '';
        showToast('Terima kasih! Konfirmasi kehadiran & ucapan Anda telah tersimpan.');
      });
    }
  }

  // =========================================================================
  // GENERATOR PRATINJAU PESAN WHATSAPP REAL-TIME (MODUL A, B, C)
  // =========================================================================

  function buildModuleAWhatsAppPayload() {
    const space = getSelectedSpace();
    const { date, duration, startHour, customerName, notes } = state.booking;
    const cleanName = customerName.trim();
    const cleanNotes = notes.trim();
    const totalCost = space.pricePerHour * duration;

    const missing = [];
    if (!space) missing.push('ruang');
    if (!date || date < getLocalTodayStr()) missing.push('tanggal valid');

    let isSlotValid = false;
    if (startHour !== null) {
      isSlotValid = evaluateSlotStatus(startHour, space.id, date, duration).valid;
    }
    if (!isSlotValid) missing.push('slot jam tersedia');
    if (!cleanName) missing.push('nama pemesan');

    const timeText = isSlotValid
      ? `${formatHourLabel(startHour)} – ${formatHourLabel(startHour + duration)} WIB (${duration} Jam)`
      : '[Belum dipilih]';

    const lines = [
      `*RESERVASI RUANG — ${DATA.brand.name.toUpperCase()}*`,
      '----------------------------------------',
      `Halo Concierge ${DATA.brand.shortName}, saya ingin melakukan reservasi ruang:`,
      '',
      `• *Nama Pemesan:* ${cleanName || '[Nama belum diisi]'}`,
      `• *Ruang:* ${space.name} (${space.code})`,
      `• *Tanggal:* ${formatDateIndo(date)}`,
      `• *Waktu & Durasi:* ${timeText}`,
      `• *Tarif Ruang:* ${formatRupiah(space.pricePerHour)} / jam`,
      `• *Total Estimasi:* *${formatRupiah(totalCost)}*`,
      `• *Catatan:* ${cleanNotes || '-'}`,
      '',
      'Mohon konfirmasi ketersediaan reservasi saya. Terima kasih.'
    ];

    return {
      badge: 'MODUL A · RESERVASI RUANG',
      isReady: missing.length === 0,
      message: lines.join('\n'),
      hint:
        missing.length === 0
          ? 'Seluruh data reservasi lengkap & bebas bentrok. Siap dikirim ke WhatsApp.'
          : `Lengkapi untuk mengaktifkan tombol kirim: ${missing.join(', ')}.`
    };
  }

  function buildModuleBWhatsAppPayload() {
    const calc = calculateFnbTotals();
    const isDineIn = state.fnb.orderMode === 'dine-in';
    const cleanTable = state.fnb.tableNumber.trim();
    const cleanPickup = state.fnb.pickupTime.trim();
    const cleanNote = state.fnb.customerNote.trim();

    const missing = [];
    if (state.fnb.cart.length === 0) missing.push('minimal 1 item di keranjang');
    if (isDineIn && !cleanTable) missing.push('nomor meja (wajib Dine-in)');
    if (!isDineIn && !cleanPickup) missing.push('jam pengambilan (wajib Takeaway)');

    const itemLines =
      state.fnb.cart.length > 0
        ? state.fnb.cart.map(
            (item, idx) =>
              `${idx + 1}. *${item.name}* (${item.variantsLabel})\n   ${item.qty} × ${formatRupiah(
                item.unitPrice
              )} = ${formatRupiah(item.unitPrice * item.qty)}`
          )
        : ['[Keranjang masih kosong]'];

    const modeDetailLine = isDineIn
      ? `• *Mode Pesanan:* Dine-in (Nomor Meja: *${cleanTable || '[Belum diisi]'}*)`
      : `• *Mode Pesanan:* Takeaway (Jam Ambil: *${cleanPickup || '[Belum dipilih]'}*)`;

    const lines = [
      `*PESANAN MENU F&B — ${DATA.brand.name.toUpperCase()}*`,
      '----------------------------------------',
      modeDetailLine,
      `• *Atas Nama / Catatan:* ${cleanNote || '-'}`,
      '',
      '*Rincian Menu:*',
      ...itemLines,
      '----------------------------------------',
      `• *Subtotal:* ${formatRupiah(calc.subtotal)}`
    ];

    if (calc.hasDiscount) {
      lines.push(`• *Diskon Otomatis 10%:* -${formatRupiah(calc.discountAmount)}`);
    }

    lines.push(
      `• *Total Pembayaran:* *${formatRupiah(calc.grandTotal)}*`,
      '',
      'Mohon diproses pesanan kami. Terima kasih.'
    );

    return {
      badge: 'MODUL B · ORDER MENU F&B',
      isReady: missing.length === 0,
      message: lines.join('\n'),
      hint:
        missing.length === 0
          ? 'Rincian pesanan & mode penyajian lengkap. Siap dikirim ke WhatsApp.'
          : `Lengkapi untuk memesan: ${missing.join(', ')}.`
    };
  }

  function buildModuleCWhatsAppPayload() {
    const est = calculateVenueEstimate();
    const cleanClient = state.venue.clientName.trim();
    const prefDate = state.venue.preferredDate;

    const addonsText =
      est.selectedAddons.length > 0
        ? est.selectedAddons.map((a) => `${a.name} (${formatRupiah(a.price)})`).join(', ')
        : 'Tanpa Add-on';

    const lines = [
      `*PERMINTAAN PENAWARAN VENUE — ${DATA.brand.name.toUpperCase()}*`,
      '----------------------------------------',
      `Halo Tim Event ${DATA.brand.shortName}, berikut simulasi kebutuhan acara kami:`,
      '',
      `• *PIC / Instansi:* ${cleanClient || '-'}`,
      `• *Rencana Tanggal:* ${prefDate ? formatDateIndo(prefDate) : 'Fleksibel / Menyusul'}`,
      `• *Ruang Venue:* ${est.room.name}`,
      `• *Jumlah Tamu:* ${state.venue.guests} Orang`,
      `• *Durasi Acara:* ${state.venue.duration} Jam (${formatRupiah(est.roomTotal)})`,
      `• *Paket Konsumsi:* ${est.catering.name} (${formatRupiah(est.cateringTotal)})`,
      `• *Fasilitas Add-on:* ${addonsText}`,
      '----------------------------------------',
      `• *Total Estimasi:* *${formatRupiah(est.totalEstimate)}*`,
      `• *Estimasi per Orang:* ${formatRupiah(est.pricePerPax)} / pax`,
      `• *Termin DP (30%):* ${formatRupiah(est.downPayment)}`,
      `• *Pelunasan H-7 (70%):* ${formatRupiah(est.settlement)}`,
      '',
      'Mohon informasi ketersediaan tanggal dan jadwal site-visit. Terima kasih.'
    ];

    return {
      badge: 'MODUL C · PENAWARAN VENUE',
      isReady: true,
      message: lines.join('\n'),
      hint: 'Estimasi penawaran siap dikirim langsung ke tim Event Concierge via WhatsApp.'
    };
  }

  function updateWhatsAppPanel() {
    let payload;
    if (state.activeTab === 'modul-b') {
      payload = buildModuleBWhatsAppPayload();
    } else if (state.activeTab === 'modul-c') {
      payload = buildModuleCWhatsAppPayload();
    } else {
      payload = buildModuleAWhatsAppPayload();
    }

    state.whatsapp = payload;

    const moduleBadge = document.getElementById('waModuleBadge');
    const statusBadge = document.getElementById('waStatusBadge');
    const previewPre = document.getElementById('waMessagePreview');
    const hintEl = document.getElementById('waValidationHint');
    const sendBtn = document.getElementById('waSendBtn');

    if (moduleBadge) moduleBadge.textContent = payload.badge;
    if (statusBadge) {
      statusBadge.textContent = payload.isReady ? 'Siap Dikirim' : 'Belum Lengkap';
      statusBadge.classList.toggle('is-ready', payload.isReady);
    }
    if (previewPre) previewPre.textContent = payload.message;
    if (hintEl) {
      hintEl.textContent = payload.hint;
      hintEl.classList.toggle('is-incomplete', !payload.isReady);
    }
    if (sendBtn) {
      sendBtn.disabled = !payload.isReady;
    }
  }

  function initWhatsAppActions() {
    const sendBtn = document.getElementById('waSendBtn');
    const copyBtn = document.getElementById('waCopyTextBtn');

    if (sendBtn) {
      sendBtn.addEventListener('click', () => {
        // Validasi ulang real-time tepat saat klik kirim
        updateWhatsAppPanel();
        if (!state.whatsapp.isReady) return;

        const encoded = encodeURIComponent(state.whatsapp.message);
        const waUrl = `https://wa.me/${DATA.brand.whatsappNumber}?text=${encoded}`;
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        updateWhatsAppPanel();
        copyToClipboard(state.whatsapp.message, 'Format pesan WhatsApp berhasil disalin.');
      });
    }
  }

  // =========================================================================
  // DUAL THEME CONTROLLER (LIGHT / DARK MODE PERSISTENT)
  // =========================================================================

  function initThemeToggle() {
    const toggleBtn = document.getElementById('themeToggleBtn');
    const labelEl = document.getElementById('themeToggleLabel');
    const THEME_KEY = 'kala_theme';

    function getSavedTheme() {
      try {
        const stored = window.localStorage.getItem(THEME_KEY);
        return stored === 'dark' ? 'dark' : 'light';
      } catch (_err) {
        return 'light';
      }
    }

    function applyTheme(theme) {
      const normalized = theme === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', normalized);
      if (labelEl) {
        labelEl.textContent = normalized === 'dark' ? 'Gelap' : 'Terang';
      }
      if (toggleBtn) {
        toggleBtn.setAttribute(
          'aria-label',
          normalized === 'dark'
            ? 'Mode Gelap aktif — klik untuk beralih ke Mode Terang'
            : 'Mode Terang aktif — klik untuk beralih ke Mode Gelap'
        );
      }
    }

    applyTheme(getSavedTheme());

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        try {
          window.localStorage.setItem(THEME_KEY, next);
        } catch (_err) {
          // Abaikan jika penyimpanan dibatasi
        }
        applyTheme(next);
      });
    }
  }

  // =========================================================================
  // BOOTSTRAP APLIKASI
  // =========================================================================

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initBrandStaticInfo();
    updateLiveOperationalClock();
    window.setInterval(updateLiveOperationalClock, 15000);

    initNavigationListeners();
    initModuleA();
    initModuleB();
    initModuleC();
    initModuleD();
    initWhatsAppActions();

    // Jika halaman dibuka melalui link undangan (?to=Nama+Tamu), tampilkan langsung Modul D
    if (state.invitation.hasUrlParam) {
      switchTab('modul-d', { scrollToWorkspace: true });
    } else {
      switchTab('modul-a', { scrollToWorkspace: false });
    }
  });
})();
