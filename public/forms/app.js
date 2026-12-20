// Government forms library: search, filter by category, open (to print) or download the PDF
const CATS = ["aadhaar", "pan", "voter", "ration", "cert", "rto", "passport", "other"];
const $ = (s) => document.querySelector(s);
let FORMS = null, cat = "", query = "";

const monthText = (m) => new Date(m + "-01T00:00:00").toLocaleDateString(LANG === "gu" ? "gu-IN" : "en-IN", { month: "short", year: "numeric" });

function row(f) {
  const name = (LANG === "gu" && f.name_gu) || f.name_en;
  return `<div class="frow">
    <div class="grow"><div class="t">${esc(name)}</div>
      <div class="s">
        ${f.form_date ? `<span>${esc(t("formDated", { date: monthText(f.form_date) }))}</span>` : ""}
        ${f.source_url ? `<a href="${esc(f.source_url)}" target="_blank" rel="noopener">${esc(t("officialSource"))}</a>` : ""}
        ${f.confirm ? `<span class="fwarn">⚠ ${esc(t("confirmOffice"))}</span>` : ""}
      </div></div>
    <div class="fbtns">
      <a class="btn sm ghost" href="${esc(f.url)}" target="_blank" rel="noopener">${icon("printer", "sm")} ${esc(t("viewPrint"))}</a>
      <a class="btn sm" href="${esc(f.url)}${f.url.includes("/api/") ? "&amp;dl=1" : ""}" download="${esc(f.file_name)}">${esc(t("downloadPdf"))}</a>
    </div></div>`;
}

function draw() {
  if (!FORMS) return;
  const used = CATS.filter((c) => FORMS.some((f) => f.cat === c));
  $("#cats").innerHTML = ["", ...used].map((c) =>
    `<button type="button" data-cat="${c}" class="${c === cat ? "active" : ""}">${esc(t(c ? "cat_" + c : "allForms"))} (${c ? FORMS.filter((f) => f.cat === c).length : FORMS.length})</button>`).join("");
  $("#cats").querySelectorAll("button").forEach((b) => (b.onclick = () => { cat = b.dataset.cat; draw(); }));

  // every typed word must appear, in either language
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const list = FORMS.filter((f) => {
    if (cat && f.cat !== cat) return false;
    const text = [f.name_en, f.name_gu, tl("en", "cat_" + f.cat), tl("gu", "cat_" + f.cat)].join(" ").toLowerCase();
    return words.every((w) => text.includes(w));
  });
  $("#list").innerHTML = used.map((c) => {
    const rows = list.filter((f) => f.cat === c);
    return rows.length ? `<h2>${esc(t("cat_" + c))}</h2><div class="card">${rows.map(row).join("")}</div>` : "";
  }).join("") || `<div class="card empty">${esc(t("nothing"))}</div>`;
}

async function load() {
  try {
    const res = await fetch("/api/public/forms");
    if (!res.ok) throw new Error();
    FORMS = await res.json();
    draw();
  } catch {
    $("#list").innerHTML = `<div class="card empty">${esc(t("formsFailed"))} <button class="btn sm" type="button" onclick="load()">${esc(t("tryAgain"))}</button></div>`;
  }
}

$("#langSlot").innerHTML = langSwitchHTML();
bindLangSwitch(draw);
$("#q").oninput = (e) => { query = e.target.value; draw(); };
load();
