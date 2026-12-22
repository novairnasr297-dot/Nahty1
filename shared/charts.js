/**
 * Zero-dependency crisp SVG Charts — Queen of Math
 */
window.QMCharts = (function () {
  function esc(s) {
    return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /**
   * Area/Line progression chart for Student Dashboard (inspired by Bassthalk)
   * points: [{ label, value, sub }]
   */
  function lineChart(container, points) {
    if (!container) return;
    if (!points || !points.length) {
      const en = window.QMI18N && window.QMI18N.isEn();
      container.innerHTML = `<div class="empty-state" style="padding:36px 12px"><div class="emoji">📈</div><h4>${en ? "No results yet" : "لا توجد نتائج بعد"}</h4><p>${en ? "Take your first exam to see your progress curve!" : "ابدأ أول امتحان لك وهتلاقي تطور مستواك مرسوم هنا!"}</p></div>`;
      return;
    }
    const W = 660, H = 250;
    const padL = 52, padR = 30, padT = 30, padB = 48;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const insetX = points.length > 1 ? 38 : plotW / 2;
    const usableW = Math.max(1, plotW - insetX * 2);
    const n = points.length;
    const xAt = (i) => (n === 1 ? padL + plotW / 2 : padL + insetX + (i / (n - 1)) * usableW);
    const yAt = (v) => padT + plotH - (Math.max(0, Math.min(100, Number(v || 0))) / 100) * plotH;

    let grid = "";
    [0, 25, 50, 75, 100].forEach((v) => {
      const y = yAt(v);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--line)" stroke-dasharray="${v === 0 ? "" : "4 4"}" stroke-width="1"/>`;
      grid += `<text x="${padL - 10}" y="${y + 4}" text-anchor="end" fill="var(--ink-soft)" font-size="11" font-weight="700">${v}%</text>`;
    });

    const coords = points.map((p, i) => ({ x: xAt(i), y: yAt(p.value), p }));
    let linePath = "";
    if (coords.length === 1) {
      linePath = `M ${coords[0].x} ${coords[0].y}`;
    } else {
      linePath = `M ${coords[0].x} ${coords[0].y}`;
      for (let i = 1; i < coords.length; i++) {
        const prev = coords[i - 1], cur = coords[i];
        const cx = (prev.x + cur.x) / 2;
        linePath += ` C ${cx} ${prev.y}, ${cx} ${cur.y}, ${cur.x} ${cur.y}`;
      }
    }
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x} ${padT + plotH} L ${coords[0].x} ${padT + plotH} Z`
        : "";

    let dots = "";
    coords.forEach(({ x, y, p }) => {
      const cleanLabel = String(p.label || "").replace(/\s*—\s*/g, " ").replace(/.*:\s*/, "").trim();
      const short = cleanLabel.length > 18 ? cleanLabel.split(/\s+/).slice(0, 2).join(" ") : cleanLabel;
      const valY = y < padT + 18 ? y + 20 : y - 12;
      dots += `
        <g>
          <circle cx="${x}" cy="${y}" r="10" fill="rgba(198,160,75,0.18)"/>
          <circle cx="${x}" cy="${y}" r="5.2" fill="#c6a04b" stroke="var(--surface)" stroke-width="2.5">
            <title>${esc(p.label)} — ${p.value}% ${p.sub ? "(" + esc(p.sub) + ")" : ""}</title>
          </circle>
          <text x="${x}" y="${valY}" text-anchor="middle" fill="var(--teal-800)" class="chart-val-lbl" font-size="11.5" font-weight="800">${p.value}%</text>
          <text x="${x}" y="${H - 16}" text-anchor="middle" direction="rtl" unicode-bidi="plaintext" fill="var(--ink-muted)" font-size="11" font-weight="700">${esc(short)}</text>
        </g>`;
    });

    container.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;overflow:visible;direction:ltr">
        <defs>
          <linearGradient id="qmAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#c6a04b" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#1a5861" stop-opacity="0.02"/>
          </linearGradient>
          <linearGradient id="qmStrokeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#1a5861"/>
            <stop offset="100%" stop-color="#c6a04b"/>
          </linearGradient>
        </defs>
        ${grid}
        ${areaPath ? `<path d="${areaPath}" fill="url(#qmAreaGrad)"/>` : ""}
        ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="url(#qmStrokeGrad)" stroke-width="3.2" stroke-linecap="round"/>` : ""}
        ${dots}
      </svg>
      <style>[data-theme="dark"] .chart-val-lbl{fill:#e6cc8a !important;}</style>
    `;
  }

  /**
   * Radial Donut Gauge for Average / Pass Rate
   */
  function donut(container, percent, label, sublabel, color = "#c6a04b") {
    if (!container) return;
    const pct = Math.max(0, Math.min(100, Number(percent || 0)));
    const r = 64, c = 2 * Math.PI * r;
    const dash = (pct / 100) * c;
    container.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center">
        <svg viewBox="0 0 160 160" style="width:154px;height:154px">
          <circle cx="80" cy="80" r="${r}" fill="none" stroke="var(--line)" stroke-width="14"/>
          <circle cx="80" cy="80" r="${r}" fill="none" stroke="${color}" stroke-width="14"
            stroke-linecap="round"
            stroke-dasharray="${dash} ${c}"
            transform="rotate(-90 80 80)"/>
          <text x="80" y="76" text-anchor="middle" fill="var(--ink)" font-size="26" font-weight="900">${pct}%</text>
          <text x="80" y="99" text-anchor="middle" fill="var(--ink-muted)" font-size="11.5" font-weight="700">${esc(label)}</text>
        </svg>
        ${sublabel ? `<div style="font-size:0.84rem;color:var(--ink-muted);font-weight:700;margin-top:4px;text-align:center">${esc(sublabel)}</div>` : ""}
      </div>
    `;
  }

  /**
   * Horizontal Bar Chart for Teacher Exam Performance
   * items: [{ label, value, count }]
   */
  function barList(container, items) {
    if (!container) return;
    if (!items || !items.length) {
      const en = window.QMI18N && window.QMI18N.isEn();
      container.innerHTML = `<div class="empty-state" style="padding:28px"><div class="emoji">📊</div><p>${en ? "Not enough data yet" : "لا توجد بيانات كافية بعد"}</p></div>`;
      return;
    }
    const stuWord = window.QMI18N ? window.QMI18N.t("student_word") : "طالب";
    container.innerHTML = items.map((it) => {
      const pct = Math.max(0, Math.min(100, Number(it.value || 0)));
      const barColor = pct >= 80 ? "linear-gradient(90deg,#15803d,#4ade80)"
        : pct >= 60 ? "linear-gradient(90deg,#1a5861,#c6a04b)"
        : "linear-gradient(90deg,#b45309,#f59e0b)";
      return `
        <div style="margin-bottom:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;font-size:0.88rem">
            <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.label)}</strong>
            <span style="color:var(--ink-muted);font-weight:700;flex-shrink:0">${pct}% <small>(${it.count || 0} ${stuWord})</small></span>
          </div>
          <div class="progress" style="height:11px">
            <span style="width:${pct}%;background:${barColor}"></span>
          </div>
        </div>
      `;
    }).join("");
  }

  return { lineChart, donut, barList };
})();
