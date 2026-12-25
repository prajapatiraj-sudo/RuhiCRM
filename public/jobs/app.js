// Gujarat job board: government, private and walk-in vacancies, no login
const KINDS = ["govt", "private", "walkin"];
const $ = (s) => document.querySelector(s);
let JOBS = null, MARKET = false, TODAY = "", SYNCED = "", CONTACT = {}, kind = "", query = "", withClosed = /^#j\d+$/.test(location.hash);

const days = (d) => Math.round((Date.parse(d + "T00:00:00Z") - Date.parse(TODAY + "T00:00:00Z")) / 864e5);
const fact = (label, value, wide) => value ? `<div class="${wide ? "wide" : ""}"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>` : "";

function leftBadge(j) {
  if (!j.end_date) return `<span class="left">${esc(t("noLastDate"))}</span>`;
  const n = days(j.end_date);
  if (j.closed) return `<span class="left">${esc(t("closedOn", { date: fmtDate(j.end_date) }))}</span>`;
  if (n === 0) return `<span class="left urgent">${esc(t("lastDayToday"))}</span>`;
  return `<span class="left ${n <= 3 ? "urgent" : n <= 7 ? "soon" : ""}">${esc(t(n === 1 ? "dayLeft" : "daysLeft", { n }))}</span>`;
}

function age(j) {
  const range = j.age_min != null && j.age_max != null ? `${j.age_min}–${j.age_max}` : j.age_max != null ? t("upTo", { n: j.age_max }) : j.age_min != null ? t("from", { n: j.age_min }) : "";
  return range ? `${range} ${t("years")}${j.age_note ? " — " + j.age_note : ""}` : j.age_note || "";
}

