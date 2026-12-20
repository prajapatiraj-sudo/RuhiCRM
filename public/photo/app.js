// Ruhi Computer — Passport Photo Maker. Everything happens in the browser; the photo is never uploaded.
"use strict";
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const MAX_BYTES = 40 * 1024 * 1024, MAX_PIXELS = 60e6;
const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";

const freshEdit = () => ({ brightness: 0, contrast: 0, saturation: 0, sharpness: 0, angle: 0, straighten: 0, flipH: false, flipV: false });
let img = null;          // original <img>, never modified
let cutout = null;       // canvas with the background made transparent (null until removed)
let mask = null;         // background-probability mask from the segmenter
let display = null;      // small adjusted copy used by the crop editor
let edit = freshEdit();
let size = { key: "in35", w: 35, h: 45 }; // mm
let crop = { cx: 0, cy: 0, w: 100 };      // in rotated-image pixels
let view = { s: 1, ox: 0, oy: 0 };        // crop editor: screen = o + image * s
let bgColor = "#ffffff";
let mode = "auto", items = [], selected = -1, layout = null;
let tab = "crop", loadId = 0;

const photo = document.createElement("canvas"); // final passport photo at 300 DPI
const sheet = document.createElement("canvas"); // final 4x6 sheet at 300 DPI

const canvasOf = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const source = () => cutout || img;
const srcW = () => img.naturalWidth;
const srcH = () => img.naturalHeight;
const aspect = () => size.w / size.h;
const rad = () => ((edit.angle + edit.straighten) * Math.PI) / 180;
const paper = () => Core.PAPER[$("#orient").value];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const showError = (msg) => ($("#error").textContent = msg || "");

// Size of the rotated image's bounding box
function bounds() {
  const c = Math.abs(Math.cos(rad())), s = Math.abs(Math.sin(rad()));
  return { W: srcW() * c + srcH() * s, H: srcW() * s + srcH() * c };
}
// Draw the (rotated / flipped) image so that its bounding box starts at 0,0
function drawImageTransformed(ctx, src) {
  const { W, H } = bounds();
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(rad());
  ctx.scale(edit.flipH ? -1 : 1, edit.flipV ? -1 : 1);
  ctx.drawImage(src, -srcW() / 2, -srcH() / 2, srcW(), srcH());
  ctx.restore();
}

// ---------- pixel adjustments (applied to copies only) ----------
function adjust(canvas) {
  const { brightness, contrast, saturation, sharpness } = edit;
  if (!brightness && !contrast && !saturation && !sharpness) return canvas;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height), p = data.data;
  const k = 1 + contrast / 100, add = brightness * 1.275, sat = 1 + saturation / 100;
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) lut[i] = (i - 128) * k + 128 + add;
  for (let i = 0; i < p.length; i += 4) {
    let r = lut[p[i]], g = lut[p[i + 1]], b = lut[p[i + 2]];
    if (sat !== 1) {
      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      r = y + (r - y) * sat; g = y + (g - y) * sat; b = y + (b - y) * sat;
    }
    p[i] = r; p[i + 1] = g; p[i + 2] = b;
  }
  if (sharpness) sharpen(p, canvas.width, canvas.height, sharpness / 100);
  ctx.putImageData(data, 0, 0);
  return canvas;
}
function sharpen(p, w, h, amount) {
  const src = p.slice(), row = w * 4;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * row + x * 4;
      for (let c = 0; c < 3; c++) {
        const v = src[i + c];
        // transparent neighbours count as "same as centre" so cut-out edges get no dark halo
        const n = (j) => (src[j + 3] ? src[j + c] : v);
        p[i + c] = v + amount * (4 * v - n(i - 4) - n(i + 4) - n(i - row) - n(i + row));
      }
    }
  }
}

// ---------- the passport photo ----------
function renderPhoto() {
  const w = Core.mmToPx(size.w), h = Core.mmToPx(size.h);
  // Render larger and halve repeatedly: much cleaner than one big downscale
  let f = 1;
  while (f < 8 && crop.w / w >= f * 2 && w * f * 2 <= 6000) f *= 2;
  let layer = canvasOf(w * f, h * f);
  let ctx = layer.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const scale = (w * f) / crop.w;
  ctx.scale(scale, scale);
  ctx.translate(-(crop.cx - crop.w / 2), -(crop.cy - crop.w / aspect() / 2));
  drawImageTransformed(ctx, source());
  while (layer.width > w) {
    const next = canvasOf(Math.max(w, layer.width >> 1), Math.max(h, layer.height >> 1));
    const nctx = next.getContext("2d");
    nctx.imageSmoothingQuality = "high";
    nctx.drawImage(layer, 0, 0, next.width, next.height);
    layer = next;
  }
  adjust(layer);
  photo.width = w; photo.height = h;
  ctx = photo.getContext("2d");
  ctx.fillStyle = bgColor; ctx.fillRect(0, 0, w, h);
  ctx.drawImage(layer, 0, 0);
}

