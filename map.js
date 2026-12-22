// 首頁互動關係圖：點一個職務，亮起它收到和交出的東西；「跑一圈」看棒子走完 6 次交接。資料在 relay.js
(function () {
"use strict";
const R = window.RELAY; if (!R) return;
const NS = "http://www.w3.org/2000/svg", ORDER = ["community", "it", "procurement", "secretary"];
const ICON = {
  community: '<path d="M4 11 12 4l8 7v9H4z"/><path d="M12 17.2c-2.6-1.7-3.6-2.9-3.6-4.2a1.8 1.8 0 0 1 3.6-.5 1.8 1.8 0 0 1 3.6.5c0 1.3-1 2.5-3.6 4.2z"/>',
  it: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M6 10.5h3l1.5-3 2.5 5 1.5-2H18M9 20h6M12 16v4"/>',
  secretary: '<rect x="5" y="4.5" width="14" height="16" rx="1.5"/><path d="M9 4.5V3h6v3H9zM8.5 13l2.5 2.5 4.5-5"/>',
  procurement: '<path d="M3.5 8 12 3.5 20.5 8v8.5L12 21l-8.5-4.5z"/><path d="M3.5 8 12 12.5 20.5 8M12 12.5V21M7.8 5.8l8.5 4.5"/>'
};
const icon = r => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[r]}</svg>`;
const EDGES = [...R.HANDOFFS, R.COPY], no = h => h.id.slice(1);
const li = (h, who, verb) => `<li style="--c:${R.ROLES[h.from].color}"><span class="hn">${no(h)}</span><span><b>${h.item}</b><span class="dim">${verb}${R.ROLES[who].name}</span></span></li>`;

const html = label => `<div class="map" id="relayMap" role="group" aria-label="${label}">
  <div class="map-stage"><p class="map-hint">點一個職務，<br>看它收到什麼、交出什麼。</p><svg class="map-svg" aria-hidden="true"></svg>
    ${ORDER.map(r => `<button type="button" class="node" data-role="${r}" aria-pressed="false" aria-controls="mapSay" style="--c:${R.ROLES[r].color}">${icon(r)}<b>${R.ROLES[r].name}</b></button>`).join("")}
    <span class="baton" hidden aria-hidden="true"></span></div>
  <div class="map-side"><div id="mapSay" aria-live="polite"></div></div>
  <div class="map-bar"><button type="button" class="btn" id="mapRun">跑一圈</button><span class="dim lg">線的顏色代表交出的人，數字是第幾次交接。</span><span class="sm" id="mapSum" aria-hidden="true">點一個職務，看它收到什麼、交出什麼。</span></div>
</div>`;

let timer = 0, raf = 0;
const stopAll = () => { clearTimeout(timer); cancelAnimationFrame(raf); timer = raf = 0; };
function start() {
  stopAll();
  const map = document.getElementById("relayMap"); if (!map) return;
  const stage = map.querySelector(".map-stage"), svg = map.querySelector(".map-svg"), baton = map.querySelector(".baton"), say = document.getElementById("mapSay"), run = document.getElementById("mapRun");
  const node = r => map.querySelector(`[data-role="${r}"]`), pts = {};
  let sel = "community", running = false, last = [];
  const sum = t => { document.getElementById("mapSum").textContent = t; };   // 手機：完整說明在圖下方，圖上方先給一行摘要

  function layout() {
    if (!document.body.contains(map)) { removeEventListener("resize", layout); return; }
    const W = stage.clientWidth, H = stage.clientHeight, small = W < 560, nw = node("it").offsetWidth, nh = node("it").offsetHeight;
    const P = { community: [nw / 2 + 2, H / 2], it: [W / 2, nh / 2 + 2], procurement: [W - nw / 2 - 2, H / 2], secretary: [W / 2, H - nh / 2 - 2] };
    for (const r in P) node(r).style.transform = `translate(${Math.round(P[r][0] - nw / 2)}px,${Math.round(P[r][1] - nh / 2)}px)`;
    const off = small ? 20 : 34, inside = (q, c, pad) => Math.abs(q[0] - c[0]) < nw / 2 + pad && Math.abs(q[1] - c[1]) < nh / 2 + pad;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.replaceChildren();
    for (const h of EDGES) {
      const a = P[h.from], b = P[h.to], twin = EDGES.some(o => o !== h && o.from === h.to && o.to === h.from);
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), k = twin ? off * 2 : 0;   // 對向的兩條線各偏一側
      const c = [(a[0] + b[0]) / 2 + dy / len * k, (a[1] + b[1]) / 2 - dx / len * k], q = [];
      for (let i = 0; i <= 60; i++) { const t = i / 60, u = 1 - t, z = [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; if (!inside(z, a, 3) && !inside(z, b, 9)) q.push(z); }
      const key = h.id + (h.copy ? "c" : ""); pts[key] = q;
      const e = q[q.length - 1], f = q[q.length - 4] || q[0], th = Math.atan2(e[1] - f[1], e[0] - f[0]), hd = s => `${e[0] - 11 * Math.cos(th + s)} ${e[1] - 11 * Math.sin(th + s)}`;
      const g = document.createElementNS(NS, "g"); g.dataset.edge = key; g.dataset.from = h.from; g.dataset.to = h.to; g.style.setProperty("--c", R.ROLES[h.from].color); if (h.copy) g.classList.add("copy");
      const m = q[Math.floor(q.length / 2)], tw = h.short.length * 14 + 42;
      g.innerHTML = `<path class="ln" d="M${q.map(z => z.map(v => v.toFixed(1)).join(" ")).join("L")}"/><path class="hd" d="M${hd(.5)}L${e[0]} ${e[1]}L${hd(-.5)}"/>` + (small
        ? `<circle class="pl" cx="${m[0]}" cy="${m[1]}" r="12"/><text class="pn" x="${m[0]}" y="${m[1] + 5}" text-anchor="middle">${no(h)}</text>`
        : `<rect class="pl" x="${m[0] - tw / 2}" y="${m[1] - 14}" width="${tw}" height="28" rx="14"/><text class="pt" x="${m[0]}" y="${m[1] + 5}" text-anchor="middle"><tspan class="pn">${no(h)}</tspan>　${h.short}</text>`);
      svg.appendChild(g);
    }
    paint(...(running ? last : []));
  }
  function paint(edge, hold) {
    last = [edge, hold];   // 沒有參數：依選取的職務；跑一圈時：只亮目前這一段
    for (const g of svg.children) g.classList.toggle("on", running ? g.dataset.edge === edge : g.dataset.from === sel || g.dataset.to === sel);
    for (const r of ORDER) { const n = node(r), on = running ? r === hold : r === sel; n.classList.toggle("on", on); n.setAttribute("aria-pressed", String(!running && r === sel)); }
    [...svg.children].filter(g => g.classList.contains("on")).forEach(g => svg.appendChild(g));   // 亮起的線畫在最上層
  }
  function panel() {
    const x = R.ROLES[sel], inn = EDGES.filter(h => h.to === sel), out = EDGES.filter(h => h.from === sel);
    say.innerHTML = `<h2 style="color:${x.color}">${x.name}</h2><p class="mq">${x.q}</p><p>${x.gist}</p>
      <h3>收到</h3><ul class="hl">${inn.map(h => li(h, h.from, "來自")).join("")}</ul><h3>交出</h3><ul class="hl">${out.map(h => li(h, h.to, "交給")).join("")}</ul>
      <p><a href="#${x.unit}/notes">讀${x.name}的筆記</a></p>`;
  }
  const put = z => { baton.style.transform = `translate(${z[0] - 13}px,${z[1] - 6}px) rotate(-28deg)`; };
  const pick = r => { if (running) end(); sel = r; paint(); panel(); const ls = a => a.map(h => `${no(h)} ${h.short}`).join("、"); sum(`${R.ROLES[r].name}：收到 ${ls(EDGES.filter(h => h.to === r))}；交出 ${ls(EDGES.filter(h => h.from === r))}`); };
  function end(done) {
    stopAll(); running = false; baton.hidden = true; run.textContent = "跑一圈"; say.setAttribute("aria-live", "polite"); paint(); sum(done ? "一圈跑完了。點一個職務，看它收到什麼、交出什麼。" : "點一個職務，看它收到什麼、交出什麼。"); if (!done) panel();
  }
  function go() {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let i = 0;
    running = true; run.textContent = "停止"; say.setAttribute("aria-live", "off"); baton.hidden = false;
    const seg = () => {
      if (!document.body.contains(map)) return stopAll();
      if (i === 6) {
        const s = `<h2>一圈跑完了</h2><p class="mq">數字真的變好了嗎？</p><p>執行祕書比對前後數字：有效，就寫成標準做法；沒有效，就帶著新的問題開下一圈。</p><p>四個人跑 6 段：社區專員和資訊工程師各跑 2 段，執行祕書和採購專員各跑 1 段。</p><p><a href="#u06/lab">到模擬器看看，掉棒會多花幾天</a></p>`;
        sel = "secretary"; end(true); say.innerHTML = s; return;
      }
      const s = R.SEGMENTS[i], h = R.HANDOFFS[i], q = pts[h.id]; paint("", s.role); put([q[0][0], q[0][1]]); sum(`第 ${i + 1} 段：${R.ROLES[s.role].name}，${s.what}`);
      say.innerHTML = `<h2 style="color:${R.ROLES[s.role].color}">第 ${i + 1} 段：${R.ROLES[s.role].name}</h2><p class="mq">${s.what}</p>`;
      timer = setTimeout(() => {
        const q = pts[h.id]; paint(h.id, s.role); sum(`第 ${i + 1} 次交接：${h.short}，交給${R.ROLES[h.to].name}`);
        say.innerHTML += `<h3>第 ${i + 1} 次交接，交給${R.ROLES[h.to].name}</h3><p>${h.item}</p><p><b>由${R.ROLES[h.to].name}確認「收到，內容齊全」。</b></p>`;
        const t0 = performance.now(), D = calm ? 1 : 1100, next = () => { i++; timer = setTimeout(seg, calm ? 2400 : 900); };
        const mv = t => { if (!running) return; const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); put(q[Math.round(Math.max(0, e) * (q.length - 1))]); k < 1 ? raf = requestAnimationFrame(mv) : next(); };
        raf = requestAnimationFrame(mv);
      }, calm ? 1200 : 1000);
    };
    seg();
  }
  const NEAR = { community: { ArrowRight: "it", ArrowUp: "it", ArrowDown: "secretary" }, it: { ArrowLeft: "community", ArrowRight: "procurement", ArrowDown: "secretary" }, procurement: { ArrowLeft: "it", ArrowUp: "it", ArrowDown: "secretary" }, secretary: { ArrowLeft: "community", ArrowRight: "procurement", ArrowUp: "it" } };
  stage.addEventListener("click", e => { const n = e.target.closest(".node"); if (n) pick(n.dataset.role); });
  stage.addEventListener("keydown", e => { const n = e.target.closest(".node"), to = n && NEAR[n.dataset.role][e.key]; if (to) { e.preventDefault(); node(to).focus(); pick(to); } });
  run.addEventListener("click", () => running ? end() : go());
  addEventListener("resize", layout); layout(); panel();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => document.body.contains(map) && layout());
}
window.RELAY_MAP = { html, start, icon };
window.addEventListener("hashchange", stopAll);
})();
