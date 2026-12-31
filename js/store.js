/* ============================================================
   Adriana Travel Planner — State Store, Selectors & Utilities
   ============================================================ */

window.STORAGE_KEY = 'adriana_travel_planner_v1';

window.utils = {
  uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  },

  esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  currencyInfo(code) {
    return window.CURRENCIES[code] || window.CURRENCIES.USD;
  },

  fmtMoney(amount, currencyCode = 'USD', compact = false) {
    const num = Number(amount) || 0;
    const info = this.currencyInfo(currencyCode);
    const abs = Math.abs(num);
    const sign = num < 0 ? '-' : '';
    const isZeroDecimal = currencyCode === 'JPY';
    let formatted;
    if (compact && abs >= 10000) {
      formatted = `${(abs / 1000).toFixed(1)}k`;
    } else if (isZeroDecimal) {
      formatted = Math.round(abs).toLocaleString('en-US');
    } else {
      formatted = abs.toLocaleString('en-US', {
        minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      });
    }
    return `${sign}${info.symbol}${formatted}`;
  },

  convertCurrency(amount, fromCode, toCode) {
    const from = this.currencyInfo(fromCode);
    const to = this.currencyInfo(toCode);
    const usd = (Number(amount) || 0) * from.rateToUSD;
    return usd / to.rateToUSD;
  },

  fmtDate(iso, opts = { month: 'short', day: 'numeric' }) {
    if (!iso) return '—';
    const d = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-US', opts);
  },

  fmtWeekdayDate(iso) {
    return this.fmtDate(iso, { weekday: 'short', month: 'short', day: 'numeric' });
  },

  fmtDateRange(startIso, endIso) {
    if (!startIso) return 'Dates TBD';
    if (!endIso || endIso === startIso) return this.fmtDate(startIso, { month: 'short', day: 'numeric', year: 'numeric' });
    const s = new Date(`${startIso}T00:00:00`);
    const e = new Date(`${endIso}T00:00:00`);
    const sameYear = s.getFullYear() === e.getFullYear();
    const sameMonth = sameYear && s.getMonth() === e.getMonth();
    if (sameMonth) {
      return `${s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${e.getDate()}, ${e.getFullYear()}`;
    }
    return `${this.fmtDate(startIso)} – ${this.fmtDate(endIso, { month: 'short', day: 'numeric', year: 'numeric' })}`;
  },

  tripDurationDays(trip) {
    if (!trip.startDate || !trip.endDate) return Math.max(trip.days.length, 1);
    const s = new Date(`${trip.startDate}T00:00:00`);
    const e = new Date(`${trip.endDate}T00:00:00`);
    const diff = Math.round((e - s) / 86400000) + 1;
    return Math.max(diff, trip.days.length || 1);
  },

  addDays(iso, count) {
    if (!iso) {
      const base = new Date();
      base.setDate(base.getDate() + count);
      return base.toISOString().slice(0, 10);
    }
    const d = new Date(`${iso}T00:00:00`);
    d.setDate(d.getDate() + count);
    return d.toISOString().slice(0, 10);
  },

  daysUntil(iso) {
    if (!iso) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(`${iso}T00:00:00`);
    return Math.round((target - today) / 86400000);
  },

  catMeta(key) {
    return window.BUDGET_CATEGORIES.find((c) => c.key === key) || {
      key: key || 'activities',
      label: key ? key.charAt(0).toUpperCase() + key.slice(1) : 'Other',
      color: '#52734d',
      icon: 'sparkles',
    };
  },

  downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