// ---------- 4x6 sheet ----------
const gapPx = () => Core.mmToPx(clamp(Number($("#gap").value) || 0, 0, 10));
const marginPx = () => Core.mmToPx(clamp(Number($("#margin").value) || 0, 0, 10));

function computeLayout() {
  layout = Core.fit(paper(), Core.mmToPx(size.w), Core.mmToPx(size.h), gapPx(), marginPx());
  const countBox = $("#count");
  countBox.max = layout.count;
  if (mode === "auto") items = Core.positions(paper(), layout, layout.count);
  else if (mode === "custom") items = Core.positions(paper(), layout, clamp(Math.floor(Number(countBox.value)) || 1, 1, layout.count || 1));
  else if (!layout.count) items = [];
  if (selected >= items.length) selected = -1;
}

const anyOverlap = () => items.some((a, i) => items.some((b, j) => j > i && Math.abs(a.x - b.x) < layout.w && Math.abs(a.y - b.y) < layout.h));

function drawSheet() {
  const p = paper();
  sheet.width = p.w; sheet.height = p.h;
  const ctx = sheet.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, p.w, p.h);
  if (!img || !layout.count) return;
  ctx.imageSmoothingQuality = "high";
  for (const it of items) {
    if (layout.rotated) {
      ctx.save(); ctx.translate(it.x + layout.w, it.y); ctx.rotate(Math.PI / 2);
      ctx.drawImage(photo, 0, 0); ctx.restore();
    } else ctx.drawImage(photo, it.x, it.y);
  }
  if ($("#guides").checked) {
    ctx.strokeStyle = "#8b95a5"; ctx.lineWidth = 2;
    for (const it of items) ctx.strokeRect(it.x - 1, it.y - 1, layout.w + 2, layout.h + 2);
  }
}

function showSheet() {
  for (const c of [$("#paperSmall"), $("#paperBig")]) {
    c.width = sheet.width; c.height = sheet.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(sheet, 0, 0);
    if (c.id === "paperBig" && mode === "manual" && items[selected]) {
      ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 10;
      ctx.strokeRect(items[selected].x, items[selected].y, layout.w, layout.h);
    }
  }
  const sel = items[selected];
  for (const [id, v] of [["#selX", sel?.x], ["#selY", sel?.y]]) {
    if (document.activeElement !== $(id)) $(id).value = sel ? Core.pxToMm(v).toFixed(1) : "";
    $(id).disabled = !sel;
  }
  $("#delCopy").disabled = !sel;
}

function updateTexts() {
  const w = Core.mmToPx(size.w), h = Core.mmToPx(size.h);
  $("#dims").textContent = `${+size.w.toFixed(1)} × ${+size.h.toFixed(1)} mm · ${w} × ${h} px`;
  const p = paper(), info = $("#layoutInfo");
  if (!layout.count) {
    info.innerHTML = `<span class="warn">This photo size does not fit on 4 × 6 inch paper.</span>`;
  } else {
    const reduced = layout.gap < gapPx() || layout.margin < marginPx();
    info.textContent = `Maximum ${layout.count} copies (${layout.cols} × ${layout.rows}${layout.rotated ? ", photos turned sideways" : ""})` +
      (reduced ? `. Spacing reduced to ${+Core.pxToMm(layout.gap).toFixed(1)} mm and margin to ${+Core.pxToMm(layout.margin).toFixed(1)} mm to fit them all.` : ".");
  }
  const overlap = mode === "manual" && anyOverlap();
  $("#sheetInfo").innerHTML = `${items.length} photo${items.length === 1 ? "" : "s"} · ${p.w} × ${p.h} px · ${p.w / 300} × ${p.h / 300} inch` +
    (overlap ? ` <span class="warn">· Some photos overlap</span>` : "");
  if (img) {
    const ch = crop.w / aspect();
    for (const [id, v] of [["#cropX", crop.cx - crop.w / 2], ["#cropY", crop.cy - ch / 2], ["#cropW", crop.w], ["#cropH", ch]]) {
      if (document.activeElement !== $(id)) $(id).value = Math.round(v);
    }
    const dpi = Math.round(crop.w / (size.w / 25.4));
    $("#cropInfo").innerHTML = `Crop ${Math.round(crop.w)} × ${Math.round(ch)} px of the original → prints at ${+size.w.toFixed(1)} × ${+size.h.toFixed(1)} mm.` +
      (dpi < 200 ? ` <span class="warn">Low resolution (${dpi} DPI) — the print may look blurry.</span>` : "");
    $("#zoom").value = Math.round(zoomToSlider(crop.w));
  }
  $$("[data-need]").forEach((b) => (b.disabled = !img));
  $$("[data-sheet]").forEach((b) => (b.disabled = !img || !items.length));
}

