// Gujarat job board: government, private and walk-in vacancies, no login
const KINDS = ["govt", "private", "walkin"];
const $ = (s) => document.querySelector(s);
let JOBS = null, TODAY = "", kind = "", query = "", withClosed = false;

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

function card(j) {
  const walk = j.kind === "walkin";
  return `<article class="job ${j.closed ? "closed" : ""}">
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
      ${fact(t("qualification"), j.qualification, true)}
    </dl>
    ${j.details ? `<p class="note">${esc(j.details)}</p>` : ""}
    <div class="jb">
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
  $("#tabs").innerHTML = ["", ...KINDS].map((k) =>
    `<button type="button" data-kind="${k}" class="${k === kind ? "active" : ""}">${esc(t(k ? "job_" + k : "allJobs"))} (${count(k)})</button>`).join("");
  $("#tabs").querySelectorAll("button").forEach((b) => (b.onclick = () => { kind = b.dataset.kind; draw(); }));
  const list = shown.filter((j) => !kind || j.kind === kind);
  $("#asof").textContent = t("jobsAsOf", { date: fmtDate(TODAY) });
  $("#list").innerHTML = list.map(card).join("") ||
    `<div class="card empty">${esc(t(kind ? "noJobs_" + kind : "noJobs"))}</div>`;
}

async function load() {
  try {
    const res = await fetch("/api/public/jobs" + (withClosed ? "?closed=1" : ""));
    if (!res.ok) throw new Error();
    const data = await res.json();
    JOBS = data.jobs; TODAY = data.today;
    draw();
  } catch {
    $("#list").innerHTML = `<div class="card empty">${esc(t("formsFailed"))} <button class="btn sm" type="button" onclick="load()">${esc(t("tryAgain"))}</button></div>`;
  }
}

$("#langSlot").innerHTML = langSwitchHTML();
bindLangSwitch(draw);
$("#q").oninput = (e) => { query = e.target.value; draw(); };
$("#closed").onchange = (e) => { withClosed = e.target.checked; load(); };
load();