// First phone number found in the contact text, for the Call and WhatsApp buttons
const phoneOf = (s) => ((s || "").replace(/[\s-]/g, "").match(/(?:\+?91)?([6-9]\d{9})/) || [])[1] || "";
function contactButtons(j) {
  const p = phoneOf(j.contact);
  if (!p || j.closed) return "";
  return `<a class="btn sm" href="tel:+91${p}">${esc(t("callNow"))}</a>
    <a class="btn sm ghost" target="_blank" rel="noopener" href="https://wa.me/91${p}?text=${encodeURIComponent(t("waHello", { title: j.title }))}">WhatsApp</a>`;
}
// ---------- online private jobs (Adzuna), shown live and not saved ----------
const CITIES = ["Gujarat", "Ahmedabad", "Surat", "Vadodara", "Rajkot", "Gandhinagar", "Bhavnagar", "Jamnagar", "Junagadh", "Anand", "Mehsana", "Bharuch", "Navsari", "Morbi", "Vapi"];
const ON = { where: "Gujarat", walkin: false, page: 1, jobs: [], count: 0, loading: false, error: "", fetched: false, seq: 0 };
const lakh = (n) => "₹" + Number(n).toLocaleString("en-IN");
function onSalary(j) {
  if (!j.salary_min && !j.salary_max) return "";
  const r = j.salary_min && j.salary_max && j.salary_min !== j.salary_max ? lakh(j.salary_min) + " – " + lakh(j.salary_max) : lakh(j.salary_max || j.salary_min);
  return `${r} ${t("perYear")}${j.salary_estimated ? " (" + t("estSalary") + ")" : ""}`;
}
function onCard(j) {
  return `<article class="job"><div class="jh"><span class="kind k-online">${esc(t("job_online"))}</span>${j.posted ? `<span class="left">${esc(t("postedOn"))} ${esc(fmtDate(j.posted))}</span>` : ""}</div>
    <h3>${esc(j.title)}</h3><div class="org">${esc([j.company, j.location].filter(Boolean).join(" · "))}</div>
    <dl class="facts">${fact(t("salary"), onSalary(j))}${fact(t("jobType"), j.kind.replace(/_/g, " "))}</dl>
    ${j.description ? `<p class="desc">${esc(j.description)}${j.description.length >= 690 ? "…" : ""}</p>` : ""}
    <div class="jb"><a class="btn sm" target="_blank" rel="noopener nofollow" href="${esc(j.url)}">${esc(t("viewOnAdzuna"))} ↗</a></div></article>`;
}
function drawOnline() {
  const ctl = `<div class="onctl"><label>${esc(t("cityLabel"))} <select id="onCity">${CITIES.map((c) => `<option ${c === ON.where ? "selected" : ""}>${c}</option>`).join("")}</select></label>
    <label class="check"><input type="checkbox" id="onWalk" ${ON.walkin ? "checked" : ""}> ${esc(t("walkinOnly"))}</label></div>`;
  const body = ON.jobs.map(onCard).join("") || (ON.loading ? "" : `<div class="card empty">${esc(ON.error || t("onlineNone"))}</div>`);
  const more = ON.jobs.length < ON.count && ON.page < 5 && !ON.error ? `<button class="btn ghost" type="button" id="onMore">${esc(t(ON.loading ? "searching" : "loadMore"))}</button>` : "";
  $("#list").innerHTML = `<p class="muted small">${esc(t("onlineSub"))}</p>${ctl}${body}${ON.loading && !ON.jobs.length ? `<div class="card empty">${esc(t("searching"))}</div>` : ""}${more}
    <p class="onnote">${esc(t("onlineNote"))} <a href="https://www.adzuna.in/" target="_blank" rel="noopener">${esc(t("jobsByAdzuna"))}</a></p>`;
  $("#onCity").onchange = (e) => { ON.where = e.target.value; loadOnline(true); };
  $("#onWalk").onchange = (e) => { ON.walkin = e.target.checked; loadOnline(true); };
  if ($("#onMore")) $("#onMore").onclick = () => loadOnline(false);
}
async function loadOnline(reset) {
  if (reset) { ON.page = 0; ON.jobs = []; ON.count = 0; ON.error = ""; }
  const mine = ++ON.seq; ON.loading = true; ON.fetched = true; drawOnline();
  try {
    const qs = new URLSearchParams({ where: ON.where, page: String(ON.page + 1), ...(query.trim() ? { what: query.trim() } : {}), ...(ON.walkin ? { walkin: "1" } : {}) });
    const res = await fetch("/api/public/market-jobs?" + qs);
    const d = await res.json().catch(() => ({}));
    if (mine !== ON.seq) return;
    if (!res.ok) throw new Error(d.error || "");
    ON.page = d.page || ON.page + 1; ON.count = d.count || 0; ON.jobs = ON.jobs.concat(d.jobs || []); ON.error = "";
  } catch (e) { if (mine !== ON.seq) return; ON.error = e.message || t("onlineFail"); }
  ON.loading = false; if (kind === "online") drawOnline();
}
const needsDetails = (j) => j.auto && j.posts == null && !j.qualification && !j.salary;