// ---------- update pipeline (at most once per frame) ----------
let pending = false, dirtyDisplay = false, dirtyPhoto = false;
function update(what = "sheet") {
  if (what === "adjust") dirtyDisplay = dirtyPhoto = true;
  if (what === "photo") dirtyPhoto = true;
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    if (img && dirtyDisplay) buildDisplay();
    if (img && dirtyPhoto) {
      renderPhoto();
      const pv = $("#photoPrev");
      pv.width = photo.width; pv.height = photo.height;
      pv.getContext("2d").drawImage(photo, 0, 0);
    }
    dirtyDisplay = dirtyPhoto = false;
    computeLayout(); drawSheet(); showSheet(); updateTexts(); drawStage();
  });
}

// ---------- crop editor ----------
function buildDisplay() {
  const k = Math.min(1, 1400 / Math.max(srcW(), srcH()));
  display = canvasOf(Math.round(srcW() * k), Math.round(srcH() * k));
  const ctx = display.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source(), 0, 0, display.width, display.height);
  adjust(display);
}

const stage = $("#stage");
function stageSize() { return { w: stage.clientWidth, h: stage.clientHeight }; }
function fitView() {
  const { w, h } = stageSize();
  if (!w || !img) return;
  const { W, H } = bounds();
  view.s = Math.min(w / W, h / H) * 0.94;
  view.ox = (w - W * view.s) / 2; view.oy = (h - H * view.s) / 2;
}
function cropRect() { // on screen
  const w = crop.w * view.s, h = w / aspect();
  return { x: view.ox + crop.cx * view.s - w / 2, y: view.oy + crop.cy * view.s - h / 2, w, h };
}
function drawStage() {
  if (!img || !display || $("#cropPane").hidden) return;
  const { w, h } = stageSize(), dpr = window.devicePixelRatio || 1;
  if (stage.width !== Math.round(w * dpr) || stage.height !== Math.round(h * dpr)) {
    stage.width = Math.round(w * dpr); stage.height = Math.round(h * dpr);
  }
  const ctx = stage.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const r = cropRect();
  ctx.fillStyle = bgColor; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.save();
  ctx.translate(view.ox, view.oy); ctx.scale(view.s, view.s);
  drawImageTransformed(ctx, display);
  ctx.restore();
  // dim everything outside the crop box
  ctx.fillStyle = "rgba(15,23,42,.55)";
  ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.rect(r.x, r.y, r.w, r.h); ctx.fill("evenodd");
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y, r.w, r.h);
  if ($("#headGuide").checked) {
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h * 0.45, r.w * 0.29, r.h * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h * 0.42); ctx.lineTo(r.x + r.w, r.y + r.h * 0.42); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = "#1d4ed8"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
  for (const [x, y] of corners(r)) { ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
}
const corners = (r) => [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]];

// Zoom limits: from a tiny detail up to twice the whole photo (the extra area gets the background colour)
function cropLimits() {
  const { W, H } = bounds();
  const max = Math.max(W, H * aspect()) * 2;
  return { min: Math.min(60, max), max };
}
const zoomToSlider = (w) => { const { min, max } = cropLimits(); return (Math.log(max / w) / Math.log(max / min)) * 1000; };
const sliderToZoom = (v) => { const { min, max } = cropLimits(); return max / Math.pow(max / min, v / 1000); };

// Change zoom but keep the box where it is on screen: the photo grows/shrinks underneath
function setCropWidth(w) {
  const { min, max } = cropLimits();
  const r = cropRect();
  crop.w = clamp(w, min, max);
  view.s = r.w / crop.w;
  view.ox = r.x + r.w / 2 - crop.cx * view.s; view.oy = r.y + r.h / 2 - crop.cy * view.s;
  keepInside();
  update("photo");
}
function keepInside() {
  const { W, H } = bounds();
  const cx = clamp(crop.cx, 0, W), cy = clamp(crop.cy, 0, H);
  view.ox += (crop.cx - cx) * view.s; view.oy += (crop.cy - cy) * view.s;
  crop.cx = cx; crop.cy = cy;
}
function resetCrop() {
  const { W, H } = bounds();
  crop.w = Math.min(W, H * aspect()) * 0.92;
  crop.cx = W / 2; crop.cy = H / 2;
  fitView();
}

