// Draws one job as a picture (PNG) that can be shared on WhatsApp. Text only, nothing is sent anywhere.
const POSTER_W = 1080, POSTER_PAD = 56;
const pf = (weight, px) => `${weight} ${px}px Inter, "Noto Sans Gujarati", sans-serif`;

function wrapText(ctx, str, font, maxW, maxLines) {
  ctx.font = font;
  const lines = [];
  let line = "";
  const push = (l) => { if (l) lines.push(l); };
  for (const word of String(str).replace(/\s+/g, " ").trim().split(" ")) {
    let w = word;
    while (ctx.measureText(w).width > maxW) { // a very long word: cut it
      let n = w.length;
      while (n > 1 && ctx.measureText(w.slice(0, n)).width > maxW) n--;
      push(line); line = "";
      lines.push(w.slice(0, n)); w = w.slice(n);
    }
    const next = line ? line + " " + w : w;
    if (ctx.measureText(next).width <= maxW) line = next; else { push(line); line = w; }
  }
  push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(last + "…").width > maxW) last = last.slice(0, -1);
    lines[maxLines - 1] = last + "…";
  }
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// One pass over the layout. With dry = true nothing is drawn and the height is returned.
function layoutPoster(ctx, d, H, dry) {
  const W = POSTER_W, P = POSTER_PAD, inner = W - 2 * P;
  const draw = !dry;
  if (draw) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H); }

  // header
  if (draw) {
    const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#1d4ed8"); g.addColorStop(1, "#4338ca");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 176);
    ctx.fillStyle = "#fff"; roundRect(ctx, P, 40, 96, 96, 24); ctx.fill();
    ctx.fillStyle = "#1d4ed8"; ctx.font = pf(800, 44); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("RC", P + 48, 90);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#fff"; ctx.font = pf(800, 46); ctx.fillText(d.brand, P + 124, 88);
    ctx.fillStyle = "#dbeafe"; ctx.font = pf(500, 28); ctx.fillText(d.brandSub, P + 124, 130);
  }
  let y = 176 + 48;

  // type and deadline
  ctx.font = pf(700, 28);
  const kw = ctx.measureText(d.kind).width + 44, lw = ctx.measureText(d.left).width + 44;
  if (draw) {
    ctx.fillStyle = d.kindBg; roundRect(ctx, P, y, kw, 54, 27); ctx.fill();
    ctx.fillStyle = d.kindFg; ctx.fillText(d.kind, P + 22, y + 37);
    ctx.fillStyle = d.leftBg; roundRect(ctx, W - P - lw, y, lw, 54, 27); ctx.fill();
    ctx.fillStyle = d.leftFg; ctx.fillText(d.left, W - P - lw + 22, y + 37);
  }
  y += 54 + 34;

  // title and organisation
  ctx.fillStyle = "#0f172a";
  for (const l of wrapText(ctx, d.title, pf(800, 56), inner, 4)) { if (draw) { ctx.font = pf(800, 56); ctx.fillText(l, P, y + 50); } y += 68; }
  y += 6;
  for (const l of wrapText(ctx, d.org, pf(500, 31), inner, 2)) { if (draw) { ctx.font = pf(500, 31); ctx.fillStyle = "#64748b"; ctx.fillText(l, P, y + 32); } y += 42; }
  y += 22;

  // facts
  for (const f of d.facts) {
    const lines = wrapText(ctx, f.value, pf(600, 35), inner - (f.hl ? 56 : 0), f.max || 3);
    if (f.hl) y += 14;
    const h = 30 + lines.length * 46 + (f.hl ? 40 : 30);
    if (draw) {
      if (f.hl) { ctx.fillStyle = f.hlBg; roundRect(ctx, P, y, inner, h - 8, 20); ctx.fill(); }
      else { ctx.fillStyle = "#e2e8f0"; ctx.fillRect(P, y, inner, 2); }
      const x = P + (f.hl ? 28 : 0), top = y + (f.hl ? 22 : 18);
      ctx.fillStyle = f.hl ? f.hlFg : "#64748b"; ctx.font = pf(700, 24); ctx.fillText(f.label.toUpperCase(), x, top + 24);
      ctx.fillStyle = f.hl ? f.hlFg : "#0f172a"; ctx.font = pf(f.hl ? 800 : 600, f.hl ? 40 : 35);
      lines.forEach((l, i) => ctx.fillText(l, x, top + 24 + 46 + i * 46 - (f.hl ? 0 : 0)));
    }
    y += h + (f.hl ? 8 : 0);
  }
  y += 26;

  // footer
  if (draw) {
    ctx.fillStyle = "#f1f5f9"; ctx.fillRect(0, y, W, H - y);
    ctx.fillStyle = "#334155"; ctx.font = pf(500, 28); ctx.fillText(d.footLead, P, y + 56);
    ctx.fillStyle = "#1d4ed8"; ctx.font = pf(800, 34); ctx.fillText(d.footUrl, P, y + 104);
    ctx.fillStyle = "#0f172a"; ctx.font = pf(700, 30);
    if (d.footPhone) ctx.fillText(d.footPhone, P, y + 152);
    ctx.fillStyle = "#64748b"; ctx.font = pf(500, 24); ctx.fillText(d.footNote, P, y + (d.footPhone ? 196 : 152));
  }
  return y + (d.footPhone ? 232 : 188);
}

async function drawPoster(d) {
  await Promise.all([pf(800, 40), pf(600, 30), pf(500, 30)].map((f) => document.fonts.load(f, "Aaગુજ").catch(() => {})));
  const probe = document.createElement("canvas"); probe.width = POSTER_W; probe.height = 4000;
  const height = Math.max(1080, layoutPoster(probe.getContext("2d"), d, 4000, true));
  const canvas = document.createElement("canvas"); canvas.width = POSTER_W; canvas.height = height;
  layoutPoster(canvas.getContext("2d"), d, height, false);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("image"))), "image/png"));
}