function card(j) {
  const walk = j.kind === "walkin";
  return `<article class="job ${j.closed ? "closed" : ""}" id="j${j.id}">
    <div class="jh"><span class="kind k-${j.kind}">${esc(t("job_" + j.kind))}</span>${leftBadge(j)}</div>
    <h3>${esc(j.title)}</h3>
    <div class="org">${esc([j.org, j.location].filter(Boolean).join(" · "))}</div>
    <dl class="facts">
      ${fact(t("posts"), j.posts != null ? String(j.posts) : "")}
      ${fact(t("ageLimit"), age(j))}
      ${fact(t("salary"), j.salary)}
      ${fact(t("startDate"), j.start_date && fmtDate(j.start_date))}
      ${fact(t(walk ? "interviewDate" : "lastDate"), j.end_date && fmtDate(j.end_date))}
      ${fact(t("feeLabel"), j.fee)}
      ${fact(t("advtNo"), j.advt_no)}
      ${fact(t("interviewAt"), j.interview_info, true)}
      ${fact(t("contactLabel"), j.contact, true)}
      ${fact(t("qualification"), j.qualification, true)}
    </dl>
    ${j.details ? `<p class="note">${esc(j.details)}</p>` : ""}
    ${needsDetails(j) ? `<p class="note">${esc(t("seeNotice"))}</p>` : ""}
    <div class="jb">
      <button class="btn sm wa" type="button" onclick="shareJob(${j.id}, 'share')">${esc(t("shareWa"))}</button>
      <button class="btn sm ghost" type="button" onclick="shareJob(${j.id}, 'save')">${esc(t("saveImage"))}</button>
      ${contactButtons(j)}
      ${j.source_url ? `<a class="btn sm ghost" target="_blank" rel="noopener" href="${esc(j.source_url)}">${esc(t("officialNotice"))} ↗</a>` : ""}
      ${j.apply_url && !j.closed ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(j.apply_url)}">${esc(t(walk ? "moreInfo" : "applyNow"))} ↗</a>` : ""}
    </div></article>`;
}

function draw() {
  if (!JOBS) return;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = JOBS.filter((j) => (withClosed || !j.closed) && (!words.length ||
    words.every((w) => [j.title, j.org, j.location, j.qualification, j.advt_no, j.details].join(" ").toLowerCase().includes(w))));
  const count = (k) => shown.filter((j) => !k || j.kind === k).length;
  $("#tabs").innerHTML = ["", ...KINDS, ...(MARKET ? ["online"] : [])].map((k) =>
    `<button type="button" data-kind="${k}" class="${k === kind ? "active" : ""}">${esc(t(k ? "job_" + k : "allJobs"))}${k === "online" ? "" : ` (${count(k)})`}</button>`).join("");
  $("#tabs").querySelectorAll("button").forEach((b) => (b.onclick = () => { kind = b.dataset.kind; draw(); }));
  document.querySelector(".jclosed").hidden = kind === "online";
  if (kind === "online") {
    $("#asof").textContent = ""; $("#synced").textContent = "";
    if (!ON.fetched) loadOnline(true); else drawOnline();
    return;
  }
  const list = shown.filter((j) => !kind || j.kind === kind);
  $("#asof").textContent = t("jobsAsOf", { date: fmtDate(TODAY) });
  $("#synced").textContent = SYNCED ? t("jobsSynced", { time: new Date(SYNCED).toLocaleString(LANG === "gu" ? "gu-IN" : "en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) }) : "";
  $("#list").innerHTML = list.map(card).join("") ||
    `<div class="card empty">${esc(t(kind ? "noJobs_" + kind : "noJobs"))}</div>`;
}

async function load() {
  try {
    const res = await fetch("/api/public/jobs" + (withClosed ? "?closed=1" : ""));
    if (!res.ok) throw new Error();
    const data = await res.json();
    JOBS = data.jobs; TODAY = data.today; SYNCED = data.synced_at || ""; MARKET = !!data.market; CONTACT = data.contact || {};
    draw();
    const target = location.hash.match(/^#j(\d+)$/) && document.getElementById(location.hash.slice(1));
    if (target) { target.classList.add("flash"); target.scrollIntoView({ block: "center" }); }
  } catch {
    $("#list").innerHTML = `<div class="card empty">${esc(t("formsFailed"))} <button class="btn sm" type="button" onclick="load()">${esc(t("tryAgain"))}</button></div>`;
  }
}

// ---------- share one job as a picture ----------
const toastEl = $("#toast"); let toastTimer;
function toast(msg) { toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => (toastEl.hidden = true), 5000); }

function posterData(j) {
  const n = j.end_date && !j.closed ? days(j.end_date) : null;
  const tone = j.closed ? ["#e2e8f0", "#475569"] : n === 0 || (n != null && n <= 3) ? ["#fee2e2", "#b91c1c"] : n != null && n <= 7 ? ["#fef3c7", "#b45309"] : ["#e2e8f0", "#334155"];
  const kinds = { govt: ["#dbeafe", "#1d4ed8"], private: ["#ede9fe", "#6d28d9"], walkin: ["#dcfce7", "#15803d"] }[j.kind];
  const left = !j.end_date ? t("noLastDate") : j.closed ? t("closedOn", { date: fmtDate(j.end_date) }) : n === 0 ? t("lastDayToday") : t(n === 1 ? "dayLeft" : "daysLeft", { n });
  const f = (label, value, extra = {}) => (value ? { label, value: String(value), ...extra } : null);
  const walk = j.kind === "walkin";
  return {
    brand: "RUHI COMPUTER", brandSub: "Gujarat Jobs · ગુજરાત નોકરી",
    kind: t("job_" + j.kind), kindBg: kinds[0], kindFg: kinds[1], left, leftBg: tone[0], leftFg: tone[1],
    title: j.title, org: [j.org, j.location].filter(Boolean).join(" · "),
    facts: [
      f(t("posts"), j.posts != null ? j.posts : ""), f(t("ageLimit"), age(j), { max: 4 }), f(t("salary"), j.salary),
      f(t("qualification"), j.qualification, { max: 7 }), f(t("startDate"), j.start_date && fmtDate(j.start_date)),
      f(t(walk ? "interviewDate" : "lastDate"), j.end_date && fmtDate(j.end_date), { hl: true, hlBg: tone[0], hlFg: tone[1] }),
      f(t("interviewAt"), j.interview_info, { max: 4 }), f(t("contactLabel"), j.contact, { max: 3 }), f(t("feeLabel"), j.fee), f(t("advtNo"), j.advt_no),
    ].filter(Boolean),
    footLead: t("posterLead"), footUrl: location.host + "/jobs/", footPhone: CONTACT.phone ? t("posterCall", { phone: CONTACT.phone }) : "", footNote: t(j.kind === "govt" ? "posterNote" : "posterNotePrivate"),
  };
}
const shareText = (j) => [j.title, j.org, j.posts != null ? `${t("posts")}: ${j.posts}` : "", j.end_date ? `${t(j.kind === "walkin" ? "interviewDate" : "lastDate")}: ${fmtDate(j.end_date)}` : "",
  `${location.origin}/jobs/#j${j.id}`].filter(Boolean).join("\n");

