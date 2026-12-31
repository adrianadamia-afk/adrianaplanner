/* ============================================================
   Adriana Travel Planner — View Renderers
   ============================================================ */

window.views = {
  /* -------------------- 1. OVERVIEW -------------------- */
  overview(trip, m) {
    const u = window.utils;
    const daysAway = u.daysUntil(trip.startDate);
    let countdownText = 'Upcoming trip';
    if (daysAway !== null) {
      if (daysAway > 1) countdownText = `${daysAway} days to go`;
      else if (daysAway === 1) countdownText = 'Tomorrow!';
      else if (daysAway === 0) countdownText = 'Departing today!';
      else countdownText = `Started ${Math.abs(daysAway)}d ago`;
    }

    const firstDay = trip.days[0];
    const upcomingItems = (trip.itineraryItems || [])
      .filter((it) => firstDay ? it.dayId === firstDay.id : true)
      .sort((a, b) => a.time.localeCompare(b.time))
      .slice(0, 5);

    const donutItems = window.BUDGET_CATEGORIES.map((c) => ({
      label: c.label,
      color: c.color,
      value: m.spentByCat[c.key] || 0,
    }));

    const budgetPct = Math.min(Math.round(m.spentPct), 100);
    const barClass = m.spentPct > 100 ? 'danger' : m.spentPct > 82 ? 'warn' : '';

    const alerts = [];
    if (m.pendingBookings > 0) {
      alerts.push({
        iconName: 'ticket',
        bg: 'var(--status-warn-soft)',
        color: 'var(--status-warn)',
        title: `${m.pendingBookings} booking${m.pendingBookings > 1 ? 's' : ''} awaiting confirmation`,
        desc: 'Review pending or waitlisted reservations in Bookings.',
        nav: 'bookings',
        cta: 'View Bookings',
      });
    }
    if (m.unscheduledDests > 0) {
      alerts.push({
        iconName: 'mapPin',
        bg: 'var(--teal-soft)',
        color: 'var(--teal)',
        title: `${m.unscheduledDests} saved destination${m.unscheduledDests > 1 ? 's' : ''} unscheduled`,
        desc: 'Drop them straight onto a day in your itinerary.',
        nav: 'destinations',
        cta: 'Browse Places',
      });
    }
    alerts.push({
      iconName: m.remaining >= 0 ? 'checkCircle' : 'alert',
      bg: m.remaining >= 0 ? 'var(--status-ok-soft)' : 'var(--status-danger-soft)',
      color: m.remaining >= 0 ? 'var(--status-ok)' : 'var(--status-danger)',
      title: m.remaining >= 0
        ? `${u.fmtMoney(m.remaining, trip.currency)} remaining in budget`
        : `${u.fmtMoney(Math.abs(m.remaining), trip.currency)} over total budget`,
      desc: 'Refine category allocations or model daily costs in Budget Calculator.',
      nav: 'budget',
      cta: 'Open Calculator',
    });

    return `
      <section class="hero-banner">
        <img class="hero-bg" src="${u.esc(trip.cover || 'assets/cover-kyoto.svg')}" alt="${u.esc(trip.title)}" />
        <div class="hero-scrim"></div>
        <div class="hero-content">
          <div>
            <div class="hero-eyebrow">
              <span>${u.esc(trip.region || 'Destination')}</span>
              <span class="hero-countdown">${window.icon('clock')} ${u.esc(countdownText)}</span>
            </div>
            <h2 class="hero-title">${u.esc(trip.title)}</h2>
            <div class="hero-meta">
              <span>${window.icon('calendar')} ${u.esc(u.fmtDateRange(trip.startDate, trip.endDate))} (${m.duration} days)</span>
              <span>${window.icon('users')} ${trip.travelers} traveler${trip.travelers > 1 ? 's' : ''} (${u.esc((trip.travelerNames || []).join(', '))})</span>
              <span>${window.icon('wallet')} ${u.esc(trip.currency)} budget</span>
            </div>
          </div>
          <div class="hero-actions">
            <button class="btn btn-hero-light" type="button" data-action="open-add-activity">
              ${window.icon('plus')} Add Activity
            </button>
            <button class="btn btn-hero-glass" type="button" data-action="open-add-expense">
              ${window.icon('wallet')} Log Expense
            </button>
          </div>
        </div>
      </section>

      <section class="kpi-grid">
        <article class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Total Trip Budget</span>
            <span class="kpi-icon" style="background:var(--teal-soft);color:var(--teal)">${window.icon('calculator')}</span>
          </div>
          <div class="kpi-value">${u.fmtMoney(m.totalBudget, trip.currency)}</div>
          <div class="kpi-foot">
            <span>${u.fmtMoney(m.totalBudget / Math.max(trip.travelers, 1), trip.currency)} / person</span>
            <span>${u.fmtMoney(m.totalBudget / m.duration, trip.currency)} / day</span>
          </div>
        </article>

        <article class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Expenses Logged</span>
            <span class="kpi-icon" style="background:var(--terracotta-soft);color:var(--terracotta)">${window.icon('wallet')}</span>
          </div>
          <div class="kpi-value">${u.fmtMoney(m.totalSpent, trip.currency)}</div>
          <div class="progress-track"><div class="progress-fill ${barClass}" style="width:${budgetPct}%"></div></div>
          <div class="kpi-foot">
            <span>${Math.round(m.spentPct)}% of budget used</span>
            <span>${(trip.expenses || []).length} entries</span>
          </div>
        </article>

        <article class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Bookings Confirmed</span>
            <span class="kpi-icon" style="background:var(--status-ok-soft);color:var(--status-ok)">${window.icon('ticket')}</span>
          </div>
          <div class="kpi-value">${m.confirmedBookings} / ${(trip.bookings || []).length}</div>
          <div class="kpi-foot">
            <span>${m.pendingBookings} pending / waitlist</span>
            <button class="btn-ghost" style="font-size:12px;font-weight:600;color:var(--teal)" type="button" data-nav="bookings">Manage →</button>
          </div>
        </article>

        <article class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Saved Destinations</span>
            <span class="kpi-icon" style="background:var(--cat-transit-soft);color:var(--cat-transit)">${window.icon('mapPin')}</span>
          </div>
          <div class="kpi-value">${(trip.destinations || []).length}</div>
          <div class="kpi-foot">
            <span>${m.unscheduledDests} bucket list</span>
            <button class="btn-ghost" style="font-size:12px;font-weight:600;color:var(--teal)" type="button" data-nav="destinations">Explore →</button>
          </div>
        </article>
      </section>

      <section class="dashboard-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">${firstDay ? `Day ${firstDay.number}: ${u.esc(firstDay.theme)}` : 'Itinerary Snapshot'}</h3>
              <p class="card-subtitle">${firstDay ? u.esc(u.fmtWeekdayDate(firstDay.date)) : 'Plan your daily schedule'}</p>
            </div>
            <button class="btn btn-secondary btn-sm" type="button" data-nav="itinerary">
              Full Itinerary ${window.icon('arrowRight')}
            </button>
          </div>
          ${upcomingItems.length === 0 ? `
            <div class="empty-state" style="padding:28px 18px">
              <p style="margin-bottom:12px">No activities scheduled for Day 1 yet.</p>
              <button class="btn btn-primary btn-sm" type="button" data-action="open-add-activity">${window.icon('plus')} Add First Activity</button>
            </div>
          ` : `
            <div class="mini-timeline">
              ${upcomingItems.map((item) => {
                const cm = u.catMeta(item.category);
                return `
                  <div class="mini-tl-item">
                    <span class="mini-tl-time">${u.esc(item.time)}</span>
                    <div class="mini-tl-body">
                      <div class="mini-tl-title">${u.esc(item.title)}</div>
                      <div class="mini-tl-meta">${u.esc(item.location || cm.label)}${item.duration ? ` · ${u.esc(item.duration)}` : ''}</div>
                    </div>
                    <span class="mini-tl-cost">${item.cost > 0 ? u.fmtMoney(item.cost, trip.currency) : 'Free'}</span>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Spending Breakdown</h3>
              <p class="card-subtitle">Actual expenses by category (${u.esc(trip.currency)})</p>
            </div>
            <button class="btn btn-secondary btn-sm" type="button" data-nav="expenses">
              Expenses ${window.icon('arrowRight')}
            </button>
          </div>
          ${window.charts.renderDonut(donutItems, trip.currency, 'Spent')}
        </div>
      </section>

      <section class="alert-list">
        ${alerts.map((a) => `
          <div class="alert-card">
            <span class="alert-icon" style="background:${a.bg};color:${a.color}">${window.icon(a.iconName)}</span>
            <div style="flex:1;min-width:0">
              <div class="alert-title">${u.esc(a.title)}</div>
              <div class="alert-desc">${u.esc(a.desc)}</div>
              <button type="button" data-nav="${a.nav}" style="margin-top:8px;font-size:12px;font-weight:600;color:var(--teal)">${u.esc(a.cta)} →</button>
            </div>
          </div>
        `).join('')}
      </section>

      ${trip.notes ? `
        <section class="card" style="margin-top:18px;background:var(--bg-sidebar)">
          <div style="display:flex;align-items:flex-start;gap:12px">
            <span class="kpi-icon" style="background:var(--teal-soft);color:var(--teal);flex-shrink:0">${window.icon('bookmark')}</span>
            <div style="flex:1">
              <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink-muted);margin-bottom:3px">Trip Notes</div>
              <p style="font-size:13.5px;color:var(--ink-secondary)">${u.esc(trip.notes)}</p>
            </div>
            <button class="btn btn-ghost btn-sm" type="button" data-action="open-trip-settings">${window.icon('edit')} Edit</button>
          </div>
        </section>
      ` : ''}
    `;
  },

  /* -------------------- 2. ITINERARIES -------------------- */
  itinerary(trip, m, ui) {
    const u = window.utils;
    const days = trip.days || [];
    if (!days.some((d) => d.id === ui.selectedDayId) && days.length > 0) {
      ui.selectedDayId = days[0].id;
    }
    const activeDay = days.find((d) => d.id === ui.selectedDayId) || days[0];
    const dayItems = activeDay
      ? (trip.itineraryItems || [])
          .filter((it) => it.dayId === activeDay.id)
          .sort((a, b) => a.time.localeCompare(b.time))
      : [];

    const dayEst = dayItems.reduce((sum, i) => sum + (Number(i.cost) || 0), 0);
    const dailyTarget = m.totalBudget / Math.max(m.duration, 1);

    return `
      <div class="day-rail" role="tablist" aria-label="Trip days">
        ${days.map((d) => {
          const count = (trip.itineraryItems || []).filter((it) => it.dayId === d.id).length;
          return `
            <button
              class="day-tab ${activeDay && d.id === activeDay.id ? 'active' : ''}"
              type="button"
              role="tab"
              aria-selected="${activeDay && d.id === activeDay.id}"
              data-action="select-day"
              data-day-id="${u.esc(d.id)}"
            >
              <div class="day-tab-num">Day ${d.number}</div>
              <div class="day-tab-date">${u.esc(u.fmtDate(d.date))}</div>
              <div class="day-tab-count">${count} stop${count === 1 ? '' : 's'}</div>
            </button>
          `;
        }).join('')}
        <button class="day-tab-add" type="button" data-action="add-day">
          ${window.icon('plus')}
          <span>Add Day</span>
        </button>
      </div>

      ${activeDay ? `
        <div class="day-header-card">
          <div>
            <h2 class="day-header-title">Day ${activeDay.number} · ${u.esc(activeDay.theme || 'Untitled Day')}</h2>
            <div class="day-header-meta">
              <span>${window.icon('calendar')} ${u.esc(u.fmtWeekdayDate(activeDay.date))}</span>
              <span>${window.icon('wallet')} Day est.: <strong>${u.fmtMoney(dayEst, trip.currency)}</strong> (avg target ${u.fmtMoney(dailyTarget, trip.currency)})</span>
              <span>${window.icon('checkCircle')} ${dayItems.filter((i) => i.completed).length} / ${dayItems.length} done</span>
            </div>
          </div>
          <div class="day-header-actions">
            <button class="btn btn-secondary btn-sm" type="button" data-action="edit-day" data-day-id="${u.esc(activeDay.id)}">${window.icon('edit')} Day Details</button>
            <button class="btn btn-secondary btn-sm" type="button" data-action="print-itinerary">${window.icon('printer')} Print</button>
            <button class="btn btn-primary btn-sm" type="button" data-action="open-add-activity" data-day-id="${u.esc(activeDay.id)}">${window.icon('plus')} Add Activity</button>
          </div>
        </div>

        ${dayItems.length === 0 ? `
          <div class="empty-state">
            <div class="empty-state-icon">${window.icon('calendar')}</div>
            <h3>A blank canvas for Day ${activeDay.number}</h3>
            <p>Add activities, dining reservations, or drop in places straight from your Saved Destinations.</p>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
              <button class="btn btn-primary" type="button" data-action="open-add-activity" data-day-id="${u.esc(activeDay.id)}">${window.icon('plus')} Add Activity</button>
              <button class="btn btn-secondary" type="button" data-nav="destinations">${window.icon('mapPin')} From Saved Places</button>
            </div>
          </div>
        ` : `
          <div class="timeline" id="itinerary-timeline">
            ${dayItems.map((item, idx) => {
              const cm = u.catMeta(item.category);
              const linkedBooking = item.bookingId ? (trip.bookings || []).find((b) => b.id === item.bookingId) : null;
              return `
                <article
                  class="tl-item ${item.completed ? 'completed' : ''}"
                  draggable="true"
                  data-item-id="${u.esc(item.id)}"
                  data-day-id="${u.esc(activeDay.id)}"
                >
                  <span class="tl-node" style="border-color:${cm.color}"></span>
                  <div class="tl-time-col">
                    <span class="tl-time">${u.esc(item.time)}</span>
                    <span class="tl-duration">${u.esc(item.duration || 'Flexible')}</span>
                  </div>
                  <div class="tl-body">
                    <div class="tl-title-row">
                      <label class="checkbox-row" style="gap:8px">
                        <input type="checkbox" ${item.completed ? 'checked' : ''} data-action="toggle-activity-done" data-id="${u.esc(item.id)}" />
                        <span class="tl-title">${u.esc(item.title)}</span>
                      </label>
                    </div>
                    ${item.location ? `<div class="tl-location">${window.icon('mapPin')} ${u.esc(item.location)}</div>` : ''}
                    ${item.notes ? `<p class="tl-notes">${u.esc(item.notes)}</p>` : ''}
                    <div class="tl-meta-chips">
                      <span class="badge cat-${u.esc(item.category)}">${window.icon(cm.icon)} ${u.esc(cm.label)}</span>
                      <span class="badge badge-neutral tabular">${item.cost > 0 ? u.fmtMoney(item.cost, trip.currency) : 'Free / Included'}</span>
                      ${linkedBooking ? `<button class="badge badge-teal" type="button" data-nav="bookings" title="View booking">${window.icon('ticket')} ${u.esc(linkedBooking.confirmationCode || 'Booking Linked')}</button>` : ''}
                    </div>
                  </div>
                  <div class="tl-actions">
                    <span class="icon-btn sm drag-handle" title="Drag to swap time slot">${window.icon('grip')}</span>
                    <button class="icon-btn sm" type="button" title="Move up" ${idx === 0 ? 'disabled style="opacity:0.3"' : ''} data-action="move-activity" data-id="${u.esc(item.id)}" data-dir="-1">${window.icon('chevronUp')}</button>
                    <button class="icon-btn sm" type="button" title="Move down" ${idx === dayItems.length - 1 ? 'disabled style="opacity:0.3"' : ''} data-action="move-activity" data-id="${u.esc(item.id)}" data-dir="1">${window.icon('chevronDown')}</button>
                    <button class="icon-btn sm" type="button" title="Edit activity" data-action="edit-activity" data-id="${u.esc(item.id)}">${window.icon('edit')}</button>
                    <button class="icon-btn sm danger" type="button" title="Delete activity" data-action="delete-activity" data-id="${u.esc(item.id)}">${window.icon('trash')}</button>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
          <p class="field-hint" style="margin-top:14px;display:flex;align-items:center;gap:6px">
            ${window.icon('grip')} Tip: Drag cards or use the arrows to swap time slots smoothly within the day.
          </p>
        `}
      ` : `
        <div class="empty-state">
          <div class="empty-state-icon">${window.icon('calendar')}</div>
          <h3>No days created yet</h3>
          <p>Start building your day-by-day itinerary by adding Day 1.</p>
          <button class="btn btn-primary" type="button" data-action="add-day">${window.icon('plus')} Create Day 1</button>
        </div>
      `}
    `;
  },

  /* -------------------- 3. SAVED DESTINATIONS -------------------- */
  destinations(trip, m, ui) {
    const u = window.utils;
    const catFilter = ui.destCategory || 'All';
    const statusFilter = ui.destStatus || 'All';
    const q = (ui.destQuery || '').trim().toLowerCase();

    const filtered = (trip.destinations || []).filter((d) => {
      if (catFilter !== 'All' && d.category !== catFilter) return false;
      if (statusFilter === 'Favorites' && !d.favorite) return false;
      if (statusFilter !== 'All' && statusFilter !== 'Favorites' && d.status !== statusFilter) return false;
      if (q && !`${d.name} ${d.location} ${d.country} ${d.notes}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const catClassMap = {
      Sightseeing: 'cat-sightseeing',
      Nature: 'cat-nature',
      Dining: 'cat-dining',
      Culture: 'cat-culture',
      Stay: 'cat-stays',
      Shopping: 'cat-shopping',
    };

    return `
      <div class="toolbar">
        <div class="filter-pills">
          ${['All', ...window.DEST_CATEGORIES].map((cat) => `
            <button class="pill ${catFilter === cat ? 'active' : ''}" type="button" data-action="filter-dest-cat" data-val="${u.esc(cat)}">${u.esc(cat)}</button>
          `).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <select class="search-input" style="padding-left:14px;width:auto;min-width:138px" data-action="filter-dest-status" aria-label="Filter by status">
            ${['All', 'Favorites', 'Bucket List', 'Scheduled'].map((s) => `<option value="${s}" ${statusFilter === s ? 'selected' : ''}>Status: ${s}</option>`).join('')}
          </select>
          <div class="search-input-wrap">
            ${window.icon('search')}
            <input class="search-input" type="search" placeholder="Search places…" value="${u.esc(ui.destQuery || '')}" data-action="search-dest" />
          </div>
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">${window.icon('mapPin')}</div>
          <h3>No matching destinations</h3>
          <p>Save restaurants, viewpoints, ryokans, and neighborhoods you don't want to miss.</p>
          <button class="btn btn-primary" type="button" data-action="open-add-dest">${window.icon('plus')} Save Destination</button>
        </div>
      ` : `
        <div class="dest-grid">
          ${filtered.map((d) => `
            <article class="dest-card">
              <div class="dest-media">
                <img src="${u.esc(d.image || 'assets/cover-kyoto.svg')}" alt="${u.esc(d.name)}" />
                <div class="dest-media-scrim"></div>
                <span class="dest-status-float badge ${d.status === 'Scheduled' ? 'badge-ok' : 'badge-warn'}">${u.esc(d.status)}</span>
                <button class="dest-fav-btn ${d.favorite ? 'active' : ''}" type="button" aria-label="Toggle favorite" data-action="toggle-dest-fav" data-id="${u.esc(d.id)}">
                  ${window.icon(d.favorite ? 'heartFilled' : 'heart')}
                </button>
              </div>
              <div class="dest-body">
                <div class="dest-country">${u.esc(d.location || d.country)}</div>
                <h3 class="dest-title">${u.esc(d.name)}</h3>
                <p class="dest-desc">${u.esc(d.notes || 'Saved to your trip collection.')}</p>
                <div class="dest-meta-row">
                  <span class="badge ${catClassMap[d.category] || 'badge-neutral'}">${u.esc(d.category)}</span>
                  <span class="badge badge-neutral">${u.esc(d.priority || 'Bucket List')}</span>
                  <span class="tabular">${d.estimatedCost > 0 ? u.fmtMoney(d.estimatedCost, trip.currency) : 'Free'}</span>
                </div>
                ${d.bestTime ? `<div class="field-hint" style="margin-bottom:10px;display:flex;align-items:center;gap:5px">${window.icon('clock')} Best: ${u.esc(d.bestTime)}</div>` : ''}
                <div class="dest-footer">
                  <button class="btn btn-primary btn-sm" type="button" data-action="schedule-dest" data-id="${u.esc(d.id)}">
                    ${window.icon('calendar')} Add to Day
                  </button>
                  <div style="display:flex;gap:2px">
                    ${d.website ? `<a class="icon-btn sm" href="${u.esc(d.website)}" target="_blank" rel="noopener noreferrer" title="Open link">${window.icon('external')}</a>` : ''}
                    <button class="icon-btn sm" type="button" title="Edit" data-action="edit-dest" data-id="${u.esc(d.id)}">${window.icon('edit')}</button>
                    <button class="icon-btn sm danger" type="button" title="Delete" data-action="delete-dest" data-id="${u.esc(d.id)}">${window.icon('trash')}</button>
                  </div>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      `}
    `;
  },

  /* -------------------- 4. BUDGET CALCULATOR -------------------- */
  budget(trip, m, ui) {
    const u = window.utils;
    const calc = window.store.computeCalculator(trip);
    const cState = trip.calculator || window.BUDGET_PRESETS.balanced;

    const sliderConfigs = [
      { key: 'flights', label: 'Flights', max: 3500, step: 25, unit: 'per person' },
      { key: 'stays', label: 'Accommodation', max: 800, step: 10, unit: `per night × ${calc.nights} nights` },
      { key: 'dining', label: 'Dining & Cafés', max: 300, step: 5, unit: 'per person / day' },
      { key: 'activities', label: 'Activities & Tours', max: 250, step: 5, unit: 'per person / day' },
      { key: 'transit', label: 'Local Transit & Rail', max: 150, step: 2, unit: 'per person / day' },
      { key: 'shopping', label: 'Shopping & Misc', max: 1200, step: 20, unit: 'per person total' },
    ];

    const comparisonRows = window.BUDGET_CATEGORIES.map((c) => ({
      label: c.label,
      budget: trip.budgetPlan[c.key] || 0,
      planned: m.plannedByCat[c.key] || 0,
      actual: m.spentByCat[c.key] || 0,
    }));

    const donutRows = window.BUDGET_CATEGORIES.map((c) => ({
      label: c.label,
      color: c.color,
      value: calc.byCat[c.key] || 0,
    }));

    const convAmt = Number(ui.convAmount ?? 10000);
    const convFrom = ui.convFrom || (trip.currency === 'JPY' ? 'USD' : 'JPY');
    const convTo = ui.convTo || trip.currency;
    const convOut = u.convertCurrency(convAmt, convFrom, convTo);

    return `
      <section class="budget-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Smart Travel Budget Calculator</h2>
              <p class="card-subtitle">Pick a travel style preset or dial in your own rates (${u.esc(trip.currency)})</p>
            </div>
          </div>

          <div class="preset-row">
            ${Object.entries(window.BUDGET_PRESETS).map(([key, p]) => `
              <button class="preset-btn ${cState.preset === key ? 'active' : ''}" type="button" data-action="apply-budget-preset" data-preset="${key}">
                <div class="preset-name">${u.esc(p.label)}</div>
                <div class="preset-desc">${u.esc(p.desc)}</div>
              </button>
            `).join('')}
          </div>

          <div class="calc-params">
            <div class="field">
              <label for="calc-travelers">Travelers</label>
              <input id="calc-travelers" type="number" min="1" max="20" value="${calc.travelers}" data-calc-param="travelers" />
            </div>
            <div class="field">
              <label for="calc-currency">Trip Currency</label>
              <select id="calc-currency" data-calc-param="currency">
                ${Object.values(window.CURRENCIES).map((cur) => `<option value="${cur.code}" ${cur.code === trip.currency ? 'selected' : ''}>${cur.code} (${cur.symbol})</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Trip Length</label>
              <input type="text" value="${calc.days} days / ${calc.nights} nights" disabled style="background:var(--bg-surface-soft);color:var(--ink-secondary)" />
            </div>
          </div>

          <div class="calc-slider-list">
            ${sliderConfigs.map((cfg) => {
              const val = Number(cState[cfg.key]) || 0;
              const cm = u.catMeta(cfg.key);
              return `
                <div class="calc-row">
                  <div class="calc-row-head">
                    <span class="calc-row-label">
                      <span class="badge cat-${cfg.key}" style="padding:4px">${window.icon(cm.icon)}</span>
                      <span>${cfg.label}</span>
                    </span>
                    <div class="calc-row-input-wrap">
                      <span>${u.currencyInfo(trip.currency).symbol}</span>
                      <input class="calc-num-input" type="number" min="0" step="${cfg.step}" value="${val}" data-calc-field="${cfg.key}" />
                    </div>
                  </div>
                  <input class="calc-range" type="range" min="0" max="${cfg.max}" step="${cfg.step}" value="${Math.min(val, cfg.max)}" data-calc-field="${cfg.key}" />
                  <div class="calc-row-total">
                    <span>${cfg.unit}</span>
                    <strong>Subtotal: <span data-calc-sub="${cfg.key}">${u.fmtMoney(calc.byCat[cfg.key], trip.currency)}</span></strong>
                  </div>
                </div>
              `;
            }).join('')}

            <div class="calc-row" style="padding-top:10px;border-top:1px solid var(--border-subtle)">
              <div class="calc-row-head">
                <span class="calc-row-label">Contingency Buffer</span>
                <strong class="tabular" id="calc-buffer-label">${calc.bufferPct}% (${u.fmtMoney(calc.bufferAmt, trip.currency)})</strong>
              </div>
              <input class="calc-range" type="range" min="0" max="25" step="1" value="${calc.bufferPct}" data-calc-field="bufferPct" />
            </div>
          </div>
        </div>

        <div>
          <div class="calc-summary-box">
            <div class="csb-eyebrow">Estimated Trip Total</div>
            <div class="csb-total" id="calc-grand-total">${u.fmtMoney(calc.grandTotal, trip.currency)}</div>
            <div class="csb-grid">
              <div>
                <div class="csb-metric-label">Per Traveler</div>
                <div class="csb-metric-val" id="calc-per-person">${u.fmtMoney(calc.perPerson, trip.currency)}</div>
              </div>
              <div>
                <div class="csb-metric-label">Daily Average</div>
                <div class="csb-metric-val" id="calc-per-day">${u.fmtMoney(calc.perDay, trip.currency)}</div>
              </div>
              <div>
                <div class="csb-metric-label">Current Active Budget</div>
                <div class="csb-metric-val">${u.fmtMoney(m.totalBudget, trip.currency)}</div>
              </div>
              <div>
                <div class="csb-metric-label">Logged So Far</div>
                <div class="csb-metric-val">${u.fmtMoney(m.totalSpent, trip.currency)}</div>
              </div>
            </div>
            <button class="btn btn-hero-light" style="width:100%" type="button" data-action="apply-calc-to-budget">
              ${window.icon('check')} Apply Calculated Plan as Trip Budget
            </button>
          </div>

          <div class="card" style="margin-bottom:16px">
            <h3 class="card-title" style="margin-bottom:12px">Calculated Mix</h3>
            ${window.charts.renderDonut(donutRows, trip.currency, 'Subtotal', calc.subtotal)}
          </div>

          <div class="converter-card">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
              <h3 class="card-title" style="font-size:16px">Quick Currency Converter</h3>
              <span class="badge badge-neutral">Offline rates</span>
            </div>
            <div style="display:grid;grid-template-columns:1.2fr 0.9fr 0.9fr;gap:8px">
              <div class="field">
                <label>Amount</label>
                <input type="number" id="conv-amount" value="${convAmt}" data-action="update-converter" />
              </div>
              <div class="field">
                <label>From</label>
                <select id="conv-from" data-action="update-converter">
                  ${Object.values(window.CURRENCIES).map((c) => `<option value="${c.code}" ${c.code === convFrom ? 'selected' : ''}>${c.code}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label>To</label>
                <select id="conv-to" data-action="update-converter">
                  ${Object.values(window.CURRENCIES).map((c) => `<option value="${c.code}" ${c.code === convTo ? 'selected' : ''}>${c.code}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="converter-result">
              <span style="font-size:12px;color:var(--ink-muted)">Converted estimate</span>
              <span class="converter-big" id="conv-result">${u.fmtMoney(convOut, convTo)}</span>
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">Budget vs. Planned Itinerary vs. Actual Spent</h3>
            <p class="card-subtitle">Spot under- or over-budget categories at a glance</p>
          </div>
        </div>
        ${window.charts.renderComparisonBars(comparisonRows, trip.currency)}
      </section>
    `;
  },

  /* -------------------- 5. EXPENSE TRACKER -------------------- */
  expenses(trip, m, ui) {
    const u = window.utils;
    const catFilter = ui.expCategory || 'All';
    const q = (ui.expQuery || '').trim().toLowerCase();
    const sortBy = ui.expSort || 'newest';

    const list = (trip.expenses || [])
      .filter((e) => {
        if (catFilter !== 'All' && e.category !== catFilter) return false;
        if (q && !`${e.title} ${e.paidBy} ${e.paymentMethod} ${e.notes}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'oldest') return (a.date || '').localeCompare(b.date || '');
        if (sortBy === 'highest') return (Number(b.amount) || 0) - (Number(a.amount) || 0);
        if (sortBy === 'lowest') return (Number(a.amount) || 0) - (Number(b.amount) || 0);
        return (b.date || '').localeCompare(a.date || '');
      });

    const overBudget = m.remaining < 0;

    return `
      <section class="kpi-grid">
        <article class="kpi-card">
          <span class="kpi-label">Total Spent</span>
          <div class="kpi-value">${u.fmtMoney(m.totalSpent, trip.currency)}</div>
          <span class="kpi-foot">${(trip.expenses || []).length} transactions logged</span>
        </article>
        <article class="kpi-card">
          <span class="kpi-label">${overBudget ? 'Over Budget By' : 'Remaining Budget'}</span>
          <div class="kpi-value" style="color:${overBudget ? 'var(--status-danger)' : 'var(--status-ok)'}">${u.fmtMoney(Math.abs(m.remaining), trip.currency)}</div>
          <span class="kpi-foot">Out of ${u.fmtMoney(m.totalBudget, trip.currency)}</span>
        </article>
        <article class="kpi-card">
          <span class="kpi-label">Daily Burn Avg</span>
          <div class="kpi-value">${u.fmtMoney(m.totalSpent / m.duration, trip.currency)}</div>
          <span class="kpi-foot">Across ${m.duration} trip days</span>
        </article>
        <article class="kpi-card">
          <span class="kpi-label">Cost Per Traveler</span>
          <div class="kpi-value">${u.fmtMoney(m.totalSpent / Math.max(trip.travelers, 1), trip.currency)}</div>
          <span class="kpi-foot">${trip.travelers} traveler${trip.travelers > 1 ? 's' : ''}</span>
        </article>
      </section>

      <section class="expense-cat-grid">
        ${window.BUDGET_CATEGORIES.map((c) => {
          const spent = m.spentByCat[c.key] || 0;
          const cap = trip.budgetPlan[c.key] || 0;
          const pct = cap > 0 ? (spent / cap) * 100 : (spent > 0 ? 100 : 0);
          const cls = pct > 100 ? 'danger' : pct > 80 ? 'warn' : '';
          return `
            <div class="exp-cat-card">
              <div class="exp-cat-head">
                <span class="badge cat-${c.key}">${window.icon(c.icon)} ${u.esc(c.label)}</span>
                <span class="tabular" style="font-size:11.5px;font-weight:700;color:var(--ink-secondary)">${Math.round(pct)}%</span>
              </div>
              <div class="progress-track"><div class="progress-fill ${cls}" style="width:${Math.min(pct, 100)}%;background:${cls ? '' : c.color}"></div></div>
              <div class="exp-cat-nums">
                <span>${u.fmtMoney(spent, trip.currency)} spent</span>
                <span>of ${u.fmtMoney(cap, trip.currency)}</span>
              </div>
            </div>
          `;
        }).join('')}
      </section>

      <div class="toolbar">
        <div class="filter-pills">
          <button class="pill ${catFilter === 'All' ? 'active' : ''}" type="button" data-action="filter-exp-cat" data-val="All">All</button>
          ${window.BUDGET_CATEGORIES.map((c) => `
            <button class="pill ${catFilter === c.key ? 'active' : ''}" type="button" data-action="filter-exp-cat" data-val="${c.key}">${u.esc(c.label)}</button>
          `).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <select class="search-input" style="padding-left:14px;width:auto;min-width:130px" data-action="sort-exp" aria-label="Sort expenses">
            <option value="newest" ${sortBy === 'newest' ? 'selected' : ''}>Newest first</option>
            <option value="oldest" ${sortBy === 'oldest' ? 'selected' : ''}>Oldest first</option>
            <option value="highest" ${sortBy === 'highest' ? 'selected' : ''}>Highest amount</option>
            <option value="lowest" ${sortBy === 'lowest' ? 'selected' : ''}>Lowest amount</option>
          </select>
          <div class="search-input-wrap">
            ${window.icon('search')}
            <input class="search-input" type="search" placeholder="Search expenses…" value="${u.esc(ui.expQuery || '')}" data-action="search-exp" />
          </div>
          <button class="btn btn-secondary btn-sm" type="button" data-action="export-expenses-csv">${window.icon('download')} CSV</button>
        </div>
      </div>

      ${list.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">${window.icon('wallet')}</div>
          <h3>No expenses found</h3>
          <p>Log flights, hotels, meals, or transit expenses to track every dollar in real time.</p>
          <button class="btn btn-primary" type="button" data-action="open-add-expense">${window.icon('plus')} Log Expense</button>
        </div>
      ` : `
        <div class="table-card">
          <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Paid By</th>
                  <th>Method</th>
                  <th class="num">Amount</th>
                  <th class="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${list.map((e) => {
                  const cm = u.catMeta(e.category);
                  const isForeign = e.originalCurrency && e.originalCurrency !== trip.currency;
                  return `
                    <tr>
                      <td class="tabular" style="white-space:nowrap;color:var(--ink-muted)">${u.esc(u.fmtDate(e.date))}</td>
                      <td>
                        <div class="exp-desc-main">${u.esc(e.title)}</div>
                        ${e.notes ? `<div class="exp-desc-sub">${u.esc(e.notes)}</div>` : ''}
                      </td>
                      <td><span class="badge cat-${u.esc(e.category)}">${window.icon(cm.icon)} ${u.esc(cm.label)}</span></td>
                      <td>
                        <span style="font-weight:500">${u.esc(e.paidBy || '—')}</span>
                        ${e.split ? '<span class="badge badge-neutral" style="margin-left:4px;font-size:10px">Split</span>' : ''}
                      </td>
                      <td style="color:var(--ink-secondary)">${u.esc(e.paymentMethod || '—')}</td>
                      <td class="num">
                        <div style="font-weight:700">${u.fmtMoney(e.amount, trip.currency)}</div>
                        ${isForeign ? `<div class="exp-desc-sub">${u.fmtMoney(e.originalAmount, e.originalCurrency)} ${u.esc(e.originalCurrency)}</div>` : ''}
                      </td>
                      <td class="num" style="white-space:nowrap">
                        <button class="icon-btn sm" type="button" title="Edit" data-action="edit-expense" data-id="${u.esc(e.id)}">${window.icon('edit')}</button>
                        <button class="icon-btn sm danger" type="button" title="Delete" data-action="delete-expense" data-id="${u.esc(e.id)}">${window.icon('trash')}</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}

      ${m.balances.length > 1 ? `
        <section class="card split-card">
          <div>
            <h3 class="card-title" style="font-size:16px">Split Balance Summary</h3>
            <p class="card-subtitle">Who paid vs. fair share on shared expenses</p>
          </div>
          <div class="split-balances">
            ${m.balances.map((b) => {
              const color = b.net > 0.5 ? 'var(--status-ok)' : b.net < -0.5 ? 'var(--terracotta)' : 'var(--ink-secondary)';
              const statusText = b.net > 0.5
                ? `is owed ${u.fmtMoney(b.net, trip.currency)}`
                : b.net < -0.5
                  ? `owes ${u.fmtMoney(Math.abs(b.net), trip.currency)}`
                  : 'settled up';
              return `
                <div class="split-chip">
                  <strong>${u.esc(b.name)}</strong> paid ${u.fmtMoney(b.paid, trip.currency)} · <span style="font-weight:700;color:${color}">${statusText}</span>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}
    `;
  },

  /* -------------------- 6. BOOKINGS ORGANIZER -------------------- */
  bookings(trip, m, ui) {
    const u = window.utils;
    const typeFilter = ui.bookingType || 'All';
    const statusFilter = ui.bookingStatus || 'All';
    const q = (ui.bookingQuery || '').trim().toLowerCase();

    const filtered = (trip.bookings || [])
      .filter((b) => {
        if (typeFilter !== 'All' && b.type !== typeFilter) return false;
        if (statusFilter !== 'All' && b.status !== statusFilter) return false;
        if (q && !`${b.title} ${b.provider} ${b.confirmationCode} ${b.location} ${b.notes}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));

    const statusBadge = {
      Confirmed: 'badge-ok',
      Pending: 'badge-warn',
      Waitlisted: 'badge-info',
      Cancelled: 'badge-danger',
    };

    const payBadge = {
      Paid: 'badge-ok',
      'Deposit Paid': 'badge-warn',
      'Pay on Arrival': 'badge-neutral',
    };

    return `
      <div class="toolbar">
        <div class="filter-pills">
          <button class="pill ${typeFilter === 'All' ? 'active' : ''}" type="button" data-action="filter-booking-type" data-val="All">All (${(trip.bookings || []).length})</button>
          ${window.BOOKING_TYPES.map((bt) => {
            const count = (trip.bookings || []).filter((b) => b.type === bt.key).length;
            return `<button class="pill ${typeFilter === bt.key ? 'active' : ''}" type="button" data-action="filter-booking-type" data-val="${bt.key}">${u.esc(bt.label)} (${count})</button>`;
          }).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <select class="search-input" style="padding-left:14px;width:auto;min-width:136px" data-action="filter-booking-status" aria-label="Filter status">
            ${['All', 'Confirmed', 'Pending', 'Waitlisted', 'Cancelled'].map((s) => `<option value="${s}" ${statusFilter === s ? 'selected' : ''}>Status: ${s}</option>`).join('')}
          </select>
          <div class="search-input-wrap">
            ${window.icon('search')}
            <input class="search-input" type="search" placeholder="Code, hotel, airline…" value="${u.esc(ui.bookingQuery || '')}" data-action="search-booking" />
          </div>
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div class="empty-state">
          <div class="empty-state-icon">${window.icon('ticket')}</div>
          <h3>No bookings match your filters</h3>
          <p>Store flight PNRs, hotel confirmations, rail tickets, tours, and dining reservations in one place.</p>
          <button class="btn btn-primary" type="button" data-action="open-add-booking">${window.icon('plus')} Add Booking</button>
        </div>
      ` : `
        <div class="booking-grid">
          ${filtered.map((b) => {
            const bt = window.BOOKING_TYPES.find((x) => x.key === b.type) || window.BOOKING_TYPES[0];
            return `
              <article class="booking-card">
                <div class="booking-stripe ${u.esc(b.type)}"></div>
                <div class="booking-body">
                  <div class="booking-top">
                    <div style="min-width:0">
                      <div class="booking-type-line">${window.icon(bt.icon)} <span>${u.esc(bt.label)}</span></div>
                      <h3 class="booking-title">${u.esc(b.title)}</h3>
                      <div class="booking-provider">${u.esc(b.provider || '')}</div>
                    </div>
                    <span class="badge ${statusBadge[b.status] || 'badge-neutral'}">${u.esc(b.status)}</span>
                  </div>

                  <div class="booking-details-grid">
                    <div>
                      <div class="bd-label">${b.type === 'stays' ? 'Check-in' : 'Starts'}</div>
                      <div class="bd-val">${u.esc(u.fmtDate(b.startDate))}${b.startTime ? ` · ${u.esc(b.startTime)}` : ''}</div>
                    </div>
                    <div>
                      <div class="bd-label">${b.type === 'stays' ? 'Check-out' : 'Ends'}</div>
                      <div class="bd-val">${b.endDate ? u.esc(u.fmtDate(b.endDate)) : '—'}${b.endTime ? ` · ${u.esc(b.endTime)}` : ''}</div>
                    </div>
                    <div style="grid-column:span 2">
                      <div class="bd-label">Location / Route</div>
                      <div class="bd-val" style="font-weight:500">${u.esc(b.location || '—')}</div>
                    </div>
                  </div>

                  ${b.confirmationCode ? `
                    <div class="conf-code-row">
                      <div>
                        <span class="conf-label">CONFIRMATION: </span>
                        <span class="conf-code">${u.esc(b.confirmationCode)}</span>
                      </div>
                      <button class="btn btn-secondary btn-sm" type="button" data-action="copy-code" data-code="${u.esc(b.confirmationCode)}">
                        ${window.icon('copy')} Copy
                      </button>
                    </div>
                  ` : ''}

                  ${b.notes ? `<p class="booking-notes">${u.esc(b.notes)}</p>` : ''}
                </div>

                <div class="booking-footer">
                  <div style="display:flex;align-items:center;gap:8px">
                    <span class="booking-price">${u.fmtMoney(b.cost || 0, trip.currency)}</span>
                    <span class="badge ${payBadge[b.paymentStatus] || 'badge-neutral'}">${u.esc(b.paymentStatus || 'Paid')}</span>
                  </div>
                  <div class="booking-footer-actions">
                    ${b.loggedExpenseId
                      ? `<span class="badge badge-teal">${window.icon('check')} Logged</span>`
                      : `<button class="btn btn-secondary btn-sm" type="button" data-action="booking-to-expense" data-id="${u.esc(b.id)}">${window.icon('wallet')} Log Expense</button>`}
                    <button class="icon-btn sm" type="button" title="Edit booking" data-action="edit-booking" data-id="${u.esc(b.id)}">${window.icon('edit')}</button>
                    <button class="icon-btn sm danger" type="button" title="Delete booking" data-action="delete-booking" data-id="${u.esc(b.id)}">${window.icon('trash')}</button>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `}
    `;
  },
};
