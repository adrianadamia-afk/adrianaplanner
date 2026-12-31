/* ============================================================
   Adriana Travel Planner — Accessible Inline SVG Charts
   ============================================================ */

window.charts = {
  renderDonut(items, currencyCode, centerLabel = 'Total', centerTotal = null) {
    const active = items.filter((i) => i.value > 0);
    const total = centerTotal !== null
      ? centerTotal
      : active.reduce((sum, i) => sum + i.value, 0);

    const size = 176;
    const cx = size / 2;
    const cy = size / 2;
    const radius = 66;
    const stroke = 20;
    const circumference = 2 * Math.PI * radius;

    let arcs = '';
    if (total <= 0 || active.length === 0) {
      arcs = `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#ece5d9" stroke-width="${stroke}" />`;
    } else {
      let offset = 0;
      const gap = active.length > 1 ? 2.5 : 0;
      arcs = active.map((item) => {
        const pct = item.value / total;
        const dash = Math.max(pct * circumference - gap, 0.5);
        const seg = `<circle
          cx="${cx}" cy="${cy}" r="${radius}"
          fill="none"
          stroke="${item.color}"
          stroke-width="${stroke}"
          stroke-dasharray="${dash} ${circumference - dash}"
          stroke-dashoffset="${-offset}"
          stroke-linecap="butt"
          transform="rotate(-90 ${cx} ${cy})"
        ><title>${window.utils.esc(item.label)}: ${window.utils.fmtMoney(item.value, currencyCode)} (${Math.round(pct * 100)}%)</title></circle>`;
        offset += pct * circumference;
        return seg;
      }).join('');
    }

    const legend = items.map((item) => {
      const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
      return `
        <div class="legend-row">
          <span class="legend-left">
            <span class="legend-dot" style="background:${item.color}"></span>
            <span>${window.utils.esc(item.label)}</span>
          </span>
          <span class="legend-right">
            ${window.utils.fmtMoney(item.value, currencyCode)}<span class="legend-pct">${pct}%</span>
          </span>
        </div>
      `;
    }).join('');

    return `
      <div class="chart-donut-wrap">
        <div class="donut-svg-box">
          <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${window.utils.esc(centerLabel)} breakdown">
            <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#f0ebe2" stroke-width="${stroke}" />
            ${arcs}
          </svg>
          <div class="donut-center">
            <span class="donut-center-label">${window.utils.esc(centerLabel)}</span>
            <span class="donut-center-val">${window.utils.fmtMoney(total, currencyCode, true)}</span>
          </div>
        </div>
        <div class="chart-legend">${legend}</div>
      </div>
    `;
  },

  renderComparisonBars(rows, currencyCode) {
    // rows: [{ label, budget, planned, actual }]
    const maxVal = Math.max(
      100,
      ...rows.flatMap((r) => [r.budget, r.planned, r.actual])
    );

    const w = 660;
    const h = 238;
    const padL = 56;
    const padR = 16;
    const padT = 22;
    const padB = 46;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const groupW = plotW / rows.length;
    const barW = Math.min(18, (groupW - 22) / 3);

    const yTicks = [0, 0.25, 0.5, 0.75, 1];
    const grid = yTicks.map((t) => {
      const y = padT + plotH - t * plotH;
      const val = maxVal * t;
      return `
        <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="rgba(31,29,26,0.08)" stroke-dasharray="${t === 0 ? '' : '3 3'}" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#8a8276" font-size="10.5" font-family="Plus Jakarta Sans, sans-serif">${window.utils.fmtMoney(val, currencyCode, true)}</text>
      `;
    }).join('');

    const bars = rows.map((r, i) => {
      const gx = padL + i * groupW + groupW / 2;
      const startX = gx - (barW * 3 + 6) / 2;
      const items = [
        { val: r.budget, color: '#1a535c', name: 'Budget' },
        { val: r.planned, color: '#7ea8a4', name: 'Itinerary Est.' },
        { val: r.actual, color: '#c85a3a', name: 'Actual Spent' },
      ];

      const rects = items.map((it, j) => {
        const bh = Math.max((it.val / maxVal) * plotH, it.val > 0 ? 3 : 0);
        const y = padT + plotH - bh;
        const x = startX + j * (barW + 3);
        return `<rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="3" fill="${it.color}"><title>${window.utils.esc(r.label)} · ${it.name}: ${window.utils.fmtMoney(it.val, currencyCode)}</title></rect>`;
      }).join('');

      const shortLabel = r.label.length > 10 ? r.label.split(' ')[0] : r.label;
      return `
        ${rects}
        <text x="${gx}" y="${h - 22}" text-anchor="middle" fill="#585249" font-size="11" font-weight="600" font-family="Plus Jakarta Sans, sans-serif">${window.utils.esc(shortLabel)}</text>
      `;
    }).join('');

    return `
      <div class="bar-chart-wrap">
        <div style="display:flex;flex-wrap:wrap;gap:14px;margin-bottom:10px;font-size:12px;color:#585249;">
          <span style="display:inline-flex;align-items:center;gap:6px;"><span class="legend-dot" style="background:#1a535c"></span>Budgeted</span>
          <span style="display:inline-flex;align-items:center;gap:6px;"><span class="legend-dot" style="background:#7ea8a4"></span>Itinerary Planned</span>
          <span style="display:inline-flex;align-items:center;gap:6px;"><span class="legend-dot" style="background:#c85a3a"></span>Actual Spent</span>
        </div>
        <svg class="bar-chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Budget vs planned vs actual spending chart">
          ${grid}
          ${bars}
        </svg>
      </div>
    `;
  },
};