const pointers = new Map();
let drag = null;
const local = (e) => { const r = e.target.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
stage.addEventListener("pointerdown", (e) => {
  if (!img) return;
  stage.setPointerCapture(e.pointerId);
  const p = local(e);
  pointers.set(e.pointerId, p);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    drag = { type: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), w: crop.w };
    return;
  }
  const r = cropRect();
  const i = corners(r).findIndex(([x, y]) => Math.hypot(p.x - x, p.y - y) < 18);
  if (i >= 0) drag = { type: "size", sx: i % 2 ? 1 : -1, sy: i > 1 ? 1 : -1, ax: i % 2 ? r.x : r.x + r.w, ay: i > 1 ? r.y : r.y + r.h };
  else drag = { type: p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h ? "box" : "photo" };
});
stage.addEventListener("pointermove", (e) => {
  if (!img) return;
  const p = local(e), prev = pointers.get(e.pointerId);
  if (!prev) {
    const r = cropRect();
    const i = corners(r).findIndex(([x, y]) => Math.hypot(p.x - x, p.y - y) < 18);
    stage.style.cursor = i >= 0 ? (i === 0 || i === 3 ? "nwse-resize" : "nesw-resize")
      : p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h ? "move" : "grab";
    return;
  }
  pointers.set(e.pointerId, p);
  if (!drag) return;
  const dx = p.x - prev.x, dy = p.y - prev.y;
  if (drag.type === "pinch") {
    if (pointers.size < 2) return;
    const [a, b] = [...pointers.values()];
    setCropWidth((drag.w * drag.dist) / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)));
  } else if (drag.type === "size") {
    // resize from a corner, keeping the opposite corner fixed
    const { min, max } = cropLimits();
    const wScreen = Math.max((p.x - drag.ax) * drag.sx, (p.y - drag.ay) * drag.sy * aspect());
    crop.w = clamp(wScreen / view.s, min, max);
    crop.cx = (drag.ax - view.ox) / view.s + (drag.sx * crop.w) / 2;
    crop.cy = (drag.ay - view.oy) / view.s + (drag.sy * crop.w) / aspect() / 2;
    keepInside(); update("photo");
  } else {
    if (drag.type === "box") { crop.cx += dx / view.s; crop.cy += dy / view.s; }
    else { view.ox += dx; view.oy += dy; crop.cx -= dx / view.s; crop.cy -= dy / view.s; }
    keepInside(); update("photo");
  }
});
const endPointer = (e) => { pointers.delete(e.pointerId); if (!pointers.size || drag?.type === "pinch") drag = null; };
stage.addEventListener("pointerup", endPointer);
stage.addEventListener("pointercancel", endPointer);
stage.addEventListener("wheel", (e) => {
  if (!img) return;
  e.preventDefault();
  setCropWidth(crop.w * Math.exp(e.deltaY * 0.0012));
}, { passive: false });
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
stage.addEventListener("keydown", (e) => {
  const d = ARROWS[e.key];
  if (!d || !img) return;
  e.preventDefault();
  const step = e.shiftKey ? 20 : 2;
  crop.cx += d[0] * step; crop.cy += d[1] * step;
  keepInside(); update("photo");
});

$("#zoom").oninput = (e) => setCropWidth(sliderToZoom(Number(e.target.value)));
$("#zoomIn").onclick = () => img && setCropWidth(crop.w / 1.08);
$("#zoomOut").onclick = () => img && setCropWidth(crop.w * 1.08);
$("#centreBtn").onclick = () => { fitView(); update(); };
$("#headGuide").onchange = () => drawStage();
for (const id of ["#cropX", "#cropY", "#cropW"]) {
  $(id).onchange = () => {
    if (!img) return;
    const x = Number($("#cropX").value), y = Number($("#cropY").value);
    const { min, max } = cropLimits();
    const w = clamp(Number($("#cropW").value) || crop.w, min, max);
    crop = { w, cx: x + w / 2, cy: y + w / aspect() / 2 };
    keepInside(); $(id).blur(); update("photo");
  };
}

// ---------- loading ----------
const fileInput = $("#file");
const pickFile = () => fileInput.click();
$("#uploadTop").onclick = $("#drop").onclick = pickFile;
$("#drop").onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickFile(); } };
fileInput.onchange = () => { if (fileInput.files[0]) loadFile(fileInput.files[0]); fileInput.value = ""; };

// Accept drops anywhere, so a missed drop never makes the browser open the file and lose the work
window.addEventListener("dragover", (e) => { e.preventDefault(); $(".center").classList.add("over"); });
window.addEventListener("dragleave", (e) => { if (!e.relatedTarget) $(".center").classList.remove("over"); });
window.addEventListener("drop", (e) => {
  e.preventDefault(); $(".center").classList.remove("over");
  const f = e.dataTransfer?.files[0];
  if (f) loadFile(f);
});

