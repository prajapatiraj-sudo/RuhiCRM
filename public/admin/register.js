// Daily income register view. Uses the helpers of admin/index.html (api, t, esc, today, rupees, isAdmin...).
const regStart = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); // today in IST (this file loads before the page script)
let regMode = "day", regDate = regStart, regMonth = regStart.slice(0, 7), regRows = [], regCats = [];
let regLast = { day: regStart, category: "", mode: "cash" }; // kept between entries so the next one is quick

const regSum = (rows) => rows.reduce((s, r) => ((s[r.mode] += r.amount), (s.total += r.amount), s), { cash: 0, online: 0, total: 0 });
const regGroup = (rows, key) => rows.reduce((g, r) => ((g[r[key]] ||= []).push(r), g), {});
const regPeriod = () => (regMode === "day" ? fmtDate(regDate) : new Date(regMonth + "-01").toLocaleDateString(LANG === "gu" ? "gu-IN" : "en-IN", { month: "long", year: "numeric" }));

async function registerView(m) {
  const range = regMode === "day" ? { from: regDate, to: regDate } : { from: regMonth + "-01", to: regMonth + "-31" };
  [regCats, regRows] = await Promise.all([api("register/categories"), api("register?" + new URLSearchParams(range))]);
  if (regLast.category !== "+" && !regCats.some((c) => c.name === regLast.category)) regLast.category = "";
  const sum = regSum(regRows);
  const box = (n, label) => `<div class="stat"><div class="ic" style="background:var(--ok-soft);color:var(--ok)">₹</div><div><b class="money">${rupees(n)}</b><span>${label}</span></div></div>`;
  const cell = (r, mode) => (r.mode === mode ? rupees(r.amount) : `<span class="muted">—</span>`);

  m.innerHTML = `<form id="regf" class="card noprint">
      <div class="grid2">
        <div><label>${t("regDate")}</label><input type="date" name="day" required max="${today()}" value="${regLast.day}"></div>
        <div><label>${t("regType")}</label><select name="category" required><option value="">${t("regChoose")}</option>
          ${regCats.map((c) => `<option ${c.name === regLast.category ? "selected" : ""}>${esc(c.name)}</option>`).join("")}
          <option value="+" ${regLast.category === "+" ? "selected" : ""}>＋ ${t("regNewType")}</option></select></div>
        <div id="regNew" hidden><label>${t("regNewName")}</label><input name="custom" maxlength="60"></div>
        <div><label>${t("regAmount")}</label><input name="amount" type="number" min="1" step="1" inputmode="numeric" required></div>
        <div><label>${t("regPayment")}</label><div class="row">
          ${["cash", "online"].map((k) => `<label class="check"><input type="radio" name="mode" value="${k}" ${regLast.mode === k ? "checked" : ""}> ${t("reg_" + k)}</label>`).join("")}</div></div>
      </div>
      <div class="err" id="ferr"></div>
      <div class="actions"><span class="muted small" id="regOk"></span><button class="btn">${t("regSubmit")}</button></div></form>

    <div class="row noprint" style="margin-bottom:12px">
      ${pills([["day", t("attDay")], ["month", t("attMonth")]], regMode, "regMode")}
      ${regMode === "month" ? `<input type="month" style="width:auto" value="${regMonth}" onchange="regMonth=this.value||regMonth;render()">`
        : `<input type="date" style="width:auto" value="${regDate}" onchange="regDate=this.value||regDate;render()">`}
      <span class="grow"></span>
      ${isAdmin() ? `<button class="btn wa sm" onclick="regShare()" ${regRows.length ? "" : "disabled"}>${icon("whatsapp", "sm")} ${t("regShare")}</button>
        <button class="btn ghost sm" onclick="window.print()" ${regRows.length ? "" : "disabled"}>${icon("printer", "sm")} ${t("regPrint")}</button>` : ""}
    </div>

    <h3 class="printonly">${esc(t("shop"))} — ${esc(t("dailyIncome"))} — ${esc(regPeriod())}</h3>
    <div class="stats">${box(sum.cash, t("reg_cash"))}${box(sum.online, t("reg_online"))}${box(sum.total, t("total"))}</div>
    ${isAdmin() ? "" : `<p class="muted small noprint">${t("regOwnOnly")}</p>`}
    <div class="card">${regRows.length ? `<div class="tblwrap"><table class="tbl reg"><thead><tr><th>${t("regType")}</th>
        <th class="num">${t("reg_cash")}</th><th class="num">${t("reg_online")}</th>${isAdmin() ? `<th class="noprint"></th>` : ""}</tr></thead>
      ${Object.entries(regGroup(regRows, "day")).reverse().map(([day, rows]) => {
        const s = regSum(rows);
        return `<tbody><tr class="dayrow"><td colspan="4"><b>${fmtDate(day)}</b></td></tr>
          ${rows.map((r) => `<tr><td>${esc(r.category)}<div class="muted small noprint">${esc(r.by_name || "—")} · ${fmtTime(r.created_at)}</div></td>
            <td class="num money">${cell(r, "cash")}</td><td class="num money">${cell(r, "online")}</td>
            ${isAdmin() ? `<td class="num noprint"><button class="iconbtn" title="${esc(t("delete"))}" onclick="regDelete(${r.id})">${icon("trash", "sm")}</button></td>` : ""}</tr>`).join("")}
          <tr class="dayrow"><td><b>${t("total")}: ${rupees(s.total)}</b></td><td class="num money"><b>${rupees(s.cash)}</b></td><td class="num money"><b>${rupees(s.online)}</b></td>${isAdmin() ? `<td class="noprint"></td>` : ""}</tr></tbody>`;
      }).join("")}
      </table></div>` : emptyBox("file")}</div>
    ${isAdmin() ? `<details class="card noprint"><summary>${t("regTypes")}</summary><div class="row" style="margin-top:10px">
      ${regCats.map((c) => `<button type="button" class="btn ghost sm" onclick="regDeleteCat(${c.id})">${esc(c.name)} ${icon("x", "sm")}</button>`).join("")}</div></details>` : ""}`;

  const f = $("#regf");
  const syncNew = () => { const custom = f.category.value === "+"; $("#regNew").hidden = !custom; f.custom.required = custom; };
  f.category.onchange = () => { syncNew(); (f.category.value === "+" ? f.custom : f.amount).focus(); };
  syncNew();
  f.onsubmit = async (ev) => {
    ev.preventDefault();
    const btn = f.querySelector(".actions .btn"); btn.disabled = true; $("#ferr").textContent = ""; // no double entries
    const b = { day: f.day.value, category: f.category.value === "+" ? f.custom.value : f.category.value, amount: f.amount.value, mode: f.mode.value };
    try {
      const row = await api("register", { method: "POST", body: b });
      regLast = { day: row.day, category: row.category, mode: row.mode };
      regDate = row.day; regMonth = row.day.slice(0, 7);
      await render();
      $("#regOk").textContent = `${t("saved")} ${row.category} ${rupees(row.amount)}`;
      $("#regf").amount.focus();
    } catch (err) { $("#ferr").textContent = err.message; btn.disabled = false; }
  };
}

// WhatsApp summary (admin): one day is listed category-wise, a month day-wise
function regShare() {
  const line = (name, s) => `${name}: ${rupees(s.total)} (${t("reg_cash")} ${rupees(s.cash)}, ${t("reg_online")} ${rupees(s.online)})`;
  const groups = Object.entries(regGroup(regRows, regMode === "day" ? "category" : "day"));
  const text = [`*${t("shop")} — ${t("dailyIncome")}*`, regPeriod(), "",
    ...groups.map(([k, rows]) => line(regMode === "day" ? k : fmtDate(k), regSum(rows))), "", `*${line(t("total"), regSum(regRows))}*`].join("\n");
  window.open(waLink("", text), "_blank", "noopener");
}
async function regDelete(id) { if (!confirm(t("confirmDelete"))) return; await api("register/" + id, { method: "DELETE" }); render(); }
async function regDeleteCat(id) { if (!confirm(t("regRemoveType"))) return; await api("register/categories/" + id, { method: "DELETE" }); render(); }
