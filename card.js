// 交接卡：填寫、檢查缺漏、列印。資料只寫入這台裝置瀏覽器的 localStorage；本檔沒有任何對外連線。
(function () {
"use strict";
const KEY = "htsp-team-relay-card-v1", MAX = 300;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ROLES = ["社區專員", "資訊工程師", "執行祕書", "採購專員", "主持人／院方主管", "其他支援單位"];
const F = [
  { k: "name", t: "棒子名稱", ph: "這件要解決的事，例如：B-02 衛教單張版本不一致" },
  { k: "from", t: "交出的人（職務）", o: ROLES }, { k: "to", t: "接手的人（職務）", o: ROLES },
  { k: "item", t: "交付物", ph: "要交出去的東西", area: 1 },
  { k: "format", t: "格式", ph: "檔案類型、份數、哪些資料不放" }, { k: "due", t: "期限", ph: "例如：週五下班前" },
  { k: "who", t: "確認人（職務）", o: ROLES }, { k: "how", t: "確認方式", ph: "怎樣算收到，例如：回覆「收到，欄位齊全」" },
  { k: "open", t: "還沒解決的事", ph: "還有什麼要等人決定？沒有就寫「無」", area: 1 }
];
const DEMO = { name: "B-01 紙本登記，追蹤名單漏人", from: "社區專員", to: "資訊工程師", item: "欄位清單與缺漏筆數", format: "試算表 1 份，不含姓名電話", due: "週五下班前", who: "資訊工程師", how: "回覆「收到，欄位齊全」", open: "聯絡欄要不要必填？" };
// 只擋得到明顯樣式，不能代替人工判斷
const PII = [
  ["身分證或居留證號", /(^|[^A-Za-z0-9])[A-Za-z][- ]?[1289](\d{8}|\d{2}[ -]\d{3}[ -]\d{3})(?!\d)/], ["手機號碼", /(^|[^\d.])(\+?886[ -]?|0)9\d{2}[ .-]?(\d{3}[ .-]?\d{3}|\d{2}[ .-]?\d{4})(?!\d)/],
  ["市話號碼", /(^|[^\d.])(\(0[2-8]\d?\)|0[2-8]\d?[ -])[ -]?\d{3,4}[ -]?\d{4}(?!\d)/], ["病歷號", /病歷號碼?\s*(為|是|[:：#])?\s*[A-Za-z]?\d[\d-]{3}|病歷\s*[A-Za-z]?\d{6}/], ["電子郵件", /[\w.+-]+@[\w-]+(\.[\w-]+)*\.[A-Za-z]{2,}/]
];
const half = t => String(t ?? "").replace(/[\uFF08\uFF09\uFF0B\uFF0D\uFF0E\uFF10-\uFF19\uFF20-\uFF3A\uFF41-\uFF5A]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
const pii = t => { const s = half(t); return (PII.find(p => p[1].test(s)) || [""])[0]; };
let D = {}, box = null, canSave = true;
function load() { let x = null; try { x = JSON.parse(localStorage.getItem(KEY)); } catch (e) { x = null; } const o = {}; for (const f of F) { const v = x && typeof x === "object" && typeof x[f.k] === "string" ? x[f.k].slice(0, MAX) : ""; o[f.k] = f.o && !f.o.includes(v) ? "" : pii(v) ? "" : v; } return o; }
function save() { const o = {}; for (const f of F) o[f.k] = pii(D[f.k]) ? "" : D[f.k]; try { localStorage.setItem(KEY, JSON.stringify(o)); canSave = true; } catch (e) { canSave = false; } }
const field = f => `<div class="cf${f.area ? " wide" : ""}"${f.k === "name" ? ' data-first' : ""}><label for="c-${f.k}">${f.t}</label>${f.o
  ? `<select id="c-${f.k}" data-c="${f.k}"><option value="">請選擇</option>${f.o.map(o => `<option${D[f.k] === o ? " selected" : ""}>${o}</option>`).join("")}</select>`
  : f.area ? `<textarea id="c-${f.k}" data-c="${f.k}" rows="2" maxlength="${MAX}" placeholder="${esc(f.ph)}" aria-describedby="e-${f.k}">${esc(D[f.k])}</textarea>`
  : `<input id="c-${f.k}" data-c="${f.k}" type="text" autocomplete="off" maxlength="${MAX}" placeholder="${esc(f.ph)}" aria-describedby="e-${f.k}" value="${esc(D[f.k])}">`}<p class="ce" id="e-${f.k}" hidden></p></div>`;
const hits = () => F.filter(f => pii(D[f.k]));
function status() {
  const miss = F.filter(f => !String(D[f.k]).trim()), bad = hits(), el = box.querySelector("#cardSay"), m = [];
  for (const f of F) { const e = box.querySelector("#e-" + f.k), i = box.querySelector("#c-" + f.k), p = pii(D[f.k]); e.hidden = !p; e.textContent = p ? `這裡看起來有${p}。請刪掉，這一格不會存下，也不能列印。` : ""; p ? i.setAttribute("aria-invalid", "true") : i.removeAttribute("aria-invalid"); }
  if (bad.length) m.push(`先刪掉疑似個人資料的內容：${bad.map(f => f.t).join("、")}。`);
  else if (miss.length === F.length) m.push("還沒開始填。可以先載入示範看看。");
  else if (miss.length) m.push(`還有 ${miss.length} 格沒填：${miss.map(f => f.t).join("、")}。空著的格子，就是最容易掉棒的地方。`);
  else m.push("每一格都填好了。列印出來，和接手的人一起讀一遍。");
  if (D.from && D.from === D.to) m.push("交出和接手是同一種職務，確認一下是不是選錯了。");
  if (D.who && D.to && D.who !== D.to) m.push("通常由接手的人確認；如果是別人確認，記得也讓接手的人知道。");
  if (!canSave) m.push("這個瀏覽器現在不能儲存，離開前請先列印。");
  const t = m.join(""); if (el.textContent !== t) el.textContent = t; el.classList.toggle("ok", !miss.length && !bad.length); el.classList.toggle("bad", !!bad.length);
}
const paper = d => `<h1>交接卡</h1><table>${[["棒子名稱", d.name], ["交出的人（職務）", d.from], ["接手的人（職務）", d.to], ["交付物", d.item], ["格式", d.format], ["期限", d.due], ["確認人與確認方式", [d.who, d.how].filter(x => String(x || "").trim()).join("：")], ["還沒解決的事", d.open]].map(r => `<tr><th scope="row">${r[0]}</th><td>${esc(r[1])}</td></tr>`).join("")}</table>
  <p class="sig">接手人確認：□ 內容齊全　□ 需要補件：＿＿＿＿＿＿＿＿＿＿＿＿　日期：＿＿＿＿＿＿</p><p class="pfoot">教學示意，非院方實際流程或正式表單。個人自學整理，非營新醫院官方網站。不可填寫病人或民眾的個人資料。</p>`;
let blank = false;
function build() {
  let a = document.getElementById("printArea"); if (!a) { a = document.createElement("div"); a.id = "printArea"; document.body.appendChild(a); }
  a.innerHTML = blank ? paper({}) : hits().length ? "<h1>交接卡</h1><p>內容看起來有個人資料，請先刪掉再列印。</p>" : paper(D);
}
const clear = () => document.getElementById("printArea")?.replaceChildren();
const active = () => box && document.body.contains(box);
function view(app) {
  D = load();
  app.innerHTML = `<div class="crumb"><a href="#home">首頁</a> / 交接卡</div>
  <section class="cardpage"><h1>交接卡：把棒子交清楚</h1>
  <p class="lead2">挑一件正在等別人、或別人正在等你的事，把下面每一格填滿，再和接手的人一起讀一遍。</p>
  <p class="notice" role="note"><b>不可輸入病人或民眾的資料。</b>姓名、電話、身分證號、病歷號都不要寫，人員只寫職務。內容只存在這台裝置的瀏覽器，不會上傳。</p>
  <form class="clip" onsubmit="return false" autocomplete="off"><div class="clip-in">${F.map(field).join("")}</div><p class="cardsay" id="cardSay" role="status"></p></form>
  <div class="cbar"><button type="button" class="btn primary" data-k="print">列印這張卡</button><button type="button" class="btn" data-k="blank">列印空白卡</button><button type="button" class="btn" data-k="demo">載入示範</button><button type="button" class="btn ghost" data-k="clear">清空</button></div>
  <p class="dim">教學示意，非院方實際流程或正式表單。示範內容是虛構的。</p></section>`;
  box = app.querySelector(".cardpage"); status();
  box.addEventListener("input", e => { const k = e.target.dataset.c; if (!k) return; D[k] = e.target.value; save(); status(); });
  const filled = () => F.some(f => String(D[f.k]).trim()) && F.some(f => D[f.k] !== DEMO[f.k]);
  const redraw = d => { D = { ...d }; for (const f of F) box.querySelector("#c-" + f.k).value = D[f.k] || ""; save(); status(); };
  box.addEventListener("click", e => {
    const b = e.target.closest("[data-k]"); if (!b) return;
    if (b.dataset.k === "demo") { if (!filled() || confirm("載入示範會蓋掉你填的內容，確定嗎？")) redraw(DEMO); }
    else if (b.dataset.k === "clear") { if (!filled() || confirm("確定要清空這張卡嗎？清空後無法復原。")) redraw(Object.fromEntries(F.map(f => [f.k, ""]))); }
    else if (b.dataset.k === "blank") { blank = true; build(); window.print(); }   // 部分手機較晚才觸發 beforeprint，所以等 afterprint 才還原
    else { const h = hits(); if (h.length) { box.querySelector("#c-" + h[0].k).focus(); return; } blank = false; build(); window.print(); }
  });
}
window.addEventListener("afterprint", () => { blank = false; });
window.addEventListener("beforeprint", () => { if (active()) build(); });
window.addEventListener("hashchange", () => { blank = false; clear(); });   // 換頁就清掉列印稿，避免在別頁印出舊卡片
window.CARD = { view, pii };
})();
