/* ============================================================
   Adriana Travel Planner — Modals & Quick Pickers
   ============================================================ */

window.modals = {
  open({ title, body, footer = '', wide = false, onOpen = null }) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop" data-action="close-modal"></div>
      <div class="modal-dialog ${wide ? 'wide' : ''}" role="document">
        <div class="modal-header">
          <h2 class="modal-title">${window.utils.esc(title)}</h2>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Close modal">${window.icon('x')}</button>
        </div>
        <div class="modal-body">${body}</div>
        ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
      </div>
    `;
    root.classList.remove('hidden');
    if (typeof onOpen === 'function') onOpen(root);
    const firstInput = root.querySelector('input:not([type="hidden"]), select, textarea');
    if (firstInput) setTimeout(() => firstInput.focus(), 40);
  },

  close() {
    const root = document.getElementById('modal-root');
    root.classList.add('hidden');
    root.innerHTML = '';
  },

  /* ---------- TRIP CREATE / EDIT ---------- */
  openTrip(trip = null) {
    const u = window.utils;
    const isEdit = Boolean(trip);
    const t = trip || {
      title: '',
      region: '',
      startDate: '2027-05-01',
      endDate: '2027-05-07',
      travelers: 2,
      travelerNames: ['Adriana', 'Guest'],
      currency: 'USD',
      cover: 'assets/cover-kyoto.svg',
      notes: '',
    };

    const body = `
      <form id="modal-form" class="form-grid">
        <div class="field span-2">
          <label for="f-title">Trip Name *</label>
          <input id="f-title" name="title" required placeholder="e.g., Lisbon & Porto Spring Getaway" value="${u.esc(t.title)}" />
        </div>
        <div class="field">
          <label for="f-region">Country / Region</label>
          <input id="f-region" name="region" placeholder="e.g., Portugal" value="${u.esc(t.region)}" />
        </div>
        <div class="field">
          <label for="f-currency">Currency</label>
          <select id="f-currency" name="currency">
            ${Object.values(window.CURRENCIES).map((c) => `<option value="${c.code}" ${c.code === t.currency ? 'selected' : ''}>${c.code} — ${c.name} (${c.symbol})</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-start">Start Date *</label>
          <input id="f-start" name="startDate" type="date" required value="${u.esc(t.startDate)}" />
        </div>
        <div class="field">
          <label for="f-end">End Date *</label>
          <input id="f-end" name="endDate" type="date" required value="${u.esc(t.endDate)}" />
        </div>
        <div class="field">
          <label for="f-travelers">Number of Travelers</label>
          <input id="f-travelers" name="travelers" type="number" min="1" max="20" value="${t.travelers || 1}" />
        </div>
        <div class="field">
          <label for="f-names">Traveler Names (comma-separated)</label>
          <input id="f-names" name="travelerNames" placeholder="Adriana, Maya" value="${u.esc((t.travelerNames || ['Adriana']).join(', '))}" />
        </div>
        <div class="field span-2">
          <label>Cover Artwork</label>
          <input type="hidden" name="cover" id="f-cover" value="${u.esc(t.cover || window.COVER_GALLERY[0].src)}" />
          <div class="cover-picker">
            ${window.COVER_GALLERY.map((c) => `
              <button type="button" class="cover-option ${t.cover === c.src ? 'selected' : ''}" data-pick-cover="${u.esc(c.src)}" title="${u.esc(c.label)}">
                <img src="${u.esc(c.src)}" alt="${u.esc(c.label)}" />
              </button>
            `).join('')}
          </div>
        </div>
        <div class="field span-2">
          <label for="f-notes">Trip Notes</label>
          <textarea id="f-notes" name="notes" placeholder="Visa reminders, seasonal highlights, packing goals…">${u.esc(t.notes || '')}</textarea>
        </div>
      </form>
    `;

    const footer = `
      ${isEdit && window.store.state.trips.length > 1
        ? `<button class="btn btn-danger btn-sm" type="button" id="m-delete-trip">${window.icon('trash')} Delete Trip</button>`
        : '<span></span>'}
      <div class="modal-footer-right">
        <button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button>
        <button class="btn btn-primary" type="submit" form="modal-form">${isEdit ? 'Save Trip' : 'Create Trip'}</button>
      </div>
    `;

    this.open({
      title: isEdit ? 'Trip Settings' : 'Create New Trip',
      body,
      footer,
      wide: true,
      onOpen: (root) => {
        root.querySelectorAll('[data-pick-cover]').forEach((btn) => {
          btn.addEventListener('click', () => {
            root.querySelectorAll('[data-pick-cover]').forEach((b) => b.classList.remove('selected'));
            btn.classList.add('selected');
            root.querySelector('#f-cover').value = btn.dataset.pickCover;
          });
        });

        const delBtn = root.querySelector('#m-delete-trip');
        if (delBtn) {
          delBtn.addEventListener('click', () => {
            if (confirm(`Delete "${t.title}" and all its itinerary items, bookings, and expenses?`)) {
              window.store.state.trips = window.store.state.trips.filter((x) => x.id !== t.id);
              window.store.state.activeTripId = window.store.state.trips[0].id;
              window.store.save();
              this.close();
              window.app.toast('Trip deleted', 'warn');
              window.app.render();
            }
          });
        }

        root.querySelector('#modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const names = String(fd.get('travelerNames') || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          const startDate = String(fd.get('startDate'));
          const endDate = String(fd.get('endDate'));
          if (endDate < startDate) {
            window.app.toast('End date cannot be before start date', 'danger');
            return;
          }

          if (isEdit) {
            Object.assign(t, {
              title: String(fd.get('title')).trim(),
              region: String(fd.get('region')).trim(),
              startDate,
              endDate,
              travelers: Math.max(Number(fd.get('travelers')) || 1, 1),
              travelerNames: names.length ? names : ['Adriana'],
              currency: String(fd.get('currency')),
              cover: String(fd.get('cover')),
              notes: String(fd.get('notes')).trim(),
            });
            window.store.save();
            window.app.toast('Trip updated');
          } else {
            const preset = window.BUDGET_PRESETS.balanced;
            const daysCount = Math.min(
              Math.max(Math.round((new Date(`${endDate}T00:00:00`) - new Date(`${startDate}T00:00:00`)) / 86400000) + 1, 1),
              14
            );
            const days = Array.from({ length: daysCount }, (_, i) => ({
              id: u.uid('day'),
              number: i + 1,
              date: u.addDays(startDate, i),
              theme: i === 0 ? 'Arrival & First Impressions' : i === daysCount - 1 ? 'Farewell & Departure' : `Day ${i + 1} Exploration`,
            }));
            const calcStub = {
              startDate,
              endDate,
              travelers: Math.max(Number(fd.get('travelers')) || 1, 1),
              days,
              calculator: { preset: 'balanced', flights: preset.flights, stays: preset.stays, dining: preset.dining, activities: preset.activities, transit: preset.transit, shopping: preset.shopping, bufferPct: preset.bufferPct },
            };
            const computed = window.store.computeCalculator(calcStub);
            const newTrip = {
              id: u.uid('trip'),
              title: String(fd.get('title')).trim(),
              region: String(fd.get('region')).trim() || 'Adventure',
              startDate,
              endDate,
              travelers: calcStub.travelers,
              travelerNames: names.length ? names : ['Adriana'],
              currency: String(fd.get('currency')),
              cover: String(fd.get('cover')),
              notes: String(fd.get('notes')).trim(),
              budgetPlan: {
                flights: Math.round(computed.byCat.flights),
                stays: Math.round(computed.byCat.stays),
                dining: Math.round(computed.byCat.dining),
                activities: Math.round(computed.byCat.activities),
                transit: Math.round(computed.byCat.transit),
                shopping: Math.round(computed.byCat.shopping + computed.bufferAmt),
              },
              calculator: calcStub.calculator,
              days,
              itineraryItems: [],
              destinations: [],
              bookings: [],
              expenses: [],
            };
            window.store.state.trips.push(newTrip);
            window.store.state.activeTripId = newTrip.id;
            window.store.save();
            window.app.ui.selectedDayId = days[0]?.id || null;
            window.app.toast(`Created "${newTrip.title}"`);
          }
          this.close();
          window.app.render();
        });
      },
    });
  },

  /* ---------- DAY EDIT ---------- */
  openDay(trip, day) {
    const u = window.utils;
    const body = `
      <form id="modal-form" class="form-grid">
        <div class="field span-2">
          <label for="f-theme">Day ${day.number} Theme *</label>
          <input id="f-theme" name="theme" required value="${u.esc(day.theme || '')}" placeholder="e.g., Old Town Markets & Sunset Ferry" />
        </div>
        <div class="field span-2">
          <label for="f-date">Date</label>
          <input id="f-date" name="date" type="date" value="${u.esc(day.date || '')}" />
        </div>
      </form>
    `;
    const footer = `
      ${trip.days.length > 1
        ? `<button class="btn btn-danger btn-sm" type="button" id="m-delete-day">${window.icon('trash')} Remove Day</button>`
        : '<span></span>'}
      <div class="modal-footer-right">
        <button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button>
        <button class="btn btn-primary" type="submit" form="modal-form">Save Day</button>
      </div>
    `;
    this.open({
      title: `Edit Day ${day.number}`,
      body,
      footer,
      onOpen: (root) => {
        const del = root.querySelector('#m-delete-day');
        if (del) {
          del.addEventListener('click', () => {
            if (confirm(`Remove Day ${day.number} and its activities?`)) {
              trip.days = trip.days.filter((d) => d.id !== day.id);
              trip.days.forEach((d, idx) => { d.number = idx + 1; });
              trip.itineraryItems = trip.itineraryItems.filter((it) => it.dayId !== day.id);
              window.app.ui.selectedDayId = trip.days[0]?.id || null;
              window.store.save();
              this.close();
              window.app.toast('Day removed', 'warn');
              window.app.render();
            }
          });
        }
        root.querySelector('#modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          day.theme = String(fd.get('theme')).trim();
          day.date = String(fd.get('date'));
          window.store.save();
          this.close();
          window.app.toast('Day updated');
          window.app.render();
        });
      },
    });
  },

  /* ---------- ACTIVITY CREATE / EDIT ---------- */
  openActivity(trip, item = null, defaultDayId = null) {
    const u = window.utils;
    const isEdit = Boolean(item);
    const it = item || {
      dayId: defaultDayId || window.app.ui.selectedDayId || trip.days[0]?.id,
      time: '10:00',
      duration: '1.5 hrs',
      title: '',
      category: 'activities',
      location: '',
      cost: 0,
      bookingId: '',
      notes: '',
    };

    const body = `
      <form id="modal-form" class="form-grid">
        <div class="field span-2">
          <label for="f-title">Activity Title *</label>
          <input id="f-title" name="title" required placeholder="e.g., Sunset walk at Fushimi Inari" value="${u.esc(it.title)}" />
        </div>
        <div class="field">
          <label for="f-day">Day</label>
          <select id="f-day" name="dayId">
            ${(trip.days || []).map((d) => `<option value="${u.esc(d.id)}" ${d.id === it.dayId ? 'selected' : ''}>Day ${d.number} · ${u.esc(u.fmtDate(d.date))}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-cat">Category</label>
          <select id="f-cat" name="category">
            ${window.BUDGET_CATEGORIES.map((c) => `<option value="${c.key}" ${c.key === it.category ? 'selected' : ''}>${u.esc(c.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-time">Start Time *</label>
          <input id="f-time" name="time" type="time" required value="${u.esc(it.time || '10:00')}" />
        </div>
        <div class="field">
          <label for="f-dur">Duration</label>
          <input id="f-dur" name="duration" placeholder="e.g., 2 hrs" value="${u.esc(it.duration || '')}" />
        </div>
        <div class="field">
          <label for="f-loc">Location / Neighborhood</label>
          <input id="f-loc" name="location" placeholder="e.g., Gion District" value="${u.esc(it.location || '')}" />
        </div>
        <div class="field">
          <label for="f-cost">Estimated Cost (${u.esc(trip.currency)})</label>
          <input id="f-cost" name="cost" type="number" min="0" step="0.01" value="${it.cost || 0}" />
        </div>
        <div class="field span-2">
          <label for="f-bk">Link to Booking (optional)</label>
          <select id="f-bk" name="bookingId">
            <option value="">None</option>
            ${(trip.bookings || []).map((b) => `<option value="${u.esc(b.id)}" ${b.id === it.bookingId ? 'selected' : ''}>${u.esc(b.title)} (${u.esc(b.confirmationCode || b.status)})</option>`).join('')}
          </select>
        </div>
        <div class="field span-2">
          <label for="f-notes">Notes & Tips</label>
          <textarea id="f-notes" name="notes" placeholder="Dress code, ticket tips, meeting point…">${u.esc(it.notes || '')}</textarea>
        </div>
      </form>
    `;

    const footer = `
      <span></span>
      <div class="modal-footer-right">
        <button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button>
        <button class="btn btn-primary" type="submit" form="modal-form">${isEdit ? 'Save Activity' : 'Add to Itinerary'}</button>
      </div>
    `;

    this.open({
      title: isEdit ? 'Edit Activity' : 'Add Itinerary Activity',
      body,
      footer,
      onOpen: (root) => {
        root.querySelector('#modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            dayId: String(fd.get('dayId')),
            time: String(fd.get('time')),
            duration: String(fd.get('duration')).trim(),
            title: String(fd.get('title')).trim(),
            category: String(fd.get('category')),
            location: String(fd.get('location')).trim(),
            cost: Number(fd.get('cost')) || 0,
            bookingId: String(fd.get('bookingId')) || null,
            notes: String(fd.get('notes')).trim(),
          };
          if (isEdit) {
            Object.assign(it, payload);
            window.app.toast('Activity updated');
          } else {
            trip.itineraryItems.push({ id: u.uid('it'), completed: false, ...payload });
            window.app.toast('Activity added to itinerary');
          }
          window.app.ui.selectedDayId = payload.dayId;
          window.store.save();
          this.close();
          window.app.render();
        });
      },
    });
  },

  /* ---------- DESTINATION CREATE / EDIT ---------- */
  openDestination(trip, dest = null) {
    const u = window.utils;
    const isEdit = Boolean(dest);
    const d = dest || {
      name: '',
      location: '',
      country: trip.region || '',
      category: 'Sightseeing',
      priority: 'Must-Do',
      status: 'Bucket List',
      favorite: false,
      estimatedCost: 0,
      bestTime: '',
      image: window.COVER_GALLERY[0].src,
      website: '',
      notes: '',
    };

    const body = `
      <form id="modal-form" class="form-grid">
        <div class="field span-2">
          <label for="f-name">Place Name *</label>
          <input id="f-name" name="name" required placeholder="e.g., Philosopher's Path" value="${u.esc(d.name)}" />
        </div>
        <div class="field">
          <label for="f-loc">Neighborhood / City</label>
          <input id="f-loc" name="location" placeholder="e.g., Sakyo Ward, Kyoto" value="${u.esc(d.location)}" />
        </div>
        <div class="field">
          <label for="f-country">Country</label>
          <input id="f-country" name="country" value="${u.esc(d.country)}" />
        </div>
        <div class="field">
          <label for="f-cat">Category</label>
          <select id="f-cat" name="category">
            ${window.DEST_CATEGORIES.map((c) => `<option value="${c}" ${c === d.category ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-prio">Priority</label>
          <select id="f-prio" name="priority">
            ${['Must-Do', 'Bucket List', 'Backup'].map((p) => `<option value="${p}" ${p === d.priority ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-cost">Est. Cost (${u.esc(trip.currency)})</label>
          <input id="f-cost" name="estimatedCost" type="number" min="0" step="0.01" value="${d.estimatedCost || 0}" />
        </div>
        <div class="field">
          <label for="f-best">Best Time to Visit</label>
          <input id="f-best" name="bestTime" placeholder="e.g., Early morning" value="${u.esc(d.bestTime || '')}" />
        </div>
        <div class="field span-2">
          <label for="f-web">Website / Map URL (optional)</label>
          <input id="f-web" name="website" type="url" placeholder="https://…" value="${u.esc(d.website || '')}" />
        </div>
        <div class="field span-2">
          <label>Card Image (pick artwork or paste URL below)</label>
          <input type="text" id="f-img" name="image" value="${u.esc(d.image || window.COVER_GALLERY[0].src)}" style="margin-bottom:8px" />
          <div class="cover-picker">
            ${window.COVER_GALLERY.map((c) => `
              <button type="button" class="cover-option ${d.image === c.src ? 'selected' : ''}" data-pick-cover="${u.esc(c.src)}" title="${u.esc(c.label)}">
                <img src="${u.esc(c.src)}" alt="${u.esc(c.label)}" />
              </button>
            `).join('')}
          </div>
        </div>
        <div class="field span-2">
          <label for="f-notes">Notes</label>
          <textarea id="f-notes" name="notes" placeholder="Why you want to visit, signature dish, photo angle…">${u.esc(d.notes || '')}</textarea>
        </div>
      </form>
    `;

    const footer = `
      <span></span>
      <div class="modal-footer-right">
        <button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button>
        <button class="btn btn-primary" type="submit" form="modal-form">${isEdit ? 'Save Place' : 'Save Destination'}</button>
      </div>
    `;

    this.open({
      title: isEdit ? 'Edit Destination' : 'Save New Destination',
      body,
      footer,
      wide: true,
      onOpen: (root) => {
        root.querySelectorAll('[data-pick-cover]').forEach((btn) => {
          btn.addEventListener('click', () => {
            root.querySelectorAll('[data-pick-cover]').forEach((b) => b.classList.remove('selected'));
            btn.classList.add('selected');
            root.querySelector('#f-img').value = btn.dataset.pickCover;
          });
        });
        root.querySelector('#modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            name: String(fd.get('name')).trim(),
            location: String(fd.get('location')).trim(),
            country: String(fd.get('country')).trim(),
            category: String(fd.get('category')),
            priority: String(fd.get('priority')),
            estimatedCost: Number(fd.get('estimatedCost')) || 0,
            bestTime: String(fd.get('bestTime')).trim(),
            website: String(fd.get('website')).trim(),
            image: String(fd.get('image')).trim() || window.COVER_GALLERY[0].src,
            notes: String(fd.get('notes')).trim(),
          };
          if (isEdit) {
            Object.assign(d, payload);
            window.app.toast('Destination updated');
          } else {
            trip.destinations.push({ id: u.uid('dest'), status: 'Bucket List', favorite: false, ...payload });
            window.app.toast('Destination saved');
          }
          window.store.save();
          this.close();
          window.app.render();
        });
      },
    });
  },

  /* ---------- QUICK SCHEDULE DESTINATION -> ITINERARY ---------- */
  openScheduleDestination(trip, dest) {
    const u = window.utils;
    if (!trip.days.length) {
      window.app.toast('Add a trip day first', 'warn');
      return;
    }
    const body = `
      <form id="modal-form" class="form-grid">
        <div class="field span-2">
          <div style="padding:12px;border-radius:12px;background:var(--bg-surface-soft);display:flex;gap:12px;align-items:center">
            <img src="${u.esc(dest.image || 'assets/cover-kyoto.svg')}" alt="" style="width:68px;height:46px;border-radius:8px;object-fit:cover" />
            <div>
              <div style="font-weight:700">${u.esc(dest.name)}</div>
              <div class="field-hint">${u.esc(dest.location)} · Est. ${u.fmtMoney(dest.estimatedCost || 0, trip.currency)}</div>
            </div>
          </div>
        </div>
        <div class="field">
          <label for="f-day">Add to Day</label>
          <select id="f-day" name="dayId">
            ${trip.days.map((d) => `<option value="${u.esc(d.id)}">Day ${d.number} · ${u.esc(u.fmtDate(d.date))} — ${u.esc(d.theme)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-time">Start Time</label>
          <input id="f-time" name="time" type="time" value="11:00" required />
        </div>
        <div class="field">
          <label for="f-dur">Duration</label>
          <input id="f-dur" name="duration" value="1.5 hrs" />
        </div>
        <div class="field">
          <label for="f-cost">Planned Cost (${u.esc(trip.currency)})</label>
          <input id="f-cost" name="cost" type="number" min="0" step="0.01" value="${dest.estimatedCost || 0}" />
        </div>
      </form>
    `;
    const footer = `
      <span></span>
      <div class="modal-footer-right">
        <button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button>
        <button class="btn btn-primary" type="submit" form="modal-form">Schedule on Itinerary</button>
      </div>
    `;

    this.open({
      title: 'Add Destination to Itinerary',
      body,
      footer,
      onOpen: (root) => {
        root.querySelector('#modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const catMap = { Dining: 'dining', Stay: 'stays', Shopping: 'shopping' };
          const dayId = String(fd.get('dayId'));
          trip.itineraryItems.push({
            id: u.uid('it'),
            dayId,
            time: String(fd.get('time')),
            duration: String(fd.get('duration')).trim(),
            title: dest.name,
            category: catMap[dest.category] || 'activities',
            location: dest.location || dest.country,
            cost: Number(fd.get('cost')) || 0,
            bookingId: null,
            notes: dest.notes || '',
            completed: false,
          });
          dest.status = 'Scheduled';
          window.app.ui.selectedDayId = dayId;
          window.store.save();
          this.close();
          window.app.toast(`Added "${dest.name}" to itinerary`);
          window.app.render();
        });
      },
    });
  },

  /* ---------- EXPENSE CREATE / EDIT ---------- */
  openExpense(trip, expense = null) {
    const u = window.utils;
    const isEdit = Boolean(expense);
    const names = trip.travelerNames?.length ? trip.travelerNames : ['Adriana'];
    const ex = expense || {
      date: new Date().toISOString().slice(0, 10),
      title: '',
      category: 'dining',
      amount: '',
      originalCurrency: trip.currency,
      originalAmount: '',
      paidBy: names[0],
      paymentMethod: 'Credit Card',
      split: names.length > 1,
      notes: '',
    };

    const body = `
      <form id="modal-form" class="form-grid">
        <div class="field span-2">
          <label for="f-title">Expense Description *</label>
          <input id="f-title" name="title" required placeholder="e.g., Ramen lunch at Nishiki Market" value="${u.esc(ex.title)}" />
        </div>
        <div class="field">
          <label for="f-orig-amt">Amount *</label>
          <input id="f-orig-amt" name="originalAmount" type="number" min="0.01" step="0.01" required value="${ex.originalAmount !== '' ? ex.originalAmount : ex.amount}" />
        </div>
        <div class="field">
          <label for="f-orig-cur">Currency</label>
          <select id="f-orig-cur" name="originalCurrency">
            ${Object.values(window.CURRENCIES).map((c) => `<option value="${c.code}" ${c.code === (ex.originalCurrency || trip.currency) ? 'selected' : ''}>${c.code} (${c.symbol})</option>`).join('')}
          </select>
        </div>
        <div class="field span-2" id="f-conv-preview" style="display:none;padding:8px 12px;border-radius:10px;background:var(--teal-soft);color:var(--teal);font-size:12.5px;font-weight:600"></div>
        <div class="field">
          <label for="f-cat">Category</label>
          <select id="f-cat" name="category">
            ${window.BUDGET_CATEGORIES.map((c) => `<option value="${c.key}" ${c.key === ex.category ? 'selected' : ''}>${u.esc(c.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-date">Date *</label>
          <input id="f-date" name="date" type="date" required value="${u.esc(ex.date)}" />
        </div>
        <div class="field">
          <label for="f-paid">Paid By</label>
          <select id="f-paid" name="paidBy">
            ${names.map((n) => `<option value="${u.esc(n)}" ${n === ex.paidBy ? 'selected' : ''}>${u.esc(n)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-method">Payment Method</label>
          <select id="f-method" name="paymentMethod">
            ${['Credit Card', 'Travel Card', 'Debit Card', 'Cash', 'Digital Wallet'].map((pm) => `<option value="${pm}" ${pm === ex.paymentMethod ? 'selected' : ''}>${pm}</option>`).join('')}
          </select>
        </div>
        <div class="field span-2">
          <label class="checkbox-row">
            <input type="checkbox" name="split" ${ex.split ? 'checked' : ''} />
            <span>Split evenly between travelers (${u.esc(names.join(', '))})</span>
          </label>
        </div>
        <div class="field span-2">
          <label for="f-notes">Notes</label>
          <input id="f-notes" name="notes" placeholder="Receipt number or quick memo…" value="${u.esc(ex.notes || '')}" />
        </div>
      </form>
    `;

    const footer = `
      <span></span>
      <div class="modal-footer-right">
        <button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button>
        <button class="btn btn-primary" type="submit" form="modal-form">${isEdit ? 'Save Expense' : 'Log Expense'}</button>
      </div>
    `;

    this.open({
      title: isEdit ? 'Edit Expense' : 'Log New Expense',
      body,
      footer,
      onOpen: (root) => {
        const amtEl = root.querySelector('#f-orig-amt');
        const curEl = root.querySelector('#f-orig-cur');
        const preview = root.querySelector('#f-conv-preview');

        const updatePreview = () => {
          const val = Number(amtEl.value) || 0;
          const from = curEl.value;
          if (from !== trip.currency && val > 0) {
            const converted = u.convertCurrency(val, from, trip.currency);
            preview.style.display = 'block';
            preview.textContent = `Converts to ≈ ${u.fmtMoney(converted, trip.currency)} (${trip.currency}) at offline reference rate`;
          } else {
            preview.style.display = 'none';
          }
        };
        amtEl.addEventListener('input', updatePreview);
        curEl.addEventListener('change', updatePreview);
        updatePreview();

        root.querySelector('#modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const origAmt = Number(fd.get('originalAmount')) || 0;
          const origCur = String(fd.get('originalCurrency'));
          const converted = origCur === trip.currency
            ? origAmt
            : Math.round(u.convertCurrency(origAmt, origCur, trip.currency) * 100) / 100;

          const payload = {
            date: String(fd.get('date')),
            title: String(fd.get('title')).trim(),
            category: String(fd.get('category')),
            amount: converted,
            originalCurrency: origCur,
            originalAmount: origAmt,
            paidBy: String(fd.get('paidBy')),
            paymentMethod: String(fd.get('paymentMethod')),
            split: Boolean(fd.get('split')),
            notes: String(fd.get('notes')).trim(),
          };
          if (isEdit) {
            Object.assign(ex, payload);
            window.app.toast('Expense updated');
          } else {
            trip.expenses.unshift({ id: u.uid('exp'), ...payload });
            window.app.toast('Expense logged');
          }
          window.store.save();
          this.close();
          window.app.render();
        });
      },
    });
  },

  /* ---------- BOOKING CREATE / EDIT ---------- */
  openBooking(trip, booking = null) {
    const u = window.utils;
    const isEdit = Boolean(booking);
    const b = booking || {
      type: 'stays',
      title: '',
      provider: '',
      confirmationCode: '',
      status: 'Confirmed',
      startDate: trip.startDate || '',
      startTime: '15:00',
      endDate: trip.startDate || '',
      endTime: '11:00',
      location: '',
      cost: 0,
      paymentStatus: 'Paid',
      notes: '',
    };

    const body = `
      <form id="modal-form" class="form-grid">
        <div class="field span-2">
          <label for="f-title">Reservation Title *</label>
          <input id="f-title" name="title" required placeholder="e.g., Boutique Ryokan Suite (3 Nights)" value="${u.esc(b.title)}" />
        </div>
        <div class="field">
          <label for="f-type">Type</label>
          <select id="f-type" name="type">
            ${window.BOOKING_TYPES.map((bt) => `<option value="${bt.key}" ${bt.key === b.type ? 'selected' : ''}>${u.esc(bt.label)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-status">Status</label>
          <select id="f-status" name="status">
            ${['Confirmed', 'Pending', 'Waitlisted', 'Cancelled'].map((s) => `<option value="${s}" ${s === b.status ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-provider">Provider / Airline / Hotel</label>
          <input id="f-provider" name="provider" placeholder="e.g., Japan Airlines · JL001" value="${u.esc(b.provider || '')}" />
        </div>
        <div class="field">
          <label for="f-code">Confirmation Code / PNR</label>
          <input id="f-code" name="confirmationCode" placeholder="e.g., ABC123" value="${u.esc(b.confirmationCode || '')}" style="font-family:monospace;font-weight:700" />
        </div>
        <div class="field">
          <label for="f-sd">Start / Check-in Date</label>
          <input id="f-sd" name="startDate" type="date" value="${u.esc(b.startDate || '')}" />
        </div>
        <div class="field">
          <label for="f-st">Start Time</label>
          <input id="f-st" name="startTime" type="time" value="${u.esc(b.startTime || '')}" />
        </div>
        <div class="field">
          <label for="f-ed">End / Check-out Date</label>
          <input id="f-ed" name="endDate" type="date" value="${u.esc(b.endDate || '')}" />
        </div>
        <div class="field">
          <label for="f-et">End Time</label>
          <input id="f-et" name="endTime" type="time" value="${u.esc(b.endTime || '')}" />
        </div>
        <div class="field span-2">
          <label for="f-loc">Location / Address / Route</label>
          <input id="f-loc" name="location" placeholder="e.g., Kyoto Station → Tokyo Station" value="${u.esc(b.location || '')}" />
        </div>
        <div class="field">
          <label for="f-cost">Total Cost (${u.esc(trip.currency)})</label>
          <input id="f-cost" name="cost" type="number" min="0" step="0.01" value="${b.cost || 0}" />
        </div>
        <div class="field">
          <label for="f-pay">Payment Status</label>
          <select id="f-pay" name="paymentStatus">
            ${['Paid', 'Deposit Paid', 'Pay on Arrival'].map((ps) => `<option value="${ps}" ${ps === b.paymentStatus ? 'selected' : ''}>${ps}</option>`).join('')}
          </select>
        </div>
        <div class="field span-2">
          <label for="f-notes">Check-in / Booking Notes</label>
          <textarea id="f-notes" name="notes" placeholder="Seat numbers, cancellation deadline, special requests…">${u.esc(b.notes || '')}</textarea>
        </div>
      </form>
    `;

    const footer = `
      <span></span>
      <div class="modal-footer-right">
        <button class="btn btn-secondary" type="button" data-action="close-modal">Cancel</button>
        <button class="btn btn-primary" type="submit" form="modal-form">${isEdit ? 'Save Booking' : 'Add Booking'}</button>
      </div>
    `;

    this.open({
      title: isEdit ? 'Edit Booking' : 'Add Booking Reservation',
      body,
      footer,
      wide: true,
      onOpen: (root) => {
        root.querySelector('#modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            type: String(fd.get('type')),
            title: String(fd.get('title')).trim(),
            provider: String(fd.get('provider')).trim(),
            confirmationCode: String(fd.get('confirmationCode')).trim().toUpperCase(),
            status: String(fd.get('status')),
            startDate: String(fd.get('startDate')),
            startTime: String(fd.get('startTime')),
            endDate: String(fd.get('endDate')),
            endTime: String(fd.get('endTime')),
            location: String(fd.get('location')).trim(),
            cost: Number(fd.get('cost')) || 0,
            paymentStatus: String(fd.get('paymentStatus')),
            notes: String(fd.get('notes')).trim(),
          };
          if (isEdit) {
            Object.assign(b, payload);
            window.app.toast('Booking updated');
          } else {
            trip.bookings.push({ id: u.uid('bk'), loggedExpenseId: null, ...payload });
            window.app.toast('Booking saved');
          }
          window.store.save();
          this.close();
          window.app.render();
        });
      },
    });
  },

  /* ---------- GLOBAL SEARCH (Ctrl+K) ---------- */
  openSearch(trip) {
    const u = window.utils;
    const body = `
      <input class="gsearch-input" id="gsearch-input" type="search" placeholder="Search activities, destinations, bookings, confirmation codes, expenses…" />
      <div id="gsearch-results" style="max-height:360px;overflow-y:auto"></div>
    `;
    this.open({
      title: `Search · ${trip.title}`,
      body,
      wide: true,
      onOpen: (root) => {
        const input = root.querySelector('#gsearch-input');
        const results = root.querySelector('#gsearch-results');

        const draw = () => {
          const q = input.value.trim().toLowerCase();
          const match = (s) => !q || String(s || '').toLowerCase().includes(q);
          const acts = (trip.itineraryItems || []).filter((i) => match(`${i.title} ${i.location} ${i.notes}`)).slice(0, 5);
          const dests = (trip.destinations || []).filter((d) => match(`${d.name} ${d.location} ${d.notes}`)).slice(0, 5);
          const bks = (trip.bookings || []).filter((b) => match(`${b.title} ${b.provider} ${b.confirmationCode} ${b.location}`)).slice(0, 5);
          const exps = (trip.expenses || []).filter((e) => match(`${e.title} ${e.paidBy} ${e.notes}`)).slice(0, 5);

          if (!acts.length && !dests.length && !bks.length && !exps.length) {
            results.innerHTML = `<p class="field-hint" style="text-align:center;padding:24px">No matches found for "${u.esc(q)}".</p>`;
            return;
          }

          let html = '';
          if (acts.length) {
            html += `<div class="gsearch-group-title">Itinerary Activities</div>`;
            html += acts.map((i) => `<button class="gsearch-item" type="button" data-gs-nav="itinerary" data-gs-day="${u.esc(i.dayId)}"><div><div class="gsearch-item-title">${u.esc(i.title)}</div><div class="gsearch-item-sub">${u.esc(i.time)} · ${u.esc(i.location || 'Planned')}</div></div><span class="badge badge-teal">Itinerary</span></button>`).join('');
          }
          if (dests.length) {
            html += `<div class="gsearch-group-title">Saved Destinations</div>`;
            html += dests.map((d) => `<button class="gsearch-item" type="button" data-gs-nav="destinations"><div><div class="gsearch-item-title">${u.esc(d.name)}</div><div class="gsearch-item-sub">${u.esc(d.location)} · ${u.esc(d.category)}</div></div><span class="badge badge-neutral">Place</span></button>`).join('');
          }
          if (bks.length) {
            html += `<div class="gsearch-group-title">Bookings</div>`;
            html += bks.map((b) => `<button class="gsearch-item" type="button" data-gs-nav="bookings"><div><div class="gsearch-item-title">${u.esc(b.title)}</div><div class="gsearch-item-sub">${u.esc(b.confirmationCode || b.status)} · ${u.esc(b.provider || '')}</div></div><span class="badge badge-ok">Booking</span></button>`).join('');
          }
          if (exps.length) {
            html += `<div class="gsearch-group-title">Expenses</div>`;
            html += exps.map((e) => `<button class="gsearch-item" type="button" data-gs-nav="expenses"><div><div class="gsearch-item-title">${u.esc(e.title)}</div><div class="gsearch-item-sub">${u.esc(u.fmtDate(e.date))} · ${u.fmtMoney(e.amount, trip.currency)}</div></div><span class="badge badge-terracotta">Expense</span></button>`).join('');
          }
          results.innerHTML = html;

          results.querySelectorAll('[data-gs-nav]').forEach((btn) => {
            btn.addEventListener('click', () => {
              if (btn.dataset.gsDay) window.app.ui.selectedDayId = btn.dataset.gsDay;
              window.app.setView(btn.dataset.gsNav);
              this.close();
            });
          });
        };

        input.addEventListener('input', draw);
        draw();
      },
    });
  },

  /* ---------- DATA BACKUP & RESET ---------- */
  openDataModal(trip) {
    const body = `
      <div style="display:flex;flex-direction:column;gap:12px">
        <div class="card" style="padding:16px;box-shadow:none;background:var(--bg-surface-soft)">
          <h4 style="font-weight:700;margin-bottom:4px">Export Full Backup (JSON)</h4>
          <p class="field-hint" style="margin-bottom:10px">Download all trips, itineraries, saved destinations, budgets, expenses, and bookings to a local file.</p>
          <button class="btn btn-primary btn-sm" type="button" id="m-export-json">${window.icon('download')} Download JSON Backup</button>
        </div>
        <div class="card" style="padding:16px;box-shadow:none;background:var(--bg-surface-soft)">
          <h4 style="font-weight:700;margin-bottom:4px">Import Backup (JSON)</h4>
          <p class="field-hint" style="margin-bottom:10px">Restore a previously saved Adriana Travel Planner backup file.</p>
          <input type="file" id="m-import-file" accept=".json,application/json" style="font-size:12.5px" />
        </div>
        <div class="card" style="padding:16px;box-shadow:none;background:var(--bg-surface-soft)">
          <h4 style="font-weight:700;margin-bottom:4px">Export Expenses Spreadsheet (CSV)</h4>
          <p class="field-hint" style="margin-bottom:10px">Download expense transactions for "${window.utils.esc(trip.title)}" for Excel or Google Sheets.</p>
          <button class="btn btn-secondary btn-sm" type="button" id="m-export-csv">${window.icon('download')} Export CSV</button>
        </div>
        <div class="card" style="padding:16px;box-shadow:none;border-color:rgba(184,61,50,0.2)">
          <h4 style="font-weight:700;margin-bottom:4px;color:var(--status-danger)">Reset Demo Data</h4>
          <p class="field-hint" style="margin-bottom:10px">Restore the original sample trips (Kyoto & Tokyo + Amalfi Coast).</p>
          <button class="btn btn-danger btn-sm" type="button" id="m-reset-data">${window.icon('refresh')} Reset All Data</button>
        </div>
      </div>
    `;
    this.open({
      title: 'Backup & Data Settings',
      body,
      onOpen: (root) => {
        root.querySelector('#m-export-json').addEventListener('click', () => {
          const fname = `adriana-travel-backup-${new Date().toISOString().slice(0, 10)}.json`;
          window.utils.downloadFile(fname, window.store.exportJSON(), 'application/json');
          window.app.toast('JSON backup downloaded');
        });
        root.querySelector('#m-export-csv').addEventListener('click', () => {
          const csv = window.store.exportExpensesCSV(trip);
          const slug = trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
          window.utils.downloadFile(`${slug}-expenses.csv`, csv, 'text/csv;charset=utf-8');
          window.app.toast('Expenses CSV downloaded');
        });
        root.querySelector('#m-import-file').addEventListener('change', (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              window.store.importJSON(String(reader.result));
              this.close();
              window.app.toast('Backup restored successfully');
              window.app.render();
            } catch (err) {
              window.app.toast(err.message || 'Invalid backup file', 'danger');
            }
          };
          reader.readAsText(file);
        });
        root.querySelector('#m-reset-data').addEventListener('click', () => {
          if (confirm('Reset all local data back to the original sample trips?')) {
            window.store.reset();
            window.app.ui.selectedDayId = null;
            this.close();
            window.app.toast('Demo data restored');
            window.app.render();
          }
        });
      },
    });
  },
};