window.store = {
  state: null,

  load() {
    try {
      const raw = localStorage.getItem(window.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.trips) && parsed.trips.length > 0) {
          this.state = parsed;
          return this.state;
        }
      }
    } catch (e) {
      console.warn('Could not load saved state, using seed data.', e);
    }
    this.state = window.createSeedState();
    this.save();
    return this.state;
  },

  save() {
    try {
      localStorage.setItem(window.STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn('Could not persist state.', e);
    }
  },

  reset() {
    this.state = window.createSeedState();
    this.save();
    return this.state;
  },

  getActiveTrip() {
    const t = this.state.trips.find((tr) => tr.id === this.state.activeTripId);
    return t || this.state.trips[0];
  },

  setActiveTrip(tripId) {
    if (this.state.trips.some((t) => t.id === tripId)) {
      this.state.activeTripId = tripId;
      this.save();
    }
  },

  computeTripMetrics(trip) {
    const totalBudget = Object.values(trip.budgetPlan || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    const totalSpent = (trip.expenses || []).reduce((a, e) => a + (Number(e.amount) || 0), 0);
    const remaining = totalBudget - totalSpent;
    const spentPct = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

    const spentByCat = {};
    const plannedByCat = {};
    window.BUDGET_CATEGORIES.forEach((c) => {
      spentByCat[c.key] = 0;
      plannedByCat[c.key] = 0;
    });

    (trip.expenses || []).forEach((e) => {
      const k = spentByCat[e.category] !== undefined ? e.category : 'shopping';
      spentByCat[k] += Number(e.amount) || 0;
    });

    (trip.itineraryItems || []).forEach((it) => {
      const k = plannedByCat[it.category] !== undefined ? it.category : 'activities';
      plannedByCat[k] += Number(it.cost) || 0;
    });

    const totalItineraryEst = (trip.itineraryItems || []).reduce((a, i) => a + (Number(i.cost) || 0), 0);
    const confirmedBookings = (trip.bookings || []).filter((b) => b.status === 'Confirmed').length;
    const pendingBookings = (trip.bookings || []).filter((b) => b.status === 'Pending' || b.status === 'Waitlisted').length;
    const unscheduledDests = (trip.destinations || []).filter((d) => d.status !== 'Scheduled').length;
    const duration = window.utils.tripDurationDays(trip);
    const nights = Math.max(duration - 1, 1);

    // Split balance calculation across travelerNames
    const names = Array.isArray(trip.travelerNames) && trip.travelerNames.length
      ? trip.travelerNames
      : ['Adriana'];
    const paidMap = {};
    const shareMap = {};
    names.forEach((n) => {
      paidMap[n] = 0;
      shareMap[n] = 0;
    });

    (trip.expenses || []).forEach((e) => {
      const amt = Number(e.amount) || 0;
      const payer = names.includes(e.paidBy) ? e.paidBy : names[0];
      paidMap[payer] += amt;
      if (e.split && names.length > 1) {
        const each = amt / names.length;
        names.forEach((n) => { shareMap[n] += each; });
      } else {
        shareMap[payer] += amt;
      }
    });

    const balances = names.map((name) => ({
      name,
      paid: paidMap[name],
      share: shareMap[name],
      net: paidMap[name] - shareMap[name],
    }));

    return {
      totalBudget,
      totalSpent,
      remaining,
      spentPct,
      spentByCat,
      plannedByCat,
      totalItineraryEst,
      confirmedBookings,
      pendingBookings,
      unscheduledDests,
      duration,
      nights,
      balances,
    };
  },

  computeCalculator(trip) {
    const calc = trip.calculator || window.BUDGET_PRESETS.balanced;
    const days = window.utils.tripDurationDays(trip);
    const nights = Math.max(days - 1, 1);
    const travelers = Math.max(Number(trip.travelers) || 1, 1);

    const byCat = {
      flights: (Number(calc.flights) || 0) * travelers,
      stays: (Number(calc.stays) || 0) * nights,
      dining: (Number(calc.dining) || 0) * travelers * days,
      activities: (Number(calc.activities) || 0) * travelers * days,
      transit: (Number(calc.transit) || 0) * travelers * days,
      shopping: (Number(calc.shopping) || 0) * travelers,
    };

    const subtotal = Object.values(byCat).reduce((a, b) => a + b, 0);
    const bufferPct = Number(calc.bufferPct) || 0;
    const bufferAmt = subtotal * (bufferPct / 100);
    const grandTotal = subtotal + bufferAmt;

    return {
      days,
      nights,
      travelers,
      byCat,
      subtotal,
      bufferPct,
      bufferAmt,
      grandTotal,
      perPerson: grandTotal / travelers,
      perDay: grandTotal / days,
    };
  },

  exportJSON() {
    return JSON.stringify(this.state, null, 2);
  },

  importJSON(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !Array.isArray(parsed.trips) || parsed.trips.length === 0) {
      throw new Error('Invalid backup format: missing trips array.');
    }
    this.state = parsed;
    if (!this.state.trips.some((t) => t.id === this.state.activeTripId)) {
      this.state.activeTripId = this.state.trips[0].id;
    }
    this.save();
  },

  exportExpensesCSV(trip) {
    const header = ['Date', 'Description', 'Category', 'Amount', 'Currency', 'Original Amount', 'Original Currency', 'Paid By', 'Payment Method', 'Split', 'Notes'];
    const rows = (trip.expenses || []).map((e) => [
      e.date,
      e.title,
      window.utils.catMeta(e.category).label,
      Number(e.amount || 0).toFixed(2),
      trip.currency,
      Number(e.originalAmount ?? e.amount ?? 0).toFixed(2),
      e.originalCurrency || trip.currency,
      e.paidBy || '',
      e.paymentMethod || '',
      e.split ? 'Yes' : 'No',
      e.notes || '',
    ]);
    return [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
  },
};
