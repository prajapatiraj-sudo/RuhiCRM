// Passport Photo Maker — pure calculations (units, sheet layout, DPI metadata).
// No DOM access, so it can also be run with Node.
const Core = (() => {
  const DPI = 300;
  // Paper sizes, short side first. `edge` is a blank border (mm) kept on papers that
  // ordinary printers cannot print to the edge of.
  const PAPERS = {
    "4x6": { label: "4 × 6 inch", w: 4, h: 6, unit: "in", edge: 0 },
    "5x7": { label: "5 × 7 inch", w: 5, h: 7, unit: "in", edge: 3 },
    a4: { label: "A4", w: 210, h: 297, unit: "mm", edge: 5 },
  };
  const SIZES = { in35: { w: 35, h: 45 }, std2: { w: 50.8, h: 50.8 } }; // millimetres

  const mmToPx = (mm) => Math.round((mm / 25.4) * DPI);
  const pxToMm = (px) => (px / DPI) * 25.4;
  const toMm = (v, unit) => (unit === "in" ? v * 25.4 : unit === "px" ? pxToMm(v) : v);
  const fromMm = (mm, unit) => (unit === "in" ? +(mm / 25.4).toFixed(3) : unit === "px" ? mmToPx(mm) : +mm.toFixed(2));

  // Sheet in pixels for a paper and direction, plus its exact size for the CSS @page rule
  function paper(key, orient) {
    const p = PAPERS[key], [a, b] = orient === "landscape" ? [p.h, p.w] : [p.w, p.h];
    const px = (v) => (p.unit === "in" ? v * DPI : mmToPx(v));
    return { label: p.label, w: px(a), h: px(b), edge: mmToPx(p.edge), cssW: a + p.unit, cssH: b + p.unit };
  }
  // The part of the sheet that copies may be arranged in
  const usable = (sheet) => ({ w: sheet.w - 2 * sheet.edge, h: sheet.h - 2 * sheet.edge });

  // How many w×h boxes fit on the sheet with the given gap and margin
  function grid(sheet, w, h, gap, margin) {
    const n = (space, size) => Math.max(0, Math.floor((space - 2 * margin + gap) / (size + gap)));
    const cols = n(sheet.w, w), rows = n(sheet.h, h);
    return { cols, rows, count: cols * rows };
  }

  // Best arrangement: tries the photo upright and turned 90°. If the requested spacing costs copies,
  // the margin and then the gap are reduced just enough to get the maximum.
  function fit(sheet, pw, ph, gap, margin) {
    const options = [{ rotated: false, w: pw, h: ph }, { rotated: true, w: ph, h: pw }];
    const best = Math.max(...options.map((o) => grid(sheet, o.w, o.h, 0, 0).count));
    if (!best) return { count: 0, cols: 0, rows: 0, rotated: false, w: pw, h: ph, gap, margin };
    let g = gap, m = margin;
    for (;;) {
      const found = options.map((o) => ({ ...o, ...grid(sheet, o.w, o.h, g, m), gap: g, margin: m })).find((o) => o.count === best);
      if (found) return found;
      if (m > 0) m--; else g--;
    }
  }

  // Positions for `count` copies, centred on the sheet (row by row)
  function positions(sheet, layout, count) {
    const { cols, w, h, gap } = layout;
    const n = Math.min(count, layout.count);
    if (!n) return [];
    const usedCols = Math.min(cols, n), usedRows = Math.ceil(n / cols);
    const x0 = Math.round((sheet.w - (usedCols * w + (usedCols - 1) * gap)) / 2);
    const y0 = Math.round((sheet.h - (usedRows * h + (usedRows - 1) * gap)) / 2);
    return Array.from({ length: n }, (_, i) => ({ x: x0 + (i % cols) * (w + gap), y: y0 + Math.floor(i / cols) * (h + gap) }));
  }

  // ---------- 300 DPI metadata (browsers export canvases without it) ----------
  function jpegWithDpi(bytes, dpi = DPI) {
    const jfif = bytes[2] === 0xff && bytes[3] === 0xe0 && String.fromCharCode(...bytes.subarray(6, 10)) === "JFIF";
    const density = [1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255];
    if (jfif) { const out = bytes.slice(); out.set(density, 13); return out; }
    const app0 = [0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, ...density, 0, 0];
    const out = new Uint8Array(bytes.length + app0.length);
    out.set(bytes.subarray(0, 2)); out.set(app0, 2); out.set(bytes.subarray(2), 2 + app0.length);
    return out;
  }

  function crc32(bytes) {
    let c = 0xffffffff;
    for (const b of bytes) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; }
    return (c ^ 0xffffffff) >>> 0;
  }

  function pngWithDpi(bytes, dpi = DPI) {
    const chunk = new Uint8Array(21), v = new DataView(chunk.buffer), ppm = Math.round(dpi / 0.0254);
    v.setUint32(0, 9); chunk.set([112, 72, 89, 115], 4); // "pHYs"
    v.setUint32(8, ppm); v.setUint32(12, ppm); chunk[16] = 1;
    v.setUint32(17, crc32(chunk.subarray(4, 17)));
    // Insert after IHDR (8-byte signature + 25-byte chunk), dropping any existing pHYs
    const parts = [bytes.subarray(0, 33), chunk];
    const src = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let p = 33; p < bytes.length; ) {
      const end = p + 12 + src.getUint32(p);
      if (String.fromCharCode(...bytes.subarray(p + 4, p + 8)) !== "pHYs") parts.push(bytes.subarray(p, end));
      p = end;
    }
    const out = new Uint8Array(parts.reduce((a, x) => a + x.length, 0));
    parts.reduce((at, x) => (out.set(x, at), at + x.length), 0);
    return out;
  }

  return { DPI, PAPERS, paper, usable, SIZES, mmToPx, pxToMm, toMm, fromMm, grid, fit, positions, jpegWithDpi, pngWithDpi, crc32 };
})();
if (typeof module !== "undefined") module.exports = Core;