async function loadFile(file) {
  showError("");
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return showError("Please choose a JPG, PNG or WebP image.");
  if (file.size > MAX_BYTES) return showError("This image is larger than 40 MB. Please choose a smaller one.");
  const id = ++loadId, url = URL.createObjectURL(file), next = new Image();
  next.src = url;
  try { await next.decode(); }
  catch { URL.revokeObjectURL(url); return showError("This file could not be read. It may be damaged."); }
  if (id !== loadId) return URL.revokeObjectURL(url);
  if (next.naturalWidth * next.naturalHeight > MAX_PIXELS) { URL.revokeObjectURL(url); return showError("This image has too many pixels (over 60 megapixels)."); }
  if (Math.min(next.naturalWidth, next.naturalHeight) < 100) { URL.revokeObjectURL(url); return showError("This image is too small to print (less than 100 px)."); }
  clearPhoto();
  img = next;
  $("#fileInfo").textContent = `${file.name} · ${img.naturalWidth} × ${img.naturalHeight} px`;
  $("#uploadTop").textContent = "Replace Photo";
  setTab(tab);
  resetCrop();
  update("adjust");
}

function clearPhoto() {
  if (img) URL.revokeObjectURL(img.src);
  img = cutout = mask = display = null;
  edit = freshEdit();
  selected = -1;
  syncSliders();
  $("#edgeRow").hidden = true;
  $("#bgRemove").textContent = "Remove background";
  $("#bgStatus").textContent = "Runs on this device. First use downloads about 25 MB.";
}
$("#removeBtn").onclick = () => {
  loadId++;
  clearPhoto();
  if (mode === "manual") setMode("auto");
  $("#fileInfo").textContent = "JPG, PNG or WebP. The photo stays on this device.";
  $("#uploadTop").textContent = "Upload Photo";
  for (const id of ["#photoPrev"]) $(id).getContext("2d").clearRect(0, 0, $(id).width, $(id).height);
  showError(""); setTab(tab); update();
};

// ---------- adjustments, rotate, flip ----------
const SLIDERS = ["brightness", "contrast", "saturation", "sharpness", "straighten", "edge"];
function syncSliders() {
  for (const id of SLIDERS) {
    const el = $("#" + id);
    el.value = id === "edge" ? 0 : edit[id];
    el.parentElement.querySelector("output").textContent = el.value;
  }
}
for (const id of ["brightness", "contrast", "saturation", "sharpness"]) {
  $("#" + id).oninput = (e) => {
    edit[id] = Number(e.target.value);
    e.target.parentElement.querySelector("output").textContent = e.target.value;
    update("adjust");
  };
}

// Apply a rotation/flip and keep the crop box on the same part of the face
function transform(change, mapPoint) {
  if (!img) return;
  const a = bounds();
  const x = crop.cx - a.W / 2, y = crop.cy - a.H / 2;
  change();
  const b = bounds(), [nx, ny] = mapPoint(x, y);
  crop.cx = clamp(nx + b.W / 2, 0, b.W); crop.cy = clamp(ny + b.H / 2, 0, b.H);
  fitView();
  update("photo");
}
const turn = (deg) => transform(() => (edit.angle = (edit.angle + deg + 360) % 360), (x, y) => (deg > 0 ? [-y, x] : [y, -x]));
$("#rotL").onclick = () => turn(-90);
$("#rotR").onclick = () => turn(90);
// Flipping what is on screen means flipping the source and reversing the rotation
const flip = (key, map) => transform(() => {
  edit[key] = !edit[key];
  edit.angle = (360 - edit.angle) % 360; edit.straighten = -edit.straighten;
  syncSliders();
}, map);
$("#flipH").onclick = () => flip("flipH", (x, y) => [-x, y]);
$("#flipV").onclick = () => flip("flipV", (x, y) => [x, -y]);
$("#straighten").oninput = (e) => {
  const d = ((Number(e.target.value) - edit.straighten) * Math.PI) / 180;
  e.target.parentElement.querySelector("output").textContent = e.target.value;
  transform(() => (edit.straighten = Number(e.target.value)), (x, y) => [x * Math.cos(d) - y * Math.sin(d), x * Math.sin(d) + y * Math.cos(d)]);
};
$("#resetBtn").onclick = () => { edit = freshEdit(); syncSliders(); resetCrop(); update("adjust"); };

// ---------- background ----------
function setBg(color) {
  bgColor = color;
  $$("#swatches button").forEach((b) => b.classList.toggle("active", b.dataset.color === color));
  $("#bgCustom").parentElement.classList.toggle("active", ![...$$("#swatches button")].some((b) => b.dataset.color === color));
  update("photo");
}
$$("#swatches button").forEach((b) => (b.onclick = () => setBg(b.dataset.color)));
$("#bgCustom").oninput = (e) => setBg(e.target.value);

