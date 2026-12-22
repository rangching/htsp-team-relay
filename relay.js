// ============================================================
//  接力示範模型：職務、6 段、6 次交接、3 種掉棒、一圈天數
//  全部是虛構的教學示意，不是任何醫院的實際流程。首頁關係圖、筆記表格、模擬器共用這一份。
//  數字由 labs_src/test_relay.js 逐筆和示範數字的來源程式比對。
// ============================================================
(function (root) {
"use strict";
const ROLES = {
  community: { name: "社區專員", abbr: "社區", color: "#0B7A6B", unit: "u02", q: "民眾真正需要什麼？", gist: "在現場聽需求、做衛教、看健康數據，連結醫院、診所、衛生所與長照機構。" },
  it: { name: "資訊工程師", abbr: "資訊", color: "#1F5FA8", unit: "u03", q: "資料可信嗎？系統撐得住嗎？", gist: "把紀錄整理成看得懂的現況，測試系統、讓不同系統能交換資料，並留意資安。" },
  secretary: { name: "執行祕書", abbr: "祕書", color: "#6B4E9B", unit: "u04", q: "目標達成了嗎？下一步誰做？", gist: "盯品質與進度，把討論變成決議，讓每件事都有人接。" },
  procurement: { name: "採購專員", abbr: "採購", color: "#A55400", unit: "u05", q: "買對了嗎？合規嗎？", gist: "向廠商詢價、議價，確認規格、審閱合約，管到貨、驗收，以及用單據結案（核銷）。" }
};
const SEGMENTS = [
  { id: "S1", role: "community", what: "記下現場需求", days: 3, pdca: "P" },
  { id: "S2", role: "it", what: "整理成看得懂的現況", days: 5, pdca: "P" },
  { id: "S3", role: "secretary", what: "決定要不要改、誰來做", days: 2, pdca: "P" },
  { id: "S4", role: "procurement", what: "詢價、簽約、到貨", days: 10, pdca: "D" },
  { id: "S5", role: "it", what: "安裝與測試", days: 5, pdca: "D" },
  { id: "S6", role: "community", what: "現場使用並回報", days: 2, pdca: "C" }
];
const HANDOFFS = [
  { id: "H1", from: "community", to: "it", short: "需求與缺漏", item: "需求說明、欄位清單、缺漏筆數（不含姓名電話）" },
  { id: "H2", from: "it", to: "secretary", short: "現況與做法", item: "現況圖、可行做法、技術規格草案" },
  { id: "H3", from: "secretary", to: "procurement", short: "決議與規格", item: "決議、核准需求、確認過的技術規格" },
  { id: "H4", from: "procurement", to: "it", short: "設備與驗收條件", item: "到貨設備、合約的驗收條件" },
  { id: "H5", from: "it", to: "community", short: "工具與說明", item: "測試通過的工具、操作說明" },
  { id: "H6", from: "community", to: "secretary", short: "回饋與數字", item: "使用回饋、新一次活動的數字" }
];
// H5 的副本：不算一次交接，不影響天數
const COPY = { id: "H5", copy: true, from: "it", to: "procurement", short: "測試結果", item: "測試結果（第 5 次交接時同時給一份，讓採購專員完成驗收紀錄）" };
const HANDOFF_DAYS = 1;
const DEFECTS = {
  missing_field: { at: "H1", days: 4, name: "紀錄缺欄位", fix: "交接前用同一張欄位清單自我檢查。" },
  unclear_spec: { at: "H3", days: 8, name: "規格沒說清楚", fix: "需求、規格、驗收方式寫在同一張紙上，採購與資訊一起讀過。" },
  no_acceptance_owner: { at: "H4", days: 5, name: "驗收沒人認", fix: "簽約前就寫好誰測、測什麼、多久內回覆。" }
};
const r1 = x => Math.round(x * 10 + 1e-9) / 10;
// defects：掉棒代號；delay：每次交接多拖幾天（0–5）；speedup：每一段加快的比例
function lap(defects = [], delay = 0, speedup = 0) {
  const work = SEGMENTS.reduce((a, s) => a + s.days, 0) * (1 - speedup), handoff = SEGMENTS.length * (HANDOFF_DAYS + delay);
  const hit = Object.keys(DEFECTS).filter(k => defects.includes(k)), rework = hit.reduce((a, k) => a + DEFECTS[k].days, 0);
  return { work: r1(work), handoff, rework, total: r1(work + handoff + rework), dropped_at: hit.map(k => DEFECTS[k].at) };
}
// 依序展開：段落 → 交接 →（掉棒時）補件
function steps(defects = [], delay = 0, speedup = 0) {
  return SEGMENTS.flatMap((s, i) => {
    const h = HANDOFFS[i], d = Object.keys(DEFECTS).find(k => DEFECTS[k].at === h.id && defects.includes(k));
    return [{ kind: "work", ...s, days: r1(s.days * (1 - speedup)) }, { kind: "handoff", ...h, days: HANDOFF_DAYS + delay }, ...(d ? [{ kind: "rework", id: h.id, from: h.from, to: h.to, name: DEFECTS[d].name, fix: DEFECTS[d].fix, days: DEFECTS[d].days }] : [])];
  });
}
const api = { ROLES, SEGMENTS, HANDOFFS, COPY, HANDOFF_DAYS, DEFECTS, lap, steps };
if (typeof module === "object" && module.exports) module.exports = api; else root.RELAY = api;
})(typeof window === "object" ? window : this);