async function shareJob(id, how) {
  const j = JOBS.find((x) => x.id === id); if (!j) return;
  try {
    toast(t("makingImage"));
    const blob = await drawPoster(posterData(j));
    const name = "job-" + j.id + ".png", file = new File([blob], name, { type: "image/png" });
    if (how === "share" && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text: shareText(j) });
      toastEl.hidden = true; return;
    }
    if (how === "share") { // computer: copy the picture so it can be pasted into WhatsApp Web, and open WhatsApp with the text
      let copied = false;
      try { await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]); copied = true; } catch {}
      window.open("https://wa.me/?text=" + encodeURIComponent(shareText(j)), "_blank", "noopener");
      if (copied) { toast(t("imgCopied")); return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    toast(t("imgSaved"));
  } catch (e) { if (e.name !== "AbortError") toast(t("imgFail")); else toastEl.hidden = true; }
}

// Logged-in team members get quick "add" buttons that open the admin form
fetch("/api/me", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).then((me) => {
  if (!me) return;
  const bar = document.createElement("div"); bar.className = "jadd";
  bar.innerHTML = `<b>${esc(t("addJobQuick"))}</b>` + ["walkin", "private", "govt"].map((k) => `<a class="btn sm ghost" href="/admin/#addjob-${k}">+ ${esc(t("job_" + k))}</a>`).join("");
  $(".jtools").before(bar);
}).catch(() => {});

$("#langSlot").innerHTML = langSwitchHTML();
bindLangSwitch(draw);
let onTimer;
$("#q").oninput = (e) => { query = e.target.value; if (kind === "online") { clearTimeout(onTimer); onTimer = setTimeout(() => loadOnline(true), 600); } else draw(); };
$("#closed").onchange = (e) => { withClosed = e.target.checked; load(); };
load();