let segmenterPromise = null;
function loadSegmenter() {
  segmenterPromise ||= (async () => {
    const { FilesetResolver, ImageSegmenter } = await import(MP + "/vision_bundle.mjs");
    const files = await FilesetResolver.forVisionTasks(MP + "/wasm");
    return ImageSegmenter.createFromOptions(files, {
      baseOptions: { modelAssetPath: MODEL, delegate: "CPU" },
      runningMode: "IMAGE", outputConfidenceMasks: true, outputCategoryMask: false,
    });
  })().catch((e) => { segmenterPromise = null; throw e; });
  return segmenterPromise;
}

$("#bgRemove").onclick = async () => {
  if (!img) return;
  const btn = $("#bgRemove"), status = $("#bgStatus");
  if (cutout) { // restore
    cutout = null; $("#edgeRow").hidden = true; btn.textContent = "Remove background";
    status.textContent = "Original background restored."; return update("adjust");
  }
  const current = img;
  btn.disabled = true; btn.textContent = "Working…";
  status.textContent = "Loading the background removal model…";
  try {
    if (!mask) {
      const seg = await loadSegmenter();
      status.textContent = "Finding the person in the photo…";
      await new Promise((ok) => setTimeout(ok, 30)); // let the message paint
      const k = Math.min(1, 1024 / Math.max(current.naturalWidth, current.naturalHeight));
      const input = canvasOf(Math.round(current.naturalWidth * k), Math.round(current.naturalHeight * k));
      input.getContext("2d").drawImage(current, 0, 0, input.width, input.height);
      const result = seg.segment(input);
      const m = result.confidenceMasks[0]; // class 0 = background
      const found = { w: m.width, h: m.height, bg: Float32Array.from(m.getAsFloat32Array()) };
      result.close();
      if (current !== img) return;
      if (!found.bg.some((v) => v < 0.5)) throw new Error("no-person");
      mask = found;
    }
    if (current !== img) return;
    buildCutout();
    btn.textContent = "Restore original background";
    $("#edgeRow").hidden = false;
    status.textContent = "Background removed. Check hair and shoulders before printing.";
    update("adjust");
  } catch (e) {
    console.error(e);
    if (current !== img) return;
    btn.textContent = "Remove background";
    status.textContent = e.message === "no-person"
      ? "No person was found in this photo, so the background was not removed."
      : "Background removal could not be loaded. Check the internet connection and try again.";
  } finally { btn.disabled = !img; }
};

function buildCutout() {
  const k = Math.min(1, 4000 / Math.max(srcW(), srcH()));
  const out = canvasOf(Math.round(srcW() * k), Math.round(srcH() * k));
  const alpha = canvasOf(mask.w, mask.h);
  const data = new ImageData(mask.w, mask.h);
  const mid = 0.5 + Number($("#edge").value) / 120; // higher = trims more of the edge
  for (let i = 0; i < mask.bg.length; i++) {
    const t = clamp((1 - mask.bg[i] - mid) / 0.3 + 0.5, 0, 1);
    data.data[i * 4 + 3] = 255 * t * t * (3 - 2 * t);
  }
  alpha.getContext("2d").putImageData(data, 0, 0);
  const ctx = out.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, out.width, out.height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.drawImage(alpha, 0, 0, out.width, out.height);
  cutout = out;
}
$("#edge").oninput = (e) => {
  e.target.parentElement.querySelector("output").textContent = e.target.value;
  if (mask) { buildCutout(); update("adjust"); }
};

// ---------- size, paper and layout settings ----------
function rearrange() { if (mode === "manual") resetManual(); }
function applySize(w, h) {
  if (img) {
    // keep the same centre and roughly the same height of the face in the new shape
    const height = crop.w / aspect();
    size.w = w; size.h = h;
    crop.w = height * aspect();
    const { W, H } = bounds();
    crop.w = Math.min(crop.w, W, H * aspect());
  } else { size.w = w; size.h = h; }
  rearrange();
  update("photo");
}
function readCustom() {
  const unit = $("#unit").value;
  const w = Core.toMm(Number($("#cw").value), unit), h = Core.toMm(Number($("#ch").value), unit);
  const ok = [w, h].every((v) => v >= 10 && v <= 152.4);
  $("#sizeErr").textContent = ok ? "" : "Width and height must each be between 10 mm and 152 mm (6 inch).";
  if (ok) applySize(w, h);
}
function fillCustom() {
  const unit = $("#unit").value;
  $("#cw").value = Core.fromMm(size.w, unit); $("#ch").value = Core.fromMm(size.h, unit);
  $("#sizeErr").textContent = "";
}
$("#sizeSel").onchange = (e) => {
  size.key = e.target.value;
  $("#customSize").hidden = size.key !== "custom";
  if (size.key === "custom") fillCustom();
  else applySize(Core.SIZES[size.key].w, Core.SIZES[size.key].h);
};
$("#cw").onchange = $("#ch").onchange = readCustom;
$("#unit").onchange = fillCustom;

