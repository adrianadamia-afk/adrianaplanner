/* ============================================================
   Adriana Travel Planner — App Controller & Event Wiring
   ============================================================ */

window.NAV_ITEMS = [
  { id: 'overview', label: 'Overview', short: 'Home', icon: 'home' },
  { id: 'itinerary', label: 'Itineraries', short: 'Plan', icon: 'calendar' },
  { id: 'destinations', label: 'Destinations', short: 'Places', icon: 'mapPin' },
  { id: 'budget', label: 'Budget Calc', short: 'Budget', icon: 'calculator' },
  { id: 'expenses', label: 'Expenses', short: 'Spend', icon: 'wallet' },
  { id: 'bookings', label: 'Bookings', short: 'Bookings', icon: 'ticket' },
];

window.app = {
  ui: {
    view: 'overview',
    selectedDayId: null,
    destCategory: 'All',
    destStatus: 'All',
    destQuery: '',
    expCategory: 'All',
    expSort: 'newest',
    expQuery: '',
    bookingType: 'All',
    bookingStatus: 'All',
    bookingQuery: '',
    convAmount: 10000,
    convFrom: 'JPY',
    convTo: 'USD',
  },

  init() {
    window.store.load();
    this.hydrateStaticIcons();
    this.bindEvents();
    this.render();
  },

  hydrateStaticIcons() {
    document.getElementById('brand-mark-icon').innerHTML = window.icon('compass');
    document.getElementById('trip-switcher-caret').innerHTML = window.icon('chevronDown');
    document.getElementById('search-trigger-icon').innerHTML = window.icon('search');
    document.getElementById('mobile-menu-btn').innerHTML = window.icon('menu');
    document.getElementById('sidebar-close-btn').innerHTML = window.icon('x');
    document.getElementById('open-trip-settings-btn').innerHTML = `${window.icon('settings')} <span>Trip Settings</span>`;
    document.getElementById('open-data-modal-btn').innerHTML = `${window.icon('database')} <span>Backup & Data</span>`;
  },

  setView(viewId) {
    if (!window.NAV_ITEMS.some((n) => n.id === viewId)) return;
    this.ui.view = viewId;
    this.closeSidebar();
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-backdrop').classList.remove('hidden');
  },

  closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.add('hidden');
  },

  toast(message, tone = 'ok') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${tone}`;
    const iconName = tone === 'danger' ? 'alert' : tone === 'warn' ? 'alert' : 'checkCircle';
    el.innerHTML = `${window.icon(iconName)}<span>${window.utils.esc(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 200ms ease';
      setTimeout(() => el.remove(), 220);
    }, 2800);
  },

  render() {
    const trip = window.store.getActiveTrip();
    const metrics = window.store.computeTripMetrics(trip);
    const u = window.utils;

    // Ensure converter target matches trip currency when untouched
    if (!this.ui.convTo) this.ui.convTo = trip.currency;

    // Sidebar Trip Switcher
    document.getElementById('sidebar-trip-title').textContent = trip.title;
    document.getElementById('sidebar-trip-meta').textContent = `${u.fmtDateRange(trip.startDate, trip.endDate)} · ${trip.travelers} pax`;

    const dropdown = document.getElementById('trip-dropdown');
    dropdown.innerHTML = `
      ${window.store.state.trips.map((tr) => `
        <button class="trip-dropdown-item ${tr.id === trip.id ? 'active' : ''}" type="button" data-action="switch-trip" data-trip-id="${u.esc(tr.id)}">
          <div style="min-width:0">
            <span class="td-name">${u.esc(tr.title)}</span>
            <span class="td-meta">${u.esc(tr.region || '')} · ${u.fmtDateRange(tr.startDate, tr.endDate)}</span>
          </div>
          ${tr.id === trip.id ? window.icon('check') : ''}
        </button>
      `).join('')}
      <div class="trip-dropdown-divider"></div>
      <button class="trip-dropdown-new" type="button" data-action="open-new-trip">
        ${window.icon('plus')} Create New Trip
      </button>
    `;

    // Sidebar Nav Badges
    const counts = {
      itinerary: (trip.itineraryItems || []).length,
      destinations: (trip.destinations || []).length,
      expenses: (trip.expenses || []).length,
      bookings: (trip.bookings || []).length,
    };

    document.getElementById('sidebar-nav').innerHTML = window.NAV_ITEMS.map((item) => `
      <button class="nav-item ${this.ui.view === item.id ? 'active' : ''}" type="button" data-nav="${item.id}">
        ${window.icon(item.icon)}
        <span>${item.label}</span>
        ${counts[item.id] !== undefined ? `<span class="nav-badge">${counts[item.id]}</span>` : ''}
      </button>
    `).join('');

    // Mobile Bottom Nav
    document.getElementById('mobile-bottom-nav').innerHTML = window.NAV_ITEMS.map((item) => `
      <button class="mbn-btn ${this.ui.view === item.id ? 'active' : ''}" type="button" data-nav="${item.id}">
        ${window.icon(item.icon)}
        <span>${item.short}</span>
      </button>
    `).join('');

    // Sidebar Mini Budget Meter
    const pct = Math.min(Math.round(metrics.spentPct), 100);
    const barCls = metrics.spentPct > 100 ? 'danger' : metrics.spentPct > 82 ? 'warn' : '';
    document.getElementById('sidebar-budget-mini').innerHTML = `
      <div class="sbm-row">
        <span>Trip Spending</span>
        <span class="sbm-amount">${Math.round(metrics.spentPct)}%</span>
      </div>
      <div class="progress-track"><div class="progress-fill ${barCls}" style="width:${pct}%"></div></div>
      <div class="sbm-sub">
        <span>${u.fmtMoney(metrics.totalSpent, trip.currency)}</span>
        <span>of ${u.fmtMoney(metrics.totalBudget, trip.currency)}</span>
      </div>
    `;

    // Topbar Title, Subtitle, Contextual Action
    const metaByView = {
      overview: {
        title: 'Trip Overview',
        sub: `${trip.title} · ${u.fmtDateRange(trip.startDate, trip.endDate)}`,
        cta: `<button class="btn btn-primary btn-sm" type="button" data-action="open-new-trip">${window.icon('plus')} New Trip</button>`,
      },
      itinerary: {
        title: 'Itinerary Builder',
        sub: `${trip.days.length} days · ${(trip.itineraryItems || []).length} scheduled activities`,
        cta: `<button class="btn btn-primary btn-sm" type="button" data-action="open-add-activity">${window.icon('plus')} Add Activity</button>`,
      },
      destinations: {
        title: 'Saved Destinations',
        sub: `${(trip.destinations || []).length} places saved · ${metrics.unscheduledDests} waiting to be scheduled`,
        cta: `<button class="btn btn-primary btn-sm" type="button" data-action="open-add-dest">${window.icon('plus')} Save Place</button>`,
      },
      budget: {
        title: 'Travel Budget Calculator',
        sub: `Model daily rates, presets & offline currency conversion (${trip.currency})`,
        cta: `<button class="btn btn-secondary btn-sm" type="button" data-action="apply-calc-to-budget">${window.icon('check')} Apply to Budget</button>`,
      },
      expenses: {
        title: 'Expense Tracker',
        sub: `${u.fmtMoney(metrics.totalSpent, trip.currency)} spent · ${metrics.remaining >= 0 ? `${u.fmtMoney(metrics.remaining, trip.currency)} remaining` : `${u.fmtMoney(Math.abs(metrics.remaining), trip.currency)} over budget`}`,
        cta: `<button class="btn btn-primary btn-sm" type="button" data-action="open-add-expense">${window.icon('plus')} Log Expense</button>`,
      },
      bookings: {
        title: 'Bookings Organizer',
        sub: `${metrics.confirmedBookings} confirmed · ${metrics.pendingBookings} pending or waitlisted`,
        cta: `<button class="btn btn-primary btn-sm" type="button" data-action="open-add-booking">${window.icon('plus')} Add Booking</button>`,
      },
    };

    const meta = metaByView[this.ui.view] || metaByView.overview;
    document.getElementById('topbar-title').textContent = meta.title;
    document.getElementById('topbar-subtitle').textContent = meta.sub;
    document.getElementById('topbar-actions').innerHTML = meta.cta;

    // Render View Body
    const main = document.getElementById('main-content');
    main.innerHTML = window.views[this.ui.view](trip, metrics, this.ui);

    // Wire drag-and-drop if on itinerary
    if (this.ui.view === 'itinerary') {
      this.wireItineraryDragDrop(trip);
    }
  },

  wireItineraryDragDrop(trip) {
    const timeline = document.getElementById('itinerary-timeline');
    if (!timeline) return;
    let draggedId = null;

    timeline.querySelectorAll('.tl-item').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        draggedId = card.dataset.itemId;
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        timeline.querySelectorAll('.tl-item').forEach((c) => c.classList.remove('drag-over'));
      });
      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (card.dataset.itemId !== draggedId) card.classList.add('drag-over');
      });
      card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
      card.addEventListener('drop', (e) => {
        e.preventDefault();
        card.classList.remove('drag-over');
        const targetId = card.dataset.itemId;
        if (!draggedId || draggedId === targetId) return;
        const a = trip.itineraryItems.find((i) => i.id === draggedId);
        const b = trip.itineraryItems.find((i) => i.id === targetId);
        if (a && b && a.dayId === b.dayId) {
          const tempTime = a.time;
          a.time = b.time;
          b.time = tempTime;
          window.store.save();
          this.toast('Swapped activity time slots');
          this.render();
        }
      });
    });
  },

  refreshCalculatorOutputs(trip) {
    const u = window.utils;
    const calc = window.store.computeCalculator(trip);
    Object.entries(calc.byCat).forEach(([k, v]) => {
      const el = document.querySelector(`[data-calc-sub="${k}"]`);
      if (el) el.textContent = u.fmtMoney(v, trip.currency);
    });
    const set = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };
    set('calc-grand-total', u.fmtMoney(calc.grandTotal, trip.currency));
    set('calc-per-person', u.fmtMoney(calc.perPerson, trip.currency));
    set('calc-per-day', u.fmtMoney(calc.perDay, trip.currency));
    set('calc-buffer-label', `${calc.bufferPct}% (${u.fmtMoney(calc.bufferAmt, trip.currency)})`);
  },

  bindEvents() {
    // Static chrome buttons
    document.getElementById('brand-home-btn').addEventListener('click', () => this.setView('overview'));
    document.getElementById('mobile-menu-btn').addEventListener('click', () => this.openSidebar());
    document.getElementById('sidebar-close-btn').addEventListener('click', () => this.closeSidebar());
    document.getElementById('sidebar-backdrop').addEventListener('click', () => this.closeSidebar());
    document.getElementById('global-search-btn').addEventListener('click', () => window.modals.openSearch(window.store.getActiveTrip()));
    document.getElementById('open-trip-settings-btn').addEventListener('click', () => window.modals.openTrip(window.store.getActiveTrip()));
    document.getElementById('open-data-modal-btn').addEventListener('click', () => window.modals.openDataModal(window.store.getActiveTrip()));

    const switcherBtn = document.getElementById('trip-switcher-btn');
    const dropdown = document.getElementById('trip-dropdown');
    switcherBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = dropdown.classList.toggle('hidden');
      switcherBtn.setAttribute('aria-expanded', String(!open));
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.trip-switcher-wrap')) {
        dropdown.classList.add('hidden');
        switcherBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        window.modals.openSearch(window.store.getActiveTrip());
      } else if (e.key === 'Escape') {
        window.modals.close();
        dropdown.classList.add('hidden');
        this.closeSidebar();
      }
    });

    // Global delegated clicks
    document.addEventListener('click', (e) => {
      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        this.setView(navBtn.dataset.nav);
        return;
      }

      const btn = e.target.closest('[data-action]');
      if (!btn || btn.tagName === 'INPUT' || btn.tagName === 'SELECT') return;

      const action = btn.dataset.action;
      const trip = window.store.getActiveTrip();
      const u = window.utils;

      switch (action) {
        case 'close-modal':
          window.modals.close();
          break;
        case 'switch-trip':
          window.store.setActiveTrip(btn.dataset.tripId);
          this.ui.selectedDayId = null;
          this.ui.convTo = window.store.getActiveTrip().currency;
          dropdown.classList.add('hidden');
          this.render();
          this.toast(`Switched to ${window.store.getActiveTrip().title}`);
          break;
        case 'open-new-trip':
          dropdown.classList.add('hidden');
          window.modals.openTrip(null);
          break;
        case 'open-trip-settings':
          window.modals.openTrip(trip);
          break;

        /* Itinerary */
        case 'select-day':
          this.ui.selectedDayId = btn.dataset.dayId;
          this.render();
          break;
        case 'add-day': {
          const last = trip.days[trip.days.length - 1];
          const newDay = {
            id: u.uid('day'),
            number: trip.days.length + 1,
            date: last ? u.addDays(last.date, 1) : trip.startDate,
            theme: `Day ${trip.days.length + 1} Exploration`,
          };
          trip.days.push(newDay);
          this.ui.selectedDayId = newDay.id;
          window.store.save();
          this.toast(`Added Day ${newDay.number}`);
          this.render();
          break;
        }
        case 'edit-day': {
          const day = trip.days.find((d) => d.id === btn.dataset.dayId);
          if (day) window.modals.openDay(trip, day);
          break;
        }
        case 'print-itinerary':
          window.print();
          break;
        case 'open-add-activity':
          window.modals.openActivity(trip, null, btn.dataset.dayId || this.ui.selectedDayId);
          break;
        case 'edit-activity': {
          const it = trip.itineraryItems.find((i) => i.id === btn.dataset.id);
          if (it) window.modals.openActivity(trip, it);
          break;
        }
        case 'delete-activity':
          trip.itineraryItems = trip.itineraryItems.filter((i) => i.id !== btn.dataset.id);
          window.store.save();
          this.toast('Activity removed', 'warn');
          this.render();
          break;
        case 'move-activity': {
          const target = trip.itineraryItems.find((i) => i.id === btn.dataset.id);
          if (!target) break;
          const sameDay = trip.itineraryItems
            .filter((i) => i.dayId === target.dayId)
            .sort((a, b) => a.time.localeCompare(b.time));
          const idx = sameDay.findIndex((i) => i.id === target.id);
          const swapIdx = idx + Number(btn.dataset.dir);
          if (swapIdx >= 0 && swapIdx < sameDay.length) {
            const other = sameDay[swapIdx];
            const tmp = target.time;
            target.time = other.time;
            other.time = tmp;
            window.store.save();
            this.render();
          }
          break;
        }

        /* Destinations */
        case 'filter-dest-cat':
          this.ui.destCategory = btn.dataset.val;
          this.render();
          break;
        case 'open-add-dest':
          window.modals.openDestination(trip, null);
          break;
        case 'edit-dest': {
          const d = trip.destinations.find((x) => x.id === btn.dataset.id);
          if (d) window.modals.openDestination(trip, d);
          break;
        }
        case 'delete-dest':
          trip.destinations = trip.destinations.filter((x) => x.id !== btn.dataset.id);
          window.store.save();
          this.toast('Destination removed', 'warn');
          this.render();
          break;
        case 'toggle-dest-fav': {
          const d = trip.destinations.find((x) => x.id === btn.dataset.id);
          if (d) {
            d.favorite = !d.favorite;
            window.store.save();
            this.render();
          }
          break;
        }
        case 'schedule-dest': {
          const d = trip.destinations.find((x) => x.id === btn.dataset.id);
          if (d) window.modals.openScheduleDestination(trip, d);
          break;
        }

        /* Budget Calculator */
        case 'apply-budget-preset': {
          const p = window.BUDGET_PRESETS[btn.dataset.preset];
          if (p) {
            trip.calculator = {
              preset: btn.dataset.preset,
              flights: p.flights,
              stays: p.stays,
              dining: p.dining,
              activities: p.activities,
              transit: p.transit,
              shopping: p.shopping,
              bufferPct: p.bufferPct,
            };
            window.store.save();
            this.toast(`Applied ${p.label} rate preset`);
            this.render();
          }
          break;
        }
        case 'apply-calc-to-budget': {
          const calc = window.store.computeCalculator(trip);
          Object.keys(calc.byCat).forEach((k) => {
            trip.budgetPlan[k] = Math.round(calc.byCat[k]);
          });
          // Roll buffer proportionally into shopping/misc or preserve exact
          if (calc.bufferAmt > 0) {
            trip.budgetPlan.shopping = Math.round(trip.budgetPlan.shopping + calc.bufferAmt);
          }
          window.store.save();
          this.toast(`Trip budget updated to ${u.fmtMoney(calc.grandTotal, trip.currency)}`);
          this.render();
          break;
        }

        /* Expenses */
        case 'filter-exp-cat':
          this.ui.expCategory = btn.dataset.val;
          this.render();
          break;
        case 'open-add-expense':
          window.modals.openExpense(trip, null);
          break;
        case 'edit-expense': {
          const ex = trip.expenses.find((x) => x.id === btn.dataset.id);
          if (ex) window.modals.openExpense(trip, ex);
          break;
        }
        case 'delete-expense':
          trip.expenses = trip.expenses.filter((x) => x.id !== btn.dataset.id);
          // Unlink if tied to a booking
          trip.bookings.forEach((b) => {
            if (b.loggedExpenseId === btn.dataset.id) b.loggedExpenseId = null;
          });
          window.store.save();
          this.toast('Expense deleted', 'warn');
          this.render();
          break;
        case 'export-expenses-csv': {
          const csv = window.store.exportExpensesCSV(trip);
          const slug = trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
          u.downloadFile(`${slug}-expenses.csv`, csv, 'text/csv;charset=utf-8');
          this.toast('Exported expenses CSV');
          break;
        }

        /* Bookings */
        case 'filter-booking-type':
          this.ui.bookingType = btn.dataset.val;
          this.render();
          break;
        case 'open-add-booking':
          window.modals.openBooking(trip, null);
          break;
        case 'edit-booking': {
          const b = trip.bookings.find((x) => x.id === btn.dataset.id);
          if (b) window.modals.openBooking(trip, b);
          break;
        }
        case 'delete-booking':
          trip.bookings = trip.bookings.filter((x) => x.id !== btn.dataset.id);
          window.store.save();
          this.toast('Booking removed', 'warn');
          this.render();
          break;
        case 'copy-code': {
          const code = btn.dataset.code || '';
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(code).then(
              () => this.toast(`Copied confirmation code ${code}`),
              () => this.toast(`Code: ${code}`)
            );
          } else {
            this.toast(`Code: ${code}`);
          }
          break;
        }
        case 'booking-to-expense': {
          const b = trip.bookings.find((x) => x.id === btn.dataset.id);
          if (!b || b.loggedExpenseId) break;
          const names = trip.travelerNames?.length ? trip.travelerNames : ['Adriana'];
          const newExp = {
            id: u.uid('exp'),
            date: new Date().toISOString().slice(0, 10),
            title: b.title,
            category: b.type || 'activities',
            amount: Number(b.cost) || 0,
            originalCurrency: trip.currency,
            originalAmount: Number(b.cost) || 0,
            paidBy: names[0],
            paymentMethod: 'Credit Card',
            split: names.length > 1,
            notes: `From booking ${b.confirmationCode || ''}`.trim(),
          };
          trip.expenses.unshift(newExp);
          b.loggedExpenseId = newExp.id;
          window.store.save();
          this.toast('Logged booking as expense');
          this.render();
          break;
        }
      }
    });

    // Delegated changes (checkboxes, selects)
    document.addEventListener('change', (e) => {
      const el = e.target;
      const trip = window.store.getActiveTrip();

      if (el.dataset.action === 'toggle-activity-done') {
        const it = trip.itineraryItems.find((i) => i.id === el.dataset.id);
        if (it) {
          it.completed = el.checked;
          window.store.save();
          this.render();
        }
      } else if (el.dataset.action === 'filter-dest-status') {
        this.ui.destStatus = el.value;
        this.render();
      } else if (el.dataset.action === 'filter-booking-status') {
        this.ui.bookingStatus = el.value;
        this.render();
      } else if (el.dataset.action === 'sort-exp') {
        this.ui.expSort = el.value;
        this.render();
      } else if (el.dataset.calcParam) {
        if (el.dataset.calcParam === 'travelers') {
          trip.travelers = Math.max(Number(el.value) || 1, 1);
        } else if (el.dataset.calcParam === 'currency') {
          trip.currency = el.value;
          this.ui.convTo = el.value;
        }
        window.store.save();
        this.render();
      } else if (el.dataset.action === 'update-converter') {
        this.updateConverter();
      }
    });

    // Delegated live inputs (search bars, sliders, converter)
    document.addEventListener('input', (e) => {
      const el = e.target;
      const trip = window.store.getActiveTrip();

      if (el.dataset.calcField) {
        const key = el.dataset.calcField;
        const val = Math.max(Number(el.value) || 0, 0);
        if (!trip.calculator) trip.calculator = { ...window.BUDGET_PRESETS.balanced };
        trip.calculator[key] = val;
        trip.calculator.preset = 'custom';
        // Sync paired range/number control without re-rendering whole page
        document.querySelectorAll(`[data-calc-field="${key}"]`).forEach((peer) => {
          if (peer !== el) peer.value = peer.type === 'range' ? Math.min(val, Number(peer.max)) : val;
        });
        document.querySelectorAll('.preset-btn').forEach((b) => b.classList.remove('active'));
        window.store.save();
        this.refreshCalculatorOutputs(trip);
      } else if (el.dataset.action === 'update-converter') {
        this.updateConverter();
      } else if (el.dataset.action === 'search-dest') {
        this.ui.destQuery = el.value;
        const pos = el.selectionStart;
        this.render();
        const next = document.querySelector('[data-action="search-dest"]');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      } else if (el.dataset.action === 'search-exp') {
        this.ui.expQuery = el.value;
        const pos = el.selectionStart;
        this.render();
        const next = document.querySelector('[data-action="search-exp"]');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      } else if (el.dataset.action === 'search-booking') {
        this.ui.bookingQuery = el.value;
        const pos = el.selectionStart;
        this.render();
        const next = document.querySelector('[data-action="search-booking"]');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      }
    });
  },

  updateConverter() {
    const amt = Number(document.getElementById('conv-amount')?.value) || 0;
    const from = document.getElementById('conv-from')?.value || 'USD';
    const to = document.getElementById('conv-to')?.value || 'USD';
    this.ui.convAmount = amt;
    this.ui.convFrom = from;
    this.ui.convTo = to;
    const out = window.utils.convertCurrency(amt, from, to);
    const resEl = document.getElementById('conv-result');
    if (resEl) resEl.textContent = window.utils.fmtMoney(out, to);
  },
};

document.addEventListener('DOMContentLoaded', () => window.app.init());