$("#orient").onchange = () => {
  rearrange();
  setPageSize();
  update();
};
$("#gap").oninput = $("#margin").oninput = () => { rearrange(); update(); };
$("#guides").onchange = () => update();
$("#count").oninput = () => update();
$("#count").onchange = () => { $("#count").value = clamp(Math.floor(Number($("#count").value)) || 1, 1, layout.count || 1); update(); };

function resetManual(count) {
  computeLayout();
  items = Core.positions(paper(), layout, count || items.length || layout.count);
  selected = -1;
}
function setMode(next) {
  const had = items.length;
  mode = next;
  $$("#modeSeg button").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  $("#countRow").hidden = mode !== "custom";
  $("#manualTools").hidden = mode !== "manual";
  $("#paperHint").hidden = mode === "manual";
  if (mode === "custom") { computeLayout(); $("#count").value = clamp(had || layout.count, 1, layout.count || 1); }
  if (mode === "manual") { setTab("paper"); if (!had) resetManual(); }
  selected = -1;
  showError("");
  update();
}
$$("#modeSeg button").forEach((b) => (b.onclick = () => setMode(b.dataset.mode)));

function setTab(next) {
  tab = next;
  $$(".tabs button[data-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  $("#drop").hidden = !!img;
  $("#cropPane").hidden = !img || tab !== "crop";
  $("#paperPane").hidden = !img || tab !== "paper";
  if (img && tab === "crop") { fitView(); drawStage(); }
}
$$(".tabs button[data-tab]").forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));

// Left panel shows one group of controls at a time; the centre follows what is being edited
function showPanel(name) {
  $$("#ctabs button").forEach((b) => b.classList.toggle("active", b.dataset.panel === name));
  $$("[data-for]").forEach((el) => (el.hidden = el.dataset.for !== name));
  setTab(name === "paper" ? "paper" : "crop");
}
$$("#ctabs button").forEach((b) => (b.onclick = () => showPanel(b.dataset.panel)));

// ---------- manual layout ----------
const big = $("#paperBig");
const bigPoint = (e) => { const r = big.getBoundingClientRect(); return { x: ((e.clientX - r.left) * big.width) / r.width, y: ((e.clientY - r.top) * big.height) / r.height }; };
const keepOnPaper = (it) => { it.x = Math.round(clamp(it.x, 0, paper().w - layout.w)); it.y = Math.round(clamp(it.y, 0, paper().h - layout.h)); };
let moving = null;

// Snap one edge position to nearby photos, the margins and the centre
function snap(value, size_, total, others) {
  const targets = [layout.margin, total - layout.margin - size_, (total - size_) / 2,
    ...others.flatMap((o) => [o, o + size_ + layout.gap, o - size_ - layout.gap])];
  let best = value, dist = 18;
  for (const t of targets) if (Math.abs(t - value) < dist) { best = t; dist = Math.abs(t - value); }
  return best;
}
big.addEventListener("pointerdown", (e) => {
  if (mode !== "manual") return;
  const p = bigPoint(e);
  selected = -1;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (p.x >= it.x && p.x <= it.x + layout.w && p.y >= it.y && p.y <= it.y + layout.h) {
      selected = i; moving = { dx: p.x - it.x, dy: p.y - it.y };
      big.setPointerCapture(e.pointerId); big.focus();
      break;
    }
  }
  showSheet();
});
big.addEventListener("pointermove", (e) => {
  if (!moving || !items[selected]) return;
  const p = bigPoint(e), it = items[selected], others = items.filter((o) => o !== it);
  it.x = snap(p.x - moving.dx, layout.w, paper().w, others.map((o) => o.x));
  it.y = snap(p.y - moving.dy, layout.h, paper().h, others.map((o) => o.y));
  keepOnPaper(it); update();
});
big.addEventListener("pointerup", () => (moving = null));
big.addEventListener("pointercancel", () => (moving = null));
big.addEventListener("keydown", (e) => {
  const d = ARROWS[e.key], it = items[selected];
  if (mode !== "manual" || !it) return;
  if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); return $("#delCopy").onclick(); }
  if (!d) return;
  e.preventDefault();
  const step = Core.mmToPx(e.shiftKey ? 2 : 0.25);
  it.x += d[0] * step; it.y += d[1] * step;
  keepOnPaper(it); update();
});
for (const [id, key] of [["#selX", "x"], ["#selY", "y"]]) {
  $(id).onchange = () => {
    const it = items[selected];
    if (!it) return;
    it[key] = Core.mmToPx(Number($(id).value) || 0);
    keepOnPaper(it); $(id).blur(); update();
  };
}
$("#addCopy").onclick = () => {
  if (!layout.count) return;
  const free = Core.positions(paper(), layout, layout.count).find((s) => !items.some((o) => Math.abs(o.x - s.x) < layout.w && Math.abs(o.y - s.y) < layout.h));
  if (!free) return showError("No free space on the sheet. Remove or move a photo first.");
  showError(""); items.push(free); selected = items.length - 1; update();
};
$("#delCopy").onclick = () => { if (items[selected]) { items.splice(selected, 1); selected = -1; update(); } };
$("#arrange").onclick = () => { resetManual(Math.min(items.length || layout.count, layout.count)); update(); };

// Group photos into rows (or columns) by closeness
function lines(key, span) {
  const groups = [];
  for (const it of [...items].sort((a, b) => a[key] - b[key])) {
    const g = groups[groups.length - 1];
    if (g && it[key] - g[0][key] < span / 2) g.push(it); else groups.push([it]);
  }
  return groups;
}
// Equal space between neighbours and at both ends
const spread = (count, size_, total) => { const s = Math.max(0, (total - count * size_) / (count + 1)); return (i) => Math.round(s + i * (size_ + s)); };
// Run a distribute action; undo it if photos would end up on top of each other
function distribute(move) {
  const before = items.map((it) => ({ ...it }));
  move();
  const clash = anyOverlap();
  if (clash) items = before;
  showError(clash ? "These photos cannot be spread out without overlapping. Use “Auto-align grid” instead." : "");
  update();
}
$("#distH").onclick = () => distribute(() => {
  for (const row of lines("y", layout.h)) {
    const at = spread(row.length, layout.w, paper().w);
    row.sort((a, b) => a.x - b.x).forEach((it, i) => { it.x = at(i); it.y = row[0].y; keepOnPaper(it); });
  }
});
$("#distV").onclick = () => distribute(() => {
  const rows = lines("y", layout.h), at = spread(rows.length, layout.h, paper().h);
  rows.forEach((row, i) => row.forEach((it) => { it.y = at(i); keepOnPaper(it); }));
});
$("#centreAll").onclick = () => {
  if (!items.length) return;
  const xs = items.map((i) => i.x), ys = items.map((i) => i.y);
  const dx = (paper().w - (Math.max(...xs) + layout.w) - Math.min(...xs)) / 2;
  const dy = (paper().h - (Math.max(...ys) + layout.h) - Math.min(...ys)) / 2;
  items.forEach((it) => { it.x += dx; it.y += dy; keepOnPaper(it); });
  update();
};

// ---------- download ----------
async function exportBytes(canvas, type) {
  const blob = await new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("export"))), type, 0.95));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return type === "image/jpeg" ? Core.jpegWithDpi(bytes) : Core.pngWithDpi(bytes);
}
// Make sure the canvases reflect the latest slider / field values before saving or printing
const ready = () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
async function download(canvas, type, name) {
  try {
    await ready();
    const url = URL.createObjectURL(new Blob([await exportBytes(canvas, type)], { type }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${name}.${type === "image/jpeg" ? "jpg" : "png"}` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    showError("");
  } catch (e) { console.error(e); showError("The image could not be saved. Try a smaller photo."); }
}
const stamp = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
const photoName = () => `ruhi-passport-${Math.round(size.w)}x${Math.round(size.h)}mm-${stamp()}`;
$("#dlJpg").onclick = () => download(sheet, "image/jpeg", "ruhi-4x6-" + stamp());
$("#dlPng").onclick = () => download(sheet, "image/png", "ruhi-4x6-" + stamp());
$("#dlPhoto").onclick = () => download(photo, "image/jpeg", photoName());
$("#dlPhotoPng").onclick = () => download(photo, "image/png", photoName());

// ---------- print ----------
function setPageSize() {
  const p = paper(), w = p.w / 300 + "in", h = p.h / 300 + "in";
  $("#pageStyle").textContent = `@page { size: ${w} ${h}; margin: 0; } :root { --pw: ${w}; --ph: ${h}; }`;
}
$("#printBtn").onclick = async () => {
  await ready();
  const url = sheet.toDataURL("image/png");
  $("#printThumb").src = url; $("#printImg").src = url;
  $("#printDlg").showModal();
};
$("#printCancel").onclick = () => $("#printDlg").close();
$("#printNow").onclick = async () => {
  await $("#printImg").decode().catch(() => {});
  $("#printDlg").close();
  window.print();
};
// Ctrl+P prints the sheet too
window.addEventListener("beforeprint", () => { if (img && !$("#printImg").src) $("#printImg").src = sheet.toDataURL("image/png"); });
window.addEventListener("afterprint", () => $("#printImg").removeAttribute("src"));

new ResizeObserver(() => { if (img && !$("#cropPane").hidden) { fitView(); drawStage(); } }).observe($(".stage"));
setPageSize();
setBg(bgColor);
setTab("crop");
syncSliders();
update();
