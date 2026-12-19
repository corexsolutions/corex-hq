/* COREX GLOBAL COMMAND CENTER — غرفة القيادة والسيطرة المركزية
   A dedicated room on the HQ map with a full digital operations wall.
   Data: CX-01 (read-only Odoo metrics, device-key gated), HQ Tasks registry, HQ staff (STAFF/DEPTS from the page),
   HQ decision webhook (approve / reject / info / revise / defer).
   No business figures are embedded in this public file. Anything a backend does not return is "غير متاح" — never zero.
   Supersedes ops.js (Live Operations Room). */
(function () {
  const TASKS = "https://corex.app.n8n.cloud/webhook/hq-nd6gRyhyMRCI-tasks";
  const METRICS = "https://corex.app.n8n.cloud/webhook/cx01-metrics-review";
  const DECIDE = "https://corex.app.n8n.cloud/webhook/hq-decide-web";
  const REFRESH_MS = 43200000, ROTATE_MS = 45000, IDLE_MS = 120000;
  const RUN_HOURS = [1, 3, 6, 9, 12, 15, 17, 19, 21, 23]; // Hossam orchestration (Riyadh, minute 17) — 24/7 policy 30/11
  const WIN = { from: 17, to: 3 };
  const G = (n) => { try { return eval(n); } catch (e) { return undefined; } }; // page globals (const STAFF / DEPTS / HQK)
  const STAFFL = () => G("STAFF") || [];
  const DEPTL = () => (G("DEPTS") || []).filter(d => !["owner", "lobby", "lounge"].includes(d.id));
  const EXTRA = { yousef: ["شريف", "sales"], reem: ["ياسمين", "sales"] };
  const NAME = (id) => { const p = STAFFL().find(x => x.id === id); return p ? p.name : (EXTRA[id] ? EXTRA[id][0] : (id || "—")); };
  const DEPT = (id) => { const p = STAFFL().find(x => x.id === id); return p ? p.dept : (EXTRA[id] ? EXTRA[id][1] : ""); };
  const DNAME = (d) => { const x = (G("DEPTS") || []).find(y => y.id === d); return x ? x.name : d; };
  // Real employees ↔ departments (from the CoreX team roster). Matched against Odoo activity users by name.
  const HUMANS = { sales: /مرشد|morshed|وسام|wesam|wessam|أسماء|اسماء|asmaa/i, impl: /محمود|mahmoud|عمرو|amr|مصطفى|mostafa|ماجي|magy/i, mgmt: /أحمد شوقي|ahmed shaw|ahmed moh/i };
  const ST = { new: "جديدة", working: "قيد التنفيذ", waiting: "مستنية قرارك", proposed: "توصية", approved: "اتوافق عليها", rejected: "مرفوضة", done: "منجزة" };
  const SRC = { chatgpt: "ChatGPT", claude: "Claude", "hq-site": "المالك (المقر)", hamad: "حسام" };

  /* ---------- Strategic plan: phases & milestones. Progress = done milestones ÷ defined milestones (weight 1 each).
     Milestone evidence types: task (live from HQ Tasks), metric (live from CX-01), health (live), ev (recorded evidence with reference),
     gate (needs owner approval), block (verified blocker). Phases without defined milestones show "لم تُحدَّد" and are excluded. */
  const PLAN = [
    { k: "audit", n: "تدقيق الأعمال", dept: "data", from: "2026-11-22", to: "2026-11-26", crit: "تحليل الفرص والعملاء والأقسام وأداء الفريق موثّق", ms: [
      { t: "ev", l: "تحليل الفرص والعملاء والأقسام (مهمة 88، 4 أجزاء)", ref: "مستندات المشروع: تحليل-الفرص-والعملاء-والأقسام-مهمة-88" },
      { t: "ev", l: "دراسة أداء الموظفين — نوفمبر", ref: "مستند المشروع: دراسة-أداء-الموظفين-نوفمبر-2026" }] },
    { k: "fin", n: "الاستقرار المالي", dept: "fin", from: "2026-11-26", to: "2026-12-31", crit: "رؤية كاملة للمستحقات والالتزامات + كاش مطابق مع البنك + خطة تحصيل", ms: [
      { t: "metric", l: "المستحقات على العملاء ظاهرة من أودو", sec: "receivables" },
      { t: "metric", l: "الالتزامات للموردين ظاهرة من أودو", sec: "payables" },
      { t: "task", id: 126, l: "خطة التحصيل اليومية لديسمبر (عادل)" },
      { t: "health", name: "bank_statement_feed", l: "كشوف البنك متسجلة في أودو (للمطابقة)" },
      { t: "gate", l: "بند سري عند أحمد — مطابقة محاسبية معلّقة لحين تأكيد الإيداع" }] },
    { k: "opp", n: "تحديد فرص الإيراد", dept: "sales", from: "2026-11-29", to: "2026-12-02", crit: "قائمة فرص مرتبة بالأدلة تغطي هدف ديسمبر", ms: [
      { t: "task", id: 120, l: "أعلى 10 فرص لهدف ديسمبر (كريم)" },
      { t: "task", id: 121, l: "العروض المفتوحة وتواريخ انتهائها (يوسف — طلب ChatGPT)" },
      { t: "task", id: 127, l: "فرص مؤهلة إضافية (دينا)" },
      { t: "task", id: 129, l: "مراجعة جودة أرقام تقرير 121 (طلب ChatGPT)" }] },
    { k: "ai", n: "تكامل الذكاء الاصطناعي", dept: "data", from: "2026-11-26", to: "2026-11-30", crit: "ChatGPT ↔ الجسر الآمن ↔ سجل المهام ↔ الموظفين الافتراضيين شغالين بالأدلة", ms: [
      { t: "health", name: "cloudflare_bridge_worker", l: "الجسر الآمن v0.6 شغال" },
      { t: "task", id: 121, l: "أول مهمة أنشأها ChatGPT بنفسه واتنفذت" },
      { t: "task", id: 122, l: "تقرير التعاون اليومي (طلب ChatGPT)" },
      { t: "ev", l: "سياسة التشغيل 24/7 (10 تشغيلات يوميًا)", ref: "مستند المشروع: سياسة-التشغيل-الدائمة-24-7 (30/11)" }] },
    { k: "act", n: "التفعيل التشغيلي", dept: "mgmt", from: "2026-11-30", to: "2026-12-01", crit: "مركز القيادة منشور، المفاتيح متغيرة، النسخ الاحتياطي شغال، غرفة القيادة مستلمة", ms: [
      { t: "ev", l: "نشر مركز القيادة بعد اختبار المتصفح", ref: "GitHub corex-hq commit bf7e186 (30/11)" },
      { t: "ev", l: "تغيير مفتاح الإدارة وإلغاء القديم", ref: "مستند المشروع: جلسة-الأمان-الموحدة-v0.6 (اختبار: الجديد 200 / القديم 403)" },
      { t: "ev", l: "نسخ احتياطي أسبوعي لسجل المهام على Drive", ref: "n8n Export — الجمعة 4:11 ص" },
      { t: "task", id: 130, l: "استلام غرفة القيادة المركزية (حسام — طلب ChatGPT)" }] },
    { k: "sales", n: "استرداد المبيعات", dept: "sales", from: "2026-12-01", to: "2026-12-31", crit: "100,000 ر.س عقود موقّعة إضافية قبل الضريبة في ديسمبر", ms: [
      { t: "task", id: 123, l: "ملف حسم لكل عرض ساري (شريف)" },
      { t: "task", id: 124, l: "توصية تمديد العروض المنتهية (كريم)" },
      { t: "task", id: 125, l: "تجهيز مراجعة HICAP (هشام)" },
      { t: "signed", gte: 25000, by: "2026-12-07", l: "25,000 ر.س موقّعة (حتى 7/12)" },
      { t: "signed", gte: 50000, by: "2026-12-14", l: "50,000 ر.س موقّعة (حتى 14/12)" },
      { t: "signed", gte: 75000, by: "2026-12-21", l: "75,000 ر.س موقّعة (حتى 21/12)" },
      { t: "signed", gte: 100000, by: "2026-12-31", l: "100,000 ر.س موقّعة (حتى 31/12)" }] },
    { k: "cash", n: "تحصيل النقد", dept: "fin", from: "2026-12-01", to: "2026-12-31", crit: "تحصيل فعلي مطابق مع البنك حسب خطة التحصيل", ms: [
      { t: "task", id: 128, l: "مؤشر يومي 9 م — الفعلي مقابل الخطة (يوسف)" },
      { t: "gate", l: "اعتماد هدف تحصيل ديسمبر من أحمد" },
      { t: "health", name: "bank_statement_feed", l: "تحصيل مطابق مع البنك" }] },
    { k: "ret", n: "الاحتفاظ بالعملاء", dept: "sup", ms: [] },
    { k: "rec", n: "الإيراد المتكرر", dept: "sales", ms: [] },
    { k: "prof", n: "تحسين الربحية", dept: "fin", ms: [] },
    { k: "stab", n: "استقرار الأعمال", dept: "mgmt", ms: [] },
    { k: "grow", n: "النمو المستدام", dept: "mgmt", ms: [] },
    { k: "partner", n: "ترقية شراكة أودو", dept: "mgmt", ms: [] }];

  /* ---------- KPI definitions (name, definition, source, period, owner, method, reliability) ---------- */
  const DEF = {
    target: ["هدف ديسمبر", "100,000 ر.س عقود موقّعة إضافية قبل الضريبة خلال ديسمبر 2026", "قرار المالك (خطة 100 ألف)", "1–31 ديسمبر", "أحمد", "ثابت", "معتمد"],
    signed: ["العقود الموقّعة", "أوامر بيع مؤكدة (sale.order state=sale) بتاريخ تأكيد داخل الفترة، قبل الضريبة", "أودو — CX-01", "الشهر الحالي", "كريم (المبيعات)", "مجموع amount_untaxed", "فعلي موثّق"],
    pct: ["نسبة الإنجاز", "العقود الموقّعة ÷ 100,000", "أودو — CX-01", "ديسمبر", "كريم", "قسمة", "فعلي موثّق"],
    remaining: ["الباقي من الهدف", "100,000 − العقود الموقّعة", "أودو — CX-01", "ديسمبر", "كريم", "طرح", "فعلي موثّق"],
    coll: ["التحصيل المسجّل", "مدفوعات عملاء مسجّلة في أودو (inbound posted/paid)", "أودو — CX-01", "الشهر الحالي", "عادل (المالية)", "مجموع المدفوعات", "مسجّل وغير مطابق مع البنك"],
    bank: ["السيولة المطابقة مع البنك", "رصيد البنك بعد مطابقة كشف الحساب", "كشوف البنك في أودو", "—", "عادل", "مطابقة", "غير متاح"],
    ar: ["المستحق على العملاء", "فواتير عملاء مرحّلة غير مدفوعة/جزئي", "أودو — CX-01", "لحظي", "عادل", "مجموع amount_residual", "مسجّل وغير مطابق مع البنك"],
    ap: ["الالتزامات القادمة", "فواتير موردين مستحقة خلال 30 يوم", "أودو — CX-01", "30 يوم قادمة", "عادل", "مجموع المتبقي", "مسجّل"],
    pipe: ["خط المبيعات المرجّح", "القيمة المتوقعة × الاحتمال للفرص المفتوحة", "أودو CRM — CX-01", "لحظي", "كريم", "مجموع مرجّح", "توقّع — مش إيراد"],
    quotes: ["العروض السارية", "عروض أسعار مسودة/مرسلة لم تنته صلاحيتها", "أودو — CX-01", "لحظي", "شريف", "عدد وقيمة قبل الضريبة", "فعلي موثّق"],
    active: ["المهام النشطة", "مهام بحالة جديدة/قيد التنفيذ/مستنية قرار في سجل HQ Tasks", "HQ Tasks", "آخر 80 مهمة", "حسام", "عدّ", "فعلي موثّق"],
    alerts: ["التنبيهات الحرجة", "مخاطر مالية عالية من CX-01 + تكاملات واقفة", "CX-01 + فحص التكاملات", "لحظي", "زياد / عادل", "عدّ", "فعلي موثّق"],
    plan: ["تقدم الخطة الاستراتيجية", "المعالم المنجزة ÷ المعالم المحددة (وزن 1 لكل معلم)، المراحل بدون معالم مستبعدة", "HQ Tasks + CX-01 + أدلة موثقة", "منذ 22/11", "حسام", "نسبة معالم", "فعلي موثّق"] };
  const REL = { "فعلي موثّق": "ok", "مسجّل وغير مطابق مع البنك": "warn", "مسجّل": "warn", "توقّع — مش إيراد": "fc", "غير متاح": "na", "معتمد": "ok" };

  /* ---------- styles ---------- */
  const css = `
#cxdoor{display:block;margin:0 0 16px;border-radius:22px;overflow:hidden;cursor:pointer;position:relative;border:1px solid #d4af3766;background:radial-gradient(900px 300px at 80% -20%,#4a2490 0,#170c2e 60%,#0a0616 100%);box-shadow:0 14px 40px #1a0d3a55;color:#f2ecff;text-align:start;width:100%;padding:0;font:inherit}
#cxdoor .in{display:flex;gap:18px;align-items:center;padding:18px 20px;flex-wrap:wrap}
#cxdoor .mini{flex:0 0 260px;height:110px;border-radius:12px;background:#07040f;border:1px solid #d4af3755;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(3,1fr);gap:4px;padding:6px}
#cxdoor .mini i{border-radius:4px;background:linear-gradient(180deg,#7c4dff44,#7c4dff14);border:1px solid #ffffff14}
#cxdoor .mini i:nth-child(3n){background:linear-gradient(180deg,#d4af3755,#d4af3714)}#cxdoor .mini i.w2{grid-column:span 2}#cxdoor .mini i.h2{grid-row:span 2}
#cxdoor b{font:700 clamp(18px,2.4vw,26px) var(--display);display:block}#cxdoor small{display:block;opacity:.75;font-size:13px}
#cxdoor .en{font:600 10px system-ui;letter-spacing:4px;color:#d4af37}#cxdoor .go{margin-inline-start:auto;background:linear-gradient(135deg,#8a6a1f,#d4af37);color:#1a1030;border-radius:999px;padding:10px 18px;font:700 14px var(--display)}
#cxgo{background:linear-gradient(135deg,#8a6a1f,#d4af37);color:#1a1030;border:0;border-radius:999px;padding:9px 16px;font:700 14px var(--display);cursor:pointer;margin-inline-start:8px}
#cx{position:fixed;inset:0;z-index:9100;display:none;background:radial-gradient(1600px 800px at 85% -15%,#35186e 0,#120a24 50%,#06030d 100%);color:#f2ecff;font-family:var(--body);overflow:auto;font-variant-numeric:tabular-nums}
#cx.on{display:block}#cx *{box-sizing:border-box}
#cxbg{position:fixed;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1s;z-index:0;pointer-events:none}#cxbg.on{opacity:.32}
#cxshade{position:fixed;inset:0;z-index:0;pointer-events:none;background:linear-gradient(180deg,#0b061acc,#0b061a99 40%,#0b061add)}
#cx .w{position:relative;z-index:1}
#cx .p,#cx .kpi,#cx .status{backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);background-color:#140b26b3}
#cx .xp{margin-inline-start:6px;background:#ffffff12;border:1px solid #ffffff30;color:#fff;border-radius:8px;padding:0 7px;cursor:pointer;font:600 13px var(--display);line-height:22px}
#cx .p.max{position:fixed;inset:2vh 2vw;z-index:50;overflow:auto;grid-column:auto;background:#140b26f2;font-size:1.15em;box-shadow:0 0 0 100vmax #000a}#cx .p.max .scroll{max-height:none}#cx .p.max .q4.q2{grid-template-columns:repeat(4,1fr)}
#cx .w{padding:12px clamp(10px,1.4vw,28px) 40px;max-width:3840px;margin:0 auto}
#cx .top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;border-bottom:1px solid #d4af3740;padding-bottom:10px}
#cx .brand{font:600 10px system-ui;letter-spacing:5px;color:#d4af37}#cx h1{margin:0;font:700 clamp(18px,1.7vw,40px) var(--display)}
#cx .asof{font-size:clamp(11px,.7vw,15px);opacity:.7}
#cx .clock{font:700 clamp(16px,1.5vw,34px) var(--display);color:#d4af37;direction:ltr}
#cx .tb{display:flex;gap:6px;flex-wrap:wrap;margin-inline-start:auto}
#cx .fl select{width:auto;min-width:0;flex:0 0 auto;margin:0}#cx .tb button,#cx .fl select{background:#ffffff10;border:1px solid #ffffff2e;color:#fff;border-radius:10px;padding:7px 11px;cursor:pointer;font:600 clamp(12px,.7vw,16px) var(--display)}
#cx .tb button.on{background:#d4af37;color:#1a1030;border-color:#d4af37}#cx .fl select option{color:#000}
#cx .cxlv{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#7ee2b8}#cx .cxlv i{width:8px;height:8px;border-radius:50%;background:#7ee2b8;box-shadow:0 0 10px #7ee2b8}
#cx .cxlv.stale{color:#f5c26b}#cx .cxlv.stale i{background:#f5c26b;box-shadow:0 0 10px #f5c26b}
#cx .status{display:flex;gap:clamp(10px,1.4vw,40px);flex-wrap:wrap;align-items:center;margin:10px 0;padding:8px 14px;border-radius:14px;background:#ffffff08;border:1px solid #ffffff18;font-size:clamp(12px,.75vw,17px)}
#cx .status b{font-family:var(--display)}
#cx .kpis{display:grid;grid-template-columns:repeat(12,1fr);gap:8px}
#cx .kpi{background:linear-gradient(180deg,#ffffff10,#ffffff04);border:1px solid #ffffff1c;border-radius:14px;padding:10px 10px 8px;cursor:pointer;min-width:0}
#cx .kpi:hover{border-color:#d4af37aa}#cx .kpi .l{font-size:clamp(10px,.62vw,15px);opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#cx .kpi .v{font:700 clamp(15px,1.12vw,40px) var(--display);line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#cx .kpi .v small{font-size:.45em;opacity:.7}#cx .kpi .r{font-size:10px;margin-top:2px}
#cx .wall{display:grid;grid-template-columns:repeat(12,1fr);gap:10px;margin-top:10px}
#cx .p{grid-column:span 4;background:linear-gradient(180deg,#ffffff0e,#ffffff04);border:1px solid #ffffff1c;border-radius:16px;padding:12px 14px;min-width:0;position:relative}
#cx .s2{grid-column:span 2}#cx .s3{grid-column:span 3}#cx .s5{grid-column:span 5}#cx .s6{grid-column:span 6}#cx .s7{grid-column:span 7}#cx .s8{grid-column:span 8}#cx .s9{grid-column:span 9}#cx .s12{grid-column:span 12}
#cx .gold{border-color:#d4af3766;box-shadow:inset 0 0 0 1px #d4af3722}
#cx .p h2{margin:0 0 8px;font:600 clamp(13px,.8vw,20px) var(--display);color:#e8d9a8;display:flex;align-items:center;gap:8px}
#cx .p h2 small{margin-inline-start:auto;font:400 clamp(10px,.6vw,14px) var(--body);color:#ffffffa0}
#cx .big{font:700 clamp(24px,2.4vw,70px) var(--display);line-height:1.1}#cx .mid{font:700 clamp(15px,1.1vw,30px) var(--display)}
#cx .lbl{font-size:clamp(11px,.65vw,15px);opacity:.72}#cx .na{font:600 clamp(13px,.8vw,18px) var(--display);color:#a9a3b8}
#cx .note{font-size:clamp(10px,.6vw,13px);opacity:.62;margin-top:6px;line-height:1.6}
#cx .chip{background:#00000030;display:inline-block;font-size:clamp(10px,.6vw,13px);padding:1px 8px;border-radius:999px;border:1px solid;white-space:nowrap}
#cx .ok{color:#7ee2b8;border-color:#7ee2b866}#cx .warn{color:#f5c26b;border-color:#f5c26b66}#cx .bad{color:#ff8a9a;border-color:#ff8a9a66}#cx .fc{color:#b9a4ff;border-color:#b9a4ff66}#cx .na.chip,#cx .chip.na{color:#a9a3b8;border-color:#a9a3b855}
#cx table{width:100%;border-collapse:collapse;font-size:clamp(11px,.66vw,16px)}#cx td,#cx th{padding:5px;border-bottom:1px solid #ffffff12;text-align:start;vertical-align:top}#cx th{font-weight:600;color:#e8d9a8;font-size:clamp(10px,.6vw,14px);white-space:nowrap}
#cx tr.click:hover td{background:#ffffff08}#cx .click{cursor:pointer}
#cx .row{display:flex;gap:12px;flex-wrap:wrap}#cx .row>div{flex:1;min-width:110px}
#cx .stat{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:6px}#cx .stat div{background:#ffffff0a;border-radius:10px;padding:7px;text-align:center}#cx .stat b{display:block;font:700 clamp(18px,1.3vw,38px) var(--display)}
#cx .scroll{max-height:clamp(200px,30vh,900px);overflow:auto}
#cx .road{display:flex;align-items:stretch;gap:0;overflow-x:auto;padding:26px 2px 6px}
#cx .ph{flex:1 0 92px;position:relative;text-align:center;padding:0 3px;cursor:pointer}
#cx .ph .dot{width:clamp(26px,2vw,52px);height:clamp(26px,2vw,52px);border-radius:50%;margin:0 auto 6px;display:flex;align-items:center;justify-content:center;font:700 clamp(12px,.8vw,20px) var(--display);border:2px solid;position:relative;z-index:1;background:#140b26}
#cx .ph:before{content:"";position:absolute;top:calc(clamp(26px,2vw,52px)/2);inset-inline-start:50%;width:100%;height:3px;background:#ffffff22}#cx .ph:last-child:before{display:none}
#cx .ph.done:before{background:#2bb07a}#cx .ph b{display:block;font:600 clamp(10px,.66vw,16px) var(--display);line-height:1.3}#cx .ph small{font-size:clamp(9px,.55vw,13px);opacity:.7}
#cx .ph.done .dot{border-color:#2bb07a;color:#7ee2b8;background:#0f3a2b}#cx .ph.active .dot{border-color:#d4af37;color:#d4af37;box-shadow:0 0 18px #d4af3788}
#cx .ph.blocked .dot{border-color:#ff5a6e;color:#ff8a9a}#cx .ph.approval .dot{border-color:#f5a524;color:#f5c26b}#cx .ph.upcoming .dot{border-color:#6d5a99;color:#a99bd0}
#cx .ph .here{position:absolute;top:-24px;inset-inline:0;font:700 clamp(9px,.58vw,13px) var(--display);color:#1a1030;background:#d4af37;border-radius:999px;padding:1px 6px;width:max-content;margin:0 auto;white-space:nowrap}
#cx .bar{height:8px;border-radius:99px;background:#ffffff14;overflow:hidden}#cx .bar i{display:block;height:100%;background:linear-gradient(90deg,#7c4dff,#d4af37)}
#cx .cyc{display:flex;flex-wrap:wrap;gap:6px;align-items:stretch}
#cx .cyc .st{flex:1 0 110px;background:#ffffff0a;border:1px solid #ffffff1c;border-radius:12px;padding:8px;position:relative}
#cx .cyc .st:after{content:"←";position:absolute;inset-inline-end:-10px;top:40%;color:#d4af37;font-weight:700}#cx .cyc .st:last-child:after{display:none}
#cx .cyc .st.hit{border-color:#d4af37;box-shadow:0 0 16px #d4af3766}#cx .cyc .st b{display:block;font:700 clamp(18px,1.2vw,34px) var(--display)}
#cx .q4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#cx .q4>div{background:#ffffff08;border-radius:12px;padding:8px;min-width:0}
#cx .q4 h3{margin:0 0 4px;font:700 clamp(11px,.7vw,16px) var(--display);color:#d4af37}#cx .q4 ul{margin:0;padding-inline-start:16px;font-size:clamp(11px,.64vw,15px);line-height:1.55}
#cx .col{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0;grid-column:span 3}#cx .col>.p{flex:1;min-height:0;overflow:auto}#cx .q4.q2{grid-template-columns:1fr 1fr}
#cx .fl{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}
#cx.priv .pv{filter:blur(7px);user-select:none}
#cxm{position:fixed;inset:0;z-index:9200;background:#000b;display:none;align-items:center;justify-content:center;padding:14px}#cxm.on{display:flex}
#cxm .b{background:#1b1030;border:1px solid #d4af3766;border-radius:16px;max-width:980px;width:100%;max-height:88vh;overflow:auto;padding:18px;color:#f2ecff;font-family:var(--body)}
#cxm h3{margin:0 0 10px;font:700 18px var(--display);color:#e8d9a8}#cxm pre{white-space:pre-wrap;font:13px/1.8 var(--body);margin:0}
#cxm table{width:100%;border-collapse:collapse;font-size:13px}#cxm td,#cxm th{padding:6px;border-bottom:1px solid #ffffff14;text-align:start;vertical-align:top}
#cxm .acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}#cxm .acts button,#cxm .cl{border:0;border-radius:10px;padding:8px 14px;font:700 13px var(--display);cursor:pointer}
#cxm textarea{width:100%;min-height:60px;background:#ffffff0c;color:#fff;border:1px solid #ffffff2a;border-radius:10px;padding:8px;font:14px var(--body);margin-top:8px}
@media(min-width:1400px) and (min-aspect-ratio:16/10){#cx[data-mode="A"] .w{height:100vh;display:flex;flex-direction:column;overflow:hidden;padding-bottom:10px}#cx[data-mode="A"] .wall{flex:1;min-height:0;grid-template-rows:auto 1fr}#cx[data-mode="A"] .wall>.p{overflow:auto}#cx[data-mode="A"] .wall>.col{min-height:0}#cx[data-mode="A"] .scroll{max-height:none}}
@media(min-width:2600px){#cx>.w{zoom:2}#cx h1{font-size:33px}#cx .clock{font-size:29px}#cx .kpi .v{font-size:21.5px}#cx .kpi .l{font-size:12px}#cx .big{font-size:46px}#cx .mid{font-size:21px}#cx .p h2{font-size:15.5px}#cx .p h2 small{font-size:11.5px}#cx .lbl{font-size:12.5px}#cx .note{font-size:11.5px}#cx table{font-size:12.7px}#cx th{font-size:11.5px}#cx .chip{font-size:11.5px}#cx .stat b{font-size:25px}#cx .cyc .st b{font-size:23px}#cx .q4 h3{font-size:13.5px}#cx .q4 ul{font-size:12.3px}#cx .status{font-size:14.4px}#cx .asof{font-size:13px}#cx .tb button,#cx .fl select{font-size:13.4px}#cx .ph b{font-size:12.7px}#cx .ph .dot{width:38px;height:38px;font-size:15px}#cx .ph:before{top:19px}#cx .ph small{font-size:10.5px}#cx .ph .here{font-size:11px}#cx .scroll{max-height:32vh}#cx[data-mode="A"]>.w{height:50vh!important}#cx .p.max{inset:1vh 1vw}}
@media(max-width:1300px){#cx .col{grid-column:span 12}#cx .kpis{grid-template-columns:repeat(6,1fr)}#cx .p,#cx .s2,#cx .s3,#cx .s5,#cx .s7{grid-column:span 6}#cx .s8,#cx .s9{grid-column:span 12}#cx .q4{grid-template-columns:repeat(2,1fr)}}
@media(max-width:720px){#cx .kpis{grid-template-columns:repeat(2,1fr)}#cx .p,#cx .s2,#cx .s3,#cx .s5,#cx .s6,#cx .s7{grid-column:span 12}#cx .q4{grid-template-columns:1fr}#cx .tb{margin-inline-start:0}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const box = document.createElement("div"); box.id = "cx"; box.setAttribute("dir", "rtl"); box.dataset.mode = "A";
  box.innerHTML = `<video id="cxbg" muted loop playsinline preload="none" aria-hidden="true"></video><div id="cxshade"></div><div class="w"><div class="top"><div><div class="brand">COREX GLOBAL COMMAND CENTER</div><h1>غرفة القيادة والسيطرة المركزية</h1><div class="asof"><span class="cxlv" id="cxlive"><i></i><span>تحديث كل دقيقة</span></span> · <span id="cxasof">جاري التحميل…</span></div></div><div class="clock" id="cxclock"></div>
<div class="tb"><button data-m="A" class="on">A · الصورة الكاملة</button><button data-m="B">B · مراقبة التشغيل</button><button data-m="C">C · الخطة الاستراتيجية</button>
<button id="cxrot">▶ عرض تلقائي</button><button id="cxpriv">🔒 وضع الزوار</button><button id="cxref">تحديث</button><button id="cxfs">ملء الشاشة</button><button id="cxclose">↩ رجوع للمقر</button></div></div>
<div class="status" id="cxstatus"></div><div class="kpis" id="cxkpis"></div><div class="wall" id="cxwall"></div></div>`;
  document.body.appendChild(box);
  const modal = document.createElement("div"); modal.id = "cxm"; modal.setAttribute("dir", "rtl");
  modal.innerHTML = `<div class="b"><h3 id="cxmt"></h3><div id="cxmb"></div><p style="margin:12px 0 0"><button class="cl" id="cxmc" style="background:#d4af37">إغلاق</button></p></div>`;
  document.body.appendChild(modal);

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = (x) => (x == null || x === "" || isNaN(x)) ? null : Number(x);
  const f0 = (x) => num(x) == null ? null : Math.round(num(x)).toLocaleString("en-US");
  const sar = (x, cls) => num(x) == null ? '<span class="na">غير متاح</span>' : `<span class="pv ${cls || ""}">${f0(x)}</span> <small>ر.س</small>`;
  const ok = (s) => s && s.status === "connected";
  const NA = (why) => `<div class="na">غير متاح</div><div class="note">${esc(why || "المصدر مش متصل — القيمة مش صفر")}</div>`;
  const fmtT = (iso) => { if (!iso) return "—"; const d = new Date(iso); return d.toLocaleString("ar-EG-u-nu-latn", { timeZone: "Asia/Riyadh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
  const rDate = (d) => new Date(new Date(d).getTime() + 3 * 3600e3).toISOString().slice(0, 10); // Riyadh calendar date
  const today = () => rDate(Date.now());
  const riyadhHour = () => new Date(Date.now() + 3 * 3600e3).getUTCHours();
  const pv = (s) => `<span class="pv">${esc(s)}</span>`;
  function nextRun() { const r = new Date(Date.now() + 3 * 3600e3); for (let a = 0; a < 48; a++) { const t = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate(), r.getUTCHours() + a, 17)); if (RUN_HOURS.includes(t.getUTCHours()) && t > r) return t; } return null; }
  const hhmm = (t) => t ? String(t.getUTCHours()).padStart(2, "0") + ":17" : "—";
  function ring(p, label, size) { const R = 54, C = 2 * Math.PI * R, v = Math.max(0, Math.min(1, p || 0)); size = size || 150; return `<svg viewBox="0 0 140 140" width="${size}" height="${size}" style="max-width:100%"><circle cx="70" cy="70" r="${R}" stroke="#ffffff1a" stroke-width="12" fill="none"/><circle cx="70" cy="70" r="${R}" stroke="url(#cxg)" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C * v} ${C}" transform="rotate(-90 70 70)"/><defs><linearGradient id="cxg"><stop offset="0" stop-color="#7c4dff"/><stop offset="1" stop-color="#d4af37"/></linearGradient></defs><text x="70" y="74" text-anchor="middle" font-size="26" font-weight="700" fill="#f2ecff">${p == null ? "—" : Math.round(v * 100) + "%"}</text><text x="70" y="96" text-anchor="middle" font-size="11" fill="#f2ecffaa">${esc(label || "")}</text></svg>`; }
  function hbars(items, max) { max = max || Math.max(1, ...items.map(i => i.v || 0)); return items.map(it => `<div style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:clamp(11px,.64vw,15px)"><span style="flex:0 0 38%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" class="${it.pv ? "pv" : ""}">${esc(it.l)}</span><span class="bar" style="flex:1"><i style="width:${it.v == null ? 0 : Math.max(2, 100 * it.v / max)}%;${it.c ? "background:" + it.c : ""}"></i></span><span style="flex:0 0 auto;min-width:70px;text-align:end" class="pv">${it.v == null ? "غير متاح" : f0(it.v)}</span></div>`).join(""); }
  const pid = (t) => String(t).replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, "").slice(0, 24);
  const panel = (cls, title, sub, body, key) => `<div class="p ${cls}${key ? " click" : ""}${maxP === pid(title) ? " max" : ""}" data-pid="${pid(title)}"${key ? ` data-k="${key}"` : ""}><h2>${title}${sub ? `<small>${sub}</small>` : ""}<button type="button" class="xp" title="تكبير الشاشة دي" aria-label="تكبير">${maxP === pid(title) ? "✕" : "⤢"}</button></h2>${body}</div>`;

  // ---------- detail drawer ----------
  const details = {}; let maxP = null;
  let modalTask = null;
  function openDetail(key) { const d = details[key]; if (!d) return; $("cxmt").textContent = d.t; $("cxmb").innerHTML = d.h; modal.classList.add("on"); bindModal(); }
  function defHtml(k) { const d = DEF[k]; if (!d) return ""; return `<table><tr><th>المؤشر</th><td>${esc(d[0])}</td></tr><tr><th>التعريف</th><td>${esc(d[1])}</td></tr><tr><th>المصدر</th><td>${esc(d[2])}</td></tr><tr><th>الفترة</th><td>${esc(d[3])}</td></tr><tr><th>آخر تحديث</th><td>${fmtT(lastM && lastM.as_of)}</td></tr><tr><th>المسؤول</th><td>${esc(d[4])}</td></tr><tr><th>طريقة الحساب</th><td>${esc(d[5])}</td></tr><tr><th>درجة الموثوقية</th><td><span class="chip ${REL[d[6]] || "fc"}">${esc(d[6])}</span></td></tr></table>`; }
  $("cxmc").onclick = () => modal.classList.remove("on"); modal.onclick = (e) => { if (e.target === modal) modal.classList.remove("on"); };
  function decUI(t) {
    if (t.status !== "waiting") return "";
    if (!t.needs_approval) return '<div class="note" style="margin-top:12px">🔔 تنبيه — مفيش قرار مطلوب منك هنا.</div>';
    let o = null; try { o = JSON.parse(t.options || "null"); } catch (e) { o = null; }
    const K = { approve: "background:#2bb07a;color:#fff", reject: "background:#c2334a;color:#fff", choice: "background:#2a6fb0;color:#fff" };
    let btns = "";
    if (Array.isArray(o) && o.length) {
      btns = o.map(x => '<button data-dec="' + (x.kind === "reject" ? "reject" : "approve") + '" data-lbl="' + esc(x.label) + '" style="' + (K[x.kind] || K.choice) + '">' + esc(x.label) + '</button>').join("") + '<button data-dec="info" style="background:#5b3d94;color:#fff">اطلب معلومات</button><button data-dec="defer" style="background:#444;color:#fff">أجّل</button>';
    } else {
      btns = '<button data-dec="approve" style="background:#2bb07a;color:#fff">موافق</button><button data-dec="reject" style="background:#c2334a;color:#fff">رفض</button><button data-dec="info" style="background:#5b3d94;color:#fff">اطلب معلومات</button><button data-dec="revise" style="background:#8a6a1f;color:#fff">اطلب تعديل</button><button data-dec="defer" style="background:#444;color:#fff">أجّل</button>';
    }
    return '<textarea id="cxnote" placeholder="ملاحظة (اختياري)"></textarea><div class="acts">' + btns + '</div><div class="note" id="cxdecmsg">القرار بيتسجل على المهمة دي بالظبط في سجل المقر، وبيوصلك تأكيد على تيليجرام. مفيش تنفيذ حساس تلقائي.</div>';
  }
  function taskHtml(t) {
    const waiting = t.status === "waiting" && !!t.needs_approval; const alertOnly = t.status === "waiting" && !t.needs_approval;
    return `<table><tr><th>رقم</th><td>#${t.id}</td></tr><tr><th>العنوان</th><td>${esc(t.title)}</td></tr><tr><th>القسم</th><td>${esc(DNAME(DEPT(t.assignee)) || "—")}</td></tr><tr><th>المسؤول</th><td>${esc(NAME(t.assignee))} (موظف افتراضي)</td></tr><tr><th>المصدر</th><td>${esc(SRC[t.source] || t.source || "—")}</td></tr><tr><th>الحالة / المرحلة</th><td>${esc(ST[t.status] || t.status)} · ${esc(stageOf(t).n)}</td></tr><tr><th>الإنشاء</th><td>${fmtT(t.createdAt)}</td></tr><tr><th>آخر تحديث</th><td>${fmtT(t.updatedAt)}</td></tr><tr><th>الموعد</th><td>${t.due ? esc(t.due) : "غير مسجّل"}</td></tr><tr><th>يحتاج موافقة</th><td>${t.needs_approval || waiting ? "نعم" : "لا"}${t.approval_note ? " — " + esc(t.approval_note) : ""}</td></tr></table>
<h3 style="margin:12px 0 6px;font-size:15px">التفاصيل</h3><pre>${esc(t.details || "—")}</pre><h3 style="margin:12px 0 6px;font-size:15px">النتيجة والأدلة</h3><pre>${esc(t.report || "لسه مفيش نتيجة.")}</pre>
${decUI(t)}`;
  }
  function openTask(id) { const t = TASKS_ALL.find(x => String(x.id) === String(id)); if (!t) return; modalTask = t; $("cxmt").textContent = "مهمة #" + t.id; $("cxmb").innerHTML = taskHtml(t); modal.classList.add("on"); bindModal(); hiTask = t.id; }
  function bindModal() {
    $("cxmb").querySelectorAll("[data-dec]").forEach(b => b.onclick = async () => {
      if (!modalTask) return; const did = modalTask.id; const btns = $("cxmb").querySelectorAll("[data-dec]"); btns.forEach(x => x.disabled = true);
      try {
        const r = await fetch(DECIDE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: G("HQK") || "", task_id: modalTask.id, decision: b.dataset.dec, note: ((b.dataset.lbl ? b.dataset.lbl + " — " : "") + (($("cxnote") || {}).value || "")).replace(/ — $/, ""), by: "غرفة القيادة" }) });
        const j = await r.json().catch(() => ({})); $("cxdecmsg").textContent = j.message || (r.ok ? "اتسجل." : "ما اتسجلش — جرّب تاني."); if (j.ok) { modal.classList.remove("on"); modalTask = null; setTimeout(async () => { try { await load(); } catch (e) {} const nx = (TASKS_ALL || []).find(x => x.status === "waiting" && x.needs_approval && String(x.id) !== String(did)); if (nx) openTask(nx.id); }, 900); }
      } catch (e) { $("cxdecmsg").textContent = "ما اتسجلش — مشكلة اتصال."; }
      btns.forEach(x => x.disabled = false);
    });
    $("cxmb").querySelectorAll("[data-t]").forEach(el => el.onclick = () => openTask(el.dataset.t));
  }

  // ---------- derivations ----------
  let TASKS_ALL = [], lastM = null, lastOkAt = 0, hiTask = null, filt = { period: "7", dept: "", src: "", status: "", kind: "", obj: "" };
  const OBJ = (t) => /إنقاذ|ديسمبر|عروض|عرض|فرص|تحصيل|HICAP|S000/.test(t.title + " " + (t.details || "").slice(0, 200)) ? "rescue" : /غرفة|مركز القيادة|العمليات|القبول|Acceptance/i.test(t.title) ? "ops" : "other";
  const OBJN = { rescue: "هدف ديسمبر (100 ألف)", ops: "التفعيل التشغيلي", other: "تشغيل يومي" };
  const CYCLE = [
    { k: "obj", n: "الهدف الاستراتيجي" }, { k: "plan", n: "خطة / توصية" }, { k: "create", n: "إنشاء مهمة" }, { k: "assign", n: "إسناد (في الطابور)" },
    { k: "exec", n: "تنفيذ" }, { k: "evid", n: "أدلة" }, { k: "qa", n: "مراجعة جودة" }, { k: "appr", n: "موافقة" }, { k: "done", n: "اكتمال" }, { k: "kpi", n: "تحديث المؤشر" }, { k: "imp", n: "تحسين مستمر" }];
  const isQA = (t) => /مراجعة جودة|quality/i.test(t.title);
  function stageOf(t) {
    if (t.status === "proposed") return CYCLE[1]; if (t.status === "waiting") return CYCLE[7];
    if (t.status === "rejected" || /تعديل/.test(t.approval_note || "")) return CYCLE[10];
    if (t.status === "done") return isQA(t) ? CYCLE[6] : CYCLE[8];
    if (t.status === "working") return t.report ? CYCLE[5] : CYCLE[4];
    if (t.status === "approved") return CYCLE[4];
    return isQA(t) ? CYCLE[6] : CYCLE[3];
  }
  const inPeriod = (t) => { if (filt.period === "all") return true; const days = Number(filt.period); return Date.now() - new Date(t.createdAt).getTime() < days * 864e5 || ["new", "working", "waiting", "proposed"].includes(t.status); };
  const filtered = () => TASKS_ALL.filter(t => inPeriod(t) && (!filt.dept || DEPT(t.assignee) === filt.dept) && (!filt.src || (t.source || "") === filt.src) && (!filt.status || t.status === filt.status) && (!filt.obj || OBJ(t) === filt.obj));
  const OPEN = ["new", "working", "approved"];
  const overdue = (t) => t.due && new Date(t.due) < new Date() && t.status !== "done";

  function evalMs(m, M) {
    const H = M && M.integration_health; const T = TASKS_ALL;
    if (m.t === "ev") return { s: "done", e: m.ref };
    if (m.t === "gate") return { s: "approval", e: "يحتاج قرار المالك" };
    if (m.t === "task") { const t = T.find(x => x.id === m.id); if (!t) return { s: "verify", e: "المهمة مش ظاهرة في آخر 80 — محتاج تحقق" }; return { s: t.status === "done" ? "done" : t.status === "waiting" ? "approval" : t.status === "rejected" ? "blocked" : "active", e: "HQ Tasks #" + t.id + " — " + (ST[t.status] || t.status), task: t.id }; }
    if (m.t === "metric") { if (!M) return { s: "na", e: "CX-01 غير متصل" }; return ok(M[m.sec]) ? { s: "done", e: "CX-01 " + m.sec + " متصل" } : { s: "blocked", e: "CX-01 " + m.sec + " غير متصل" }; }
    if (m.t === "health") { if (!H) return { s: "na", e: "فحص التكاملات غير متاح" }; const i = (H.integrations || []).find(x => x.name === m.name); if (!i) return { s: "verify", e: "مش ضمن الفحص" }; return i.status === "up" ? { s: "done", e: "فحص حي: شغال" } : { s: i.status === "not_configured" ? "blocked" : "blocked", e: "فحص حي: " + (i.detail || i.status) }; }
    if (m.t === "signed") { const S = M && M.signed_contracts, TG = M && M.december_target; if (!ok(S) || !TG) return { s: "na", e: "العقود غير متاحة" }; if (!TG.active) return { s: "upcoming", e: "يبدأ 1/12" }; const a = TG.achieved || 0; if (a >= m.gte) return { s: "done", e: "موقّع " + f0(a) }; return { s: today() > m.by ? "blocked" : "active", e: "موقّع " + f0(a) + " من " + f0(m.gte) }; }
    return { s: "verify", e: "" };
  }
  function evalPlan(M) {
    const t = today(); let tot = 0, dn = 0;
    const ph = PLAN.map((p, i) => {
      const ms = p.ms.map(m => Object.assign({}, m, evalMs(m, M)));
      const d = ms.filter(x => x.s === "done").length; tot += ms.length; dn += d;
      let s = "upcoming";
      if (!ms.length) s = "upcoming"; else if (d === ms.length) s = "done";
      else if (p.from && t < p.from) s = "upcoming";
      else if (ms.some(x => x.s === "blocked") && !(t <= p.to)) s = "blocked";
      else if (p.from && t >= p.from) s = ms.some(x => x.s === "approval") && !ms.some(x => x.s === "active") ? "approval" : "active";
      else if (d) s = "active";
      return Object.assign({}, p, { i: i + 1, ms, d, s, cur: p.from && t >= p.from && t <= p.to });
    });
    // "You are here": the latest phase whose planned window contains today (falls back to the first non-done phase)
    const curs = ph.filter(p => p.cur).sort((a, b) => b.from.localeCompare(a.from) || a.i - b.i); const here = curs.length ? curs[0] : ph.find(p => p.s !== "done");
    return { ph, here, pct: tot ? dn / tot : null, dn, tot };
  }
  const PS = { done: ["منجزة", "ok"], active: ["نشطة", "warn"], blocked: ["متعطلة", "bad"], approval: ["مستنية موافقة", "warn"], upcoming: ["قادمة", "na"], verify: ["محتاج تحقق", "fc"], na: ["غير متاح", "na"] };

  // ---------- render ----------
  function render(M) {
    const T = TASKS_ALL; const F = filtered(); const plan = evalPlan(M);
    const hr = riyadhHour(); const winOpen = hr >= WIN.from || hr < WIN.to;
    const waiting = T.filter(t => t.status === "waiting"), proposed = T.filter(t => t.status === "proposed");
    const H = M && M.integration_health; const down = H ? (H.integrations || []).filter(i => i.status === "down").length : null;
    const RK = (M && M.risks) || []; const TG = M && M.december_target, S = M && M.signed_contracts;
    const nr = nextRun();
    // status bar (13. operating hours & approvals)
    $("cxstatus").innerHTML = `<span>حالة التشغيل: <b>🟢 الشركة شغالة 24/7</b></span><span>نافذة قرارات المالك (5 م – 3 الفجر): <b>${winOpen ? "🟢 مفتوحة الآن" : "⏸️ مقفولة — القرارات متخزنة لحد 5 م"}</b></span><span>قرارات مستنياك: <b>${waiting.length}</b></span><span>التشغيلة الجاية: <b dir="ltr">${hhmm(nr)}</b></span><span>مسموح ذاتيًا: <b>تحليل · بحث · تقارير · متابعة · تنسيق</b></span><span>محتاج تصريح: <b>فلوس · عقود · تواصل خارجي · أمن</b></span><span>المرحلة الحالية: <b style="color:#d4af37">${esc(plan.here ? plan.here.n : "—")}</b></span>`;
    // Zone A — KPI header
    const signedOK = ok(S) && TG; const ach = signedOK ? (TG.active ? (TG.achieved || 0) : 0) : null;
    const C = M && M.cash_collection, R = M && M.receivables, P = M && M.payables, PI = M && M.pipeline, Q = M && M.quotes;
    const validQ = ok(Q) ? (Q.list || []).filter(q => q.days_left != null && q.days_left >= 0) : null;
    const k = (key, l, v, rel) => `<div class="kpi" data-def="${key}"><div class="l">${l}</div><div class="v">${v}</div><div class="r"><span class="chip ${REL[DEF[key][6]] || "fc"}">${esc(rel || DEF[key][6])}</span></div></div>`;
    $("cxkpis").innerHTML = [
      k("target", "هدف ديسمبر", `<span class="pv">100,000</span> <small>ر.س</small>`),
      k("signed", "عقود موقّعة إضافية", signedOK ? (TG.active ? sar(ach) : '<span class="na">يبدأ 1/12</span>') : sar(null)),
      k("pct", "نسبة الإنجاز", signedOK && TG.active ? Math.round(100 * ach / TG.target) + "%" : '<span class="na">' + (signedOK ? "يبدأ 1/12" : "غير متاح") + "</span>"),
      k("remaining", "الباقي", signedOK ? sar(TG.remaining) : sar(null)),
      k("coll", "تحصيل مسجّل", ok(C) ? sar(C.cash_collected) : sar(null)),
      k("bank", "سيولة مطابقة مع البنك", '<span class="na">غير متاحة</span>'),
      k("ar", "مستحق على العملاء", ok(R) ? sar(R.open_receivables) : sar(null)),
      k("ap", "التزامات 30 يوم", ok(P) ? sar(P.due_next_30_days) : sar(null)),
      k("pipe", "خط مبيعات مرجّح", ok(PI) ? sar(PI.weighted_revenue) : sar(null)),
      k("quotes", "عروض سارية", validQ ? validQ.length + ` <small class="pv">${f0(validQ.reduce((s, q) => s + (q.amount_untaxed || 0), 0))}</small>` : '<span class="na">غير متاح</span>'),
      k("active", "مهام نشطة", T.length ? T.filter(t => OPEN.concat("waiting").includes(t.status)).length : '<span class="na">غير متاح</span>'),
      k("alerts", "تنبيهات حرجة", M ? RK.filter(r => r.level === "high").length + (down || 0) : '<span class="na">غير متاح</span>')].join("");
    $("cxkpis").querySelectorAll("[data-def]").forEach(el => el.onclick = () => { const kk = el.dataset.def; details["def_" + kk] = { t: DEF[kk][0], h: defHtml(kk) + (KD[kk] ? KD[kk]() : "") }; openDetail("def_" + kk); });

    const mode = box.dataset.mode; const out = [];
    const road = roadmap(plan, mode !== "C");
    const qs = four(M, nr);
    if (mode === "A") {
      out.push(panel("s8 gold", "🗺️ خريطة خطة الإنقاذ — نحن هنا الآن", `التقدم ${plan.pct == null ? "—" : Math.round(plan.pct * 100) + "%"} (${plan.dn}/${plan.tot} معلم موثّق)`, road, "planinfo"));
      out.push(rescue(M, true));
      out.push(panel("s4", "❓ الأسئلة الأربعة", "من السجل الحي", qs.replace('class="q4"', 'class="q4 q2"')));
      out.push(deptMatrix(M, true));
      out.push(`<div class="s3 col">${decisions(waiting, proposed, RK, true)}${health(M, true)}</div>`);
    } else if (mode === "B") {
      out.push(deptMatrix(M, false));
      out.push(taskCenter(F));
      out.push(cycle(F));
      out.push(collab(T));
      out.push(timeline(T, M));
      out.push(deptIntel(M));
      out.push(team(M));
      out.push(health(M, false));
    } else {
      out.push(panel("s12 gold", "🗺️ الرحلة الاستراتيجية الكاملة — 13 مرحلة", `التقدم ${plan.pct == null ? "—" : Math.round(plan.pct * 100) + "%"} · ${plan.dn} من ${plan.tot} معلم موثّق · المراحل من غير معالم محددة مش داخلة في النسبة`, road + phaseTable(plan)));
      out.push(rescue(M, false));
      out.push(warRoom(M));
      out.push(finance(M));
      out.push(decisions(waiting, proposed, RK, false));
    }
    $("cxwall").innerHTML = out.join("");
    details.planinfo = { t: "تقدم الخطة الاستراتيجية", h: defHtml("plan") + phaseTable(plan) };
    $("cxwall").querySelectorAll(".xp").forEach(b => b.onclick = (e) => { e.stopPropagation(); const p = b.closest(".p").dataset.pid; maxP = maxP === p ? null : p; render(lastM); });
    $("cxwall").querySelectorAll(".click[data-k]").forEach(el => el.onclick = (e) => { if (e.target.closest("[data-t],[data-ph],select,button")) return; openDetail(el.dataset.k); });
    $("cxwall").querySelectorAll("[data-t]").forEach(el => el.onclick = (e) => { e.stopPropagation(); openTask(el.dataset.t); });
    $("cxwall").querySelectorAll("[data-ph]").forEach(el => el.onclick = (e) => { e.stopPropagation(); const p = plan.ph.find(x => x.k === el.dataset.ph); details["ph_" + p.k] = { t: p.i + ". " + p.n, h: phaseHtml(p) }; openDetail("ph_" + p.k); });
    $("cxwall").querySelectorAll("[data-dp]").forEach(el => el.onclick = (e) => { e.stopPropagation(); openDept(el.dataset.dp, M); });
    $("cxwall").querySelectorAll(".fl select").forEach(s => s.onchange = () => { filt[s.dataset.f] = s.value; render(lastM); });
  }

  const KD = {
    signed: () => { const S = lastM && lastM.signed_contracts; return ok(S) ? `<h3 style="margin:12px 0 6px;font-size:15px">السجلات</h3><pre class="pv">${esc((S.refs || []).join("\n") || "مفيش عقود موقّعة في الفترة")}</pre><div class="note">التصنيف (تنفيذ جديد / تجديد / خدمات إضافية) مش متسجل في أودو كحقل — عشان كده مش متقسّم.</div>` : ""; },
    pct: () => KD.signed(), remaining: () => KD.signed(),
    bank: () => `<div class="note" style="font-size:14px;color:#f5c26b">BANK-RECONCILED CASH UNAVAILABLE — السيولة المطابقة مع البنك غير متاحة. مفيش كشوف بنك متسجلة في أودو، ومش هنعرض رصيد تقديري مكانها.</div>`,
    ap: () => { const P = lastM && lastM.payables; return ok(P) ? `<table><tr><th>الفاتورة</th><th>المورد</th><th>المبلغ</th><th>الاستحقاق</th></tr>${(P.top || []).map(b => `<tr><td>${esc(b.ref)}</td><td class="pv">${esc(b.partner)}</td><td class="pv">${f0(b.amount)}</td><td>${esc(b.due || "—")}</td></tr>`).join("")}</table>` : ""; },
    pipe: () => { const PI = lastM && lastM.pipeline; return ok(PI) ? oppTable(PI.top_opportunities || []) : ""; },
    quotes: () => { const Q = lastM && lastM.quotes; return ok(Q) ? quoteTable(Q.list || []) : ""; },
    active: () => `<table>${TASKS_ALL.filter(t => OPEN.concat("waiting").includes(t.status)).map(t => `<tr class="click" data-t="${t.id}"><td>#${t.id}</td><td>${esc(t.title)}</td><td>${esc(NAME(t.assignee))}</td><td>${esc(ST[t.status])}</td></tr>`).join("")}</table>`,
    alerts: () => `<div class="tl">${((lastM && lastM.risks) || []).map(r => `<div class="note" style="font-size:13px;opacity:1">${r.level === "high" ? "🔴" : r.level === "medium" ? "🟠" : "🟣"} <span class="pv">${esc(r.text)}</span></div>`).join("") || "مفيش."}</div>`,
    coll: () => { const C = lastM && lastM.cash_collection; return ok(C) ? `<p>تحت التحصيل (غير مؤكد): ${sar(C.in_process_not_confirmed)}</p><div class="note">مدفوعات مسجّلة في أودو — مش كشف بنك.</div>` : ""; },
    ar: () => { const R = lastM && lastM.receivables; return ok(R) ? `<p>${R.open_invoices_count} فاتورة مفتوحة · متأخر ${sar(R.overdue_receivables)} · مستحق خلال 30 يوم ${sar(R.due_next_30_days)}</p>` : ""; } };

  function roadmap(plan, compact) {
    return `<div class="road">${plan.ph.map(p => `<div class="ph ${p.s}" data-ph="${p.k}" title="${esc(p.n)}">${plan.here && plan.here.k === p.k ? '<span class="here">📍 نحن هنا الآن</span>' : ""}<div class="dot">${p.s === "done" ? "✓" : p.i}</div><b>${esc(p.n)}</b><small>${p.ms.length ? p.d + "/" + p.ms.length : "لم تُحدَّد"}</small>${compact ? "" : `<div><span class="chip ${PS[p.s][1]}">${PS[p.s][0]}</span></div>`}</div>`).join("")}</div>
<div class="note">🟢 منجزة · 🟡 نشطة · 🟠 مستنية موافقة · 🔴 متعطلة · 🟣 قادمة. اضغط أي مرحلة تشوف معالمها والأدلة.</div>`;
  }
  function phaseHtml(p) {
    return `<table><tr><th>الحالة</th><td><span class="chip ${PS[p.s][1]}">${PS[p.s][0]}</span>${p.cur ? " · ضمن فترتها الآن" : ""}</td></tr><tr><th>معيار الاكتمال</th><td>${esc(p.crit || "لم يُحدَّد بعد — محتاج اعتماد معالم المرحلة")}</td></tr><tr><th>القسم المسؤول</th><td>${esc(DNAME(p.dept))}</td></tr><tr><th>البداية</th><td>${esc(p.from || "—")}</td></tr><tr><th>الإكمال المستهدف</th><td>${esc(p.to || "—")}</td></tr></table>
<h3 style="margin:12px 0 6px;font-size:15px">المعالم والأدلة</h3>${p.ms.length ? `<table><tr><th>المعلم</th><th>الحالة</th><th>الدليل / العائق</th></tr>${p.ms.map(m => `<tr${m.task ? ` class="click" data-t="${m.task}"` : ""}><td>${esc(m.l)}</td><td><span class="chip ${(PS[m.s] || PS.verify)[1]}">${(PS[m.s] || PS.verify)[0]}</span></td><td style="font-size:12px">${esc(m.e || "")}</td></tr>`).join("")}</table>` : '<div class="na">لم تُحدَّد معالم لهذه المرحلة بعد — مش هنعرض نسبة مخترعة.</div>'}
<div class="note">الاعتماديات: كل مرحلة بتعتمد على اللي قبلها في الترتيب، ومراحل ديسمبر (6 و7) بتعتمد على قرارات المالك في نافذة 5 م – 3 الفجر.</div>`;
  }
  function phaseTable(plan) { return `<table style="margin-top:10px"><tr><th>#</th><th>المرحلة</th><th>الحالة</th><th>القسم</th><th>من</th><th>إلى</th><th>المعالم</th><th>العائق الحالي</th></tr>${plan.ph.map(p => { const bl = p.ms.find(m => m.s === "blocked" || m.s === "approval"); return `<tr class="click" data-ph="${p.k}"><td>${p.i}</td><td>${esc(p.n)}${plan.here && plan.here.k === p.k ? ' <span class="chip warn">نحن هنا</span>' : ""}</td><td><span class="chip ${PS[p.s][1]}">${PS[p.s][0]}</span></td><td>${esc(DNAME(p.dept))}</td><td>${esc(p.from || "—")}</td><td>${esc(p.to || "—")}</td><td>${p.ms.length ? p.d + "/" + p.ms.length : "لم تُحدَّد"}</td><td style="font-size:12px">${bl ? esc(bl.l + " — " + bl.e) : "—"}</td></tr>`; }).join("")}</table>`; }

  function rescue(M, compact) {
    const TG = M && M.december_target, S = M && M.signed_contracts, C = M && M.cash_collection;
    if (!TG || !ok(S)) return panel(compact ? "s4 gold" : "s5 gold", "🎯 محرك إنقاذ ديسمبر", "", NA());
    const ach = TG.active ? (TG.achieved || 0) : 0; const elapsed = TG.active ? Math.max(0, 31 - (TG.days_left || 0)) : 0;
    let pace = ["لم يبدأ — العدّ من 1/12", "na"];
    if (TG.active && elapsed < 3) pace = ["بداية الشهر — بدري على التقييم", "fc"]; else if (TG.active) { const r = TG.plan_to_date ? ach / TG.plan_to_date : 1; pace = r >= 1.05 ? ["متقدم عن الخطة", "ok"] : r >= .95 ? ["على الخطة", "ok"] : r >= .7 ? ["متأخر عن الخطة", "warn"] : ["خطر حرج", "bad"]; }
    const daily = TG.active && elapsed ? ach / elapsed : null;
    const body = `<div class="row" style="align-items:center"><div style="flex:0 0 auto">${ring(TG.active ? ach / TG.target : 0, TG.active ? "من 100 ألف" : "يبدأ 1/12", compact ? 130 : 170)}</div>
<div><div class="lbl">موقّع فعليًا</div><div class="mid">${TG.active ? sar(ach) : '<span class="na">يبدأ 1/12</span>'}</div><div class="lbl">الباقي</div><div class="mid">${sar(TG.remaining)}</div><span class="chip ${pace[1]}">${pace[0]}</span></div>
<div><div class="lbl">أيام مضت / فاضلة</div><div class="mid">${elapsed} / ${TG.days_left}</div><div class="lbl">المطلوب يوميًا</div><div class="mid">${sar(TG.daily_required)}</div><div class="lbl">المتوسط الفعلي اليومي</div><div class="mid">${daily == null ? '<span class="na">—</span>' : sar(daily)}</div></div></div>
${compact ? "" : `<div style="margin-top:8px">${hbars((TG.weekly_plan || []).map(w => ({ l: "أسبوع " + w.week + " (حتى " + String(w.to).slice(8) + "/12)", v: w.cumulative, c: "#5b3d94" })).concat([{ l: "الفعلي حتى الآن", v: TG.active ? ach : 0, c: "#d4af37" }, { l: "تحصيل مسجّل (الشهر)", v: ok(C) ? C.cash_collected : null, c: "#2bb07a" }]), 100000)}</div>
<table style="margin-top:8px"><tr><th>الفئة</th><th>القيمة</th></tr><tr><td>عقود مؤكدة (فعلي)</td><td>${TG.active ? sar(ach) : "—"}</td></tr><tr><td>جديد / تجديد / خدمات إضافية / متكرر</td><td><span class="na">غير متاح</span> <span class="note">مفيش حقل تصنيف في أودو</span></td></tr><tr><td>تحصيلات عقود قائمة</td><td>${ok(C) ? sar(C.cash_collected) : sar(null)}</td></tr><tr><td>فرص متوقعة (مش إيراد)</td><td>${ok(M.pipeline) ? sar(M.pipeline.weighted_revenue) + ' <span class="chip fc">توقّع</span>' : sar(null)}</td></tr></table>
<div class="note">السيناريوهات: لو اتقفلت العروض السارية كلها ${ok(M.quotes) ? "= " + sar(M.quotes.valid_total_untaxed) : ""} (أقصى حالة، مش متوقّع). خط المبيعات توقّع ومش محسوب ضمن المحقق. كل رقم مش مكرر بين الفئات.</div>`}`;
    return panel(compact ? "s4 gold" : "s7 gold", "🎯 محرك إنقاذ ديسمبر — 100,000 ر.س", "أودو مباشر", body, "rescueinfo") + (details.rescueinfo = { t: "تعريف هدف ديسمبر", h: defHtml("signed") + defHtml("target") }, "");
  }
  function four(M, nr) {
    const T = TASKS_ALL, d = today();
    const doneToday = T.filter(t => t.status === "done" && rDate(t.updatedAt) === d);
    const now = T.filter(t => t.status === "working" || (t.status === "new" && rDate(t.createdAt) === d)).slice(0, 6);
    const rem = T.filter(t => ["new", "working", "waiting", "proposed", "approved"].includes(t.status));
    const Q = M && M.quotes; const exp = ok(Q) ? (Q.list || []).filter(q => q.days_left != null && q.days_left >= 0).sort((a, b) => a.days_left - b.days_left)[0] : null;
    const w = T.find(t => t.status === "waiting");
    const li = (t) => `<li class="click" data-t="${t.id}">#${t.id} ${esc(String(t.title).slice(0, 60))} — ${esc(NAME(t.assignee))}</li>`;
    return `<div class="q4"><div><h3>✅ اتعمل إيه النهارده؟ (${doneToday.length})</h3><ul>${doneToday.slice(0, 6).map(li).join("") || "<li>لسه مفيش مهام خلصت النهارده.</li>"}</ul></div>
<div><h3>⚙️ إيه اللي بيتنفذ دلوقتي؟</h3><ul>${now.map(li).join("") || "<li>مفيش حاجة قيد التنفيذ.</li>"}</ul></div>
<div><h3>📋 إيه اللي فاضل؟ (${rem.length})</h3><ul>${["new", "working", "waiting", "proposed"].map(s => `<li>${ST[s]}: ${T.filter(t => t.status === s).length}</li>`).join("")}</ul></div>
<div><h3>⏭️ إيه اللي لازم يحصل بعد كده؟</h3><ul><li>تشغيلة حسام الجاية <b dir="ltr">${hhmm(nr)}</b> — هتشتغل على ${T.filter(t => t.status === "new").length} مهمة جديدة</li>${exp ? `<li>أقرب عرض بينتهي: <span class="pv">${esc(exp.partner)}</span> ${esc(exp.ref)} بعد ${exp.days_left} يوم</li>` : ""}${w ? `<li class="click" data-t="${w.id}">قرارك على #${w.id}</li>` : "<li>مفيش قرارات مستنياك</li>"}</ul></div></div>`;
  }
  function deptStats(d, rows) { const r = rows.filter(t => DEPT(t.assignee) === d); const c = (s) => r.filter(t => t.status === s).length; const done = c("done"); return { r, tot: r.length, done, active: c("working") + c("approved"), neu: c("new"), wait: c("waiting"), prop: c("proposed"), over: r.filter(overdue).length, today: r.filter(t => t.status === "done" && rDate(t.updatedAt) === today()).length, pct: r.length ? done / r.length : null, rem: r.filter(t => ["new", "working", "waiting", "proposed", "approved"].includes(t.status)) }; }
  function deptMatrix(M, compact) {
    const rows = filtered(); const PE = M && M.people;
    const body = `<table><tr><th>القسم</th><th>المدير</th><th>افتراضي</th>${compact ? "" : "<th>حقيقي (أودو)</th>"}<th>الإجمالي</th><th>خلصت</th>${compact ? "" : "<th>نشطة</th>"}<th>متبقية</th><th>موافقة</th>${compact ? "" : "<th>متأخرة</th><th>النهارده</th>"}<th>الإنجاز</th>${compact ? "" : "<th>الخطوة الجاية</th>"}</tr>${DEPTL().map(d => {
      const s = deptStats(d.id, rows); const staff = STAFFL().filter(p => p.dept === d.id); const lead = staff.find(p => p.lead) || staff[0];
      const hum = ok(PE) && HUMANS[d.id] ? PE.users.filter(u => HUMANS[d.id].test(u.user)) : [];
      const nxt = s.rem.sort((a, b) => (a.status === "waiting" ? -1 : 0) - (b.status === "waiting" ? -1 : 0))[0];
      return `<tr class="click" data-dp="${d.id}"><td><b>${esc(d.name)}</b></td><td>${esc(lead ? lead.name : "—")}</td><td>${staff.length}</td>${compact ? "" : `<td>${hum.length ? hum.map(u => esc(u.user)).join("، ") : '<span class="na" style="font-size:11px">غير مربوط</span>'}</td>`}<td>${s.tot}</td><td>${s.done}</td>${compact ? "" : `<td>${s.active}</td>`}<td>${s.rem.length}</td><td>${s.wait ? `<span class="chip warn">${s.wait}</span>` : 0}</td>${compact ? "" : `<td>${s.over ? `<span class="chip bad">${s.over}</span>` : (s.r.some(t => t.due) ? 0 : '<span class="na" style="font-size:11px">مفيش مواعيد</span>')}</td><td>${s.today}</td>`}<td style="min-width:70px">${s.pct == null ? '<span class="na" style="font-size:11px">مفيش مهام</span>' : `<div class="bar"><i style="width:${Math.round(s.pct * 100)}%"></i></div><small>${Math.round(s.pct * 100)}%</small>`}</td>${compact ? "" : `<td style="font-size:11px">${nxt ? esc(String(nxt.title).slice(0, 48)) : "—"}</td>`}</tr>`; }).join("")}</table>
<div class="note">الفترة: ${filt.period === "all" ? "كل السجل المتاح (آخر 80 مهمة)" : "آخر " + filt.period + " أيام + كل المفتوح"}. نسبة الإنجاز = المنجز ÷ مهام القسم في الفترة — مش مقارنة أداء بين الأقسام، لأن حجم وطبيعة المهام مختلفين. اضغط القسم للتفاصيل.</div>`;
    return panel(compact ? "s5" : "s12", "🏢 مصفوفة أداء الأقسام", "سجل HQ Tasks + أنشطة أودو", body);
  }
  function openDept(d, M) {
    const s = deptStats(d, filtered()); const staff = STAFFL().filter(p => p.dept === d); const PE = M && M.people;
    const hum = ok(PE) && HUMANS[d] ? PE.users.filter(u => HUMANS[d].test(u.user)) : [];
    const ach = s.r.filter(t => t.status === "done" && t.report).slice(0, 5);
    details["dp_" + d] = { t: DNAME(d), h: `<p><b>الموظفين الافتراضيين:</b> ${staff.map(p => esc(p.name) + " (" + esc(p.role.split("—")[0].trim()) + ")").join("، ") || "—"}</p>
<p><b>الموظفين الحقيقيين (من أنشطة أودو):</b> ${hum.length ? hum.map(u => `${esc(u.user)} — مفتوح ${u.open}، متأخر ${u.overdue}`).join(" · ") : "غير مربوط بأودو للقسم ده"}</p>
<div class="stat"><div><b>${s.tot}</b>إجمالي</div><div><b>${s.done}</b>خلصت</div><div><b>${s.active}</b>نشطة</div><div><b>${s.neu}</b>جديدة</div><div><b>${s.wait}</b>موافقة</div><div><b>${s.over}</b>متأخرة</div><div><b>${s.today}</b>النهارده</div></div>
<h3 style="margin:12px 0 6px;font-size:15px">المهام المتبقية</h3><table>${s.rem.map(t => `<tr class="click" data-t="${t.id}"><td>#${t.id}</td><td>${esc(t.title)}</td><td>${esc(NAME(t.assignee))}</td><td>${esc(ST[t.status])}</td></tr>`).join("") || "<tr><td>مفيش</td></tr>"}</table>
<h3 style="margin:12px 0 6px;font-size:15px">إنجازات موثّقة</h3><table>${ach.map(t => `<tr class="click" data-t="${t.id}"><td>#${t.id}</td><td>${esc(t.title)}</td><td>${fmtT(t.updatedAt)}</td></tr>`).join("") || "<tr><td>مفيش في الفترة</td></tr>"}</table>
<div class="note">مفيش تقييم أداء أو قرارات توظيف آلية — الأرقام دي عدّ للسجل بس.</div>` };
    openDetail("dp_" + d);
  }
  function deptIntel(M) {
    const PI = M && M.pipeline, Q = M && M.quotes, S = M && M.signed_contracts, H = M && M.integration_health, T = TASKS_ALL;
    const vq = ok(Q) ? (Q.list || []).filter(q => q.days_left != null && q.days_left >= 0) : [];
    const sales = ok(PI) ? `<div class="stat"><div><b>${PI.open_opportunities}</b>فرص مفتوحة</div><div><b>${ok(Q) ? vq.length : "—"}</b>عروض سارية</div><div><b>${ok(Q) ? vq.filter(q => q.state === "sent").length : "—"}</b>متبعتة</div><div><b>${ok(Q) ? vq.filter(q => q.days_left <= 7).length : "—"}</b>بتنتهي ≤7 أيام</div><div><b>${ok(S) ? (S.refs || []).length : "—"}</b>عقود الشهر</div></div><div class="note">الاجتماعات والديمو ونسبة التحويل: مش متسجلة كمؤشر في CX-01 — غير متاحة.</div>` : NA();
    const sec = H ? `<table>${(H.integrations || []).map(i => `<tr><td>${esc(i.name)}</td><td><span class="chip ${i.status === "up" ? "ok" : i.status === "not_configured" ? "warn" : "bad"}">${esc(i.status)}</span></td></tr>`).join("")}<tr><td>تغيير المفاتيح</td><td><span class="chip ok">مفتاح الإدارة اتغير 30/11</span> <span class="chip warn">مفاتيح الأجهزة: مجدول</span></td></tr></table>` : NA();
    const aiT = T.filter(t => ["chatgpt", "claude"].includes(t.source));
    return panel("s12", "🧭 ذكاء الأقسام", "كل قسم بمصادره المتاحة فعلًا", `<div class="row">
<div><div class="mid">المبيعات</div>${sales}</div>
<div><div class="mid">المالية</div>${ok(M && M.receivables) ? `<div class="lbl">مستحق ${sar(M.receivables.open_receivables)} · التزامات ${sar(M.payables && M.payables.open_payables)} · رواتب ${ok(M.payroll) ? sar(M.payroll.net_payroll) : '<span class="na">غير متاحة</span>'}</div><div class="note">التفاصيل في وضع C.</div>` : NA()}</div>
<div><div class="mid">التسويق</div>${NA("Metricool / Adspirer / الموقع مش متوصلين بالمقر لسه — مش هنعرض أرقام إعلانات من غير مصدر حي.")}</div>
<div><div class="mid">المشاريع والتنفيذ</div>${NA("مشاريع وساعات أودو (project/timesheet) مش ضمن CX-01 لسه.")}<div class="lbl">مهام القسم في السجل: ${T.filter(t => DEPT(t.assignee) === "impl").length}</div></div>
<div><div class="mid">الدعم الفني</div>${NA("تذاكر الدعم وبنوك الساعات مش ضمن CX-01 لسه.")}</div>
<div><div class="mid">الأمن والعمليات التقنية</div>${sec}</div>
<div><div class="mid">عمليات الذكاء الاصطناعي</div><div class="stat"><div><b>${aiT.length}</b>مهام ChatGPT/Claude</div><div><b>${aiT.filter(t => t.status === "done").length}</b>خلصت</div><div><b>${aiT.filter(t => t.status !== "done").length}</b>متبقية</div></div></div></div>`);
  }
  function taskCenter(F) {
    const c = (s) => F.filter(t => t.status === s).length; const d = today();
    const opt = (f, list) => `<select data-f="${f}">${list.map(([v, l]) => `<option value="${v}"${filt[f] === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    const srcs = [...new Set(TASKS_ALL.map(t => t.source || ""))];
    const fl = `<div class="fl">${opt("period", [["1", "النهارده"], ["7", "آخر 7 أيام"], ["30", "آخر 30 يوم"], ["all", "كل السجل"]])}${opt("dept", [["", "كل الأقسام"]].concat(DEPTL().map(x => [x.id, x.name])))}${opt("src", [["", "كل المصادر"]].concat(srcs.map(s => [s, SRC[s] || s || "غير محدد"])))}${opt("status", [["", "كل الحالات"]].concat(Object.entries(ST)))}${opt("obj", [["", "كل الأهداف"]].concat(Object.entries(OBJN)))}</div>`;
    const counters = `<div class="stat"><div><b>${F.length}</b>الإجمالي</div><div><b>${c("new")}</b>جديدة</div><div><b>${c("working") + c("approved")}</b>نشطة</div><div><b>${c("done")}</b>خلصت</div><div><b>${F.filter(t => !["done", "rejected"].includes(t.status)).length}</b>متبقية</div><div><b>${c("waiting")}</b>موافقة</div><div><b>${c("rejected")}</b>مرفوضة/متعطلة</div><div><b>${F.filter(overdue).length}</b>متأخرة</div><div><b>${F.filter(t => t.status === "done" && rDate(t.updatedAt) === d).length}</b>خلصت النهارده</div><div><b>${F.filter(t => rDate(t.createdAt) === d).length}</b>اتعملت النهارده</div></div>`;
    const tbl = `<div class="scroll" style="margin-top:8px"><table><tr><th>#</th><th>المهمة</th><th>القسم</th><th>المسؤول</th><th>المصدر</th><th>الهدف</th><th>الإنشاء</th><th>الموعد</th><th>الحالة</th><th>المرحلة</th><th>آخر نتيجة</th></tr>${F.map(t => `<tr class="click" data-t="${t.id}"><td>${t.id}</td><td>${esc(String(t.title).slice(0, 70))}</td><td>${esc(DNAME(DEPT(t.assignee)))}</td><td>${esc(NAME(t.assignee))}</td><td>${esc(SRC[t.source] || t.source || "—")}</td><td style="font-size:11px">${OBJN[OBJ(t)]}</td><td style="white-space:nowrap">${fmtT(t.createdAt)}</td><td>${t.due ? esc(t.due) : "—"}</td><td><span class="chip ${t.status === "done" ? "ok" : t.status === "waiting" ? "warn" : t.status === "rejected" ? "bad" : "fc"}">${esc(ST[t.status] || t.status)}</span></td><td style="font-size:11px">${esc(stageOf(t).n)}</td><td style="font-size:11px">${esc(String(t.report || "").split("\n")[0].slice(0, 80)) || "—"}</td></tr>`).join("")}</table></div>`;
    return panel("s12 gold", "📋 مركز تنفيذ المهام الرئيسي", "سجل HQ Tasks (آخر 80) — مفيش قاعدة بيانات مكررة", fl + counters + tbl);
  }
  function cycle(F) {
    const by = {}; CYCLE.forEach(s => by[s.k] = []); F.forEach(t => by[stageOf(t).k].push(t));
    const d = today(); by.create = F.filter(t => rDate(t.createdAt) === d);
    const doneT = F.filter(t => t.status === "done"); const avg = doneT.length ? doneT.reduce((s, t) => s + (new Date(t.updatedAt) - new Date(t.createdAt)), 0) / doneT.length / 36e5 : null;
    const sel = hiTask ? TASKS_ALL.find(t => t.id === hiTask) : null; const selK = sel ? stageOf(sel).k : null;
    const people = (arr) => [...new Set(arr.map(t => NAME(t.assignee)))].slice(0, 3).join("، ");
    const extra = { obj: `<span class="lbl">هدف ديسمبر + التفعيل</span>`, kpi: `<span class="lbl">CX-01 بيتحدث كل دقيقة ${lastM ? "· " + fmtT(lastM.as_of) : ""}</span>` };
    return panel("s12", "🔄 دورة التنفيذ الحية", `متوسط وقت الإنجاز ${avg == null ? "—" : avg.toFixed(1) + " ساعة"} · ${sel ? "متابع: #" + sel.id : "اضغط أي مهمة تشوف مكانها"}`, `<div class="cyc">${CYCLE.map(s => `<div class="st${selK === s.k ? " hit" : ""}"><div class="lbl">${s.n}</div>${extra[s.k] || `<b>${by[s.k].length}</b><span class="lbl">${esc(people(by[s.k])) || "—"}</span>`}${selK === s.k ? `<div class="chip warn">#${sel.id} هنا</div>` : ""}</div>`).join("")}</div>
<div class="note">المرحلة مستنتجة من حقول السجل الفعلية (الحالة، وجود نتيجة، ملاحظة الموافقة، مهام مراجعة الجودة). «إنشاء مهمة» = اللي اتعملت النهارده. مفيش مرحلة بتتخترع لمهمة السجل مش بيدعمها.</div>`);
  }
  function collab(T) {
    const g = (s) => T.filter(t => (t.source || "") === s); const gpt = g("chatgpt"), cl = g("claude"), oth = T.filter(t => !["chatgpt", "claude"].includes(t.source || ""));
    const qa = gpt.filter(isQA); const lastG = gpt.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
    const H = lastM && lastM.integration_health; const br = H && (H.integrations || []).find(i => i.name === "cloudflare_bridge_worker");
    const row = (n, a) => `<tr><td>${n}</td><td>${a.length}</td><td>${a.filter(t => t.status === "done").length}</td><td>${a.filter(t => !["done", "rejected"].includes(t.status)).length}</td></tr>`;
    return panel("s6", "🤝 مراقب تعاون ChatGPT + Claude", "من حقل المصدر والأدلة", `<div class="note" style="opacity:.85;margin:0 0 6px">ChatGPT: ذكاء استراتيجي ومراجعة جودة · Claude: تنفيذ تقني وتشغيلي (منسّق حسام) · الموظفين الافتراضيين: تشغيل الأقسام · الفريق الحقيقي: التنفيذ والعملاء</div>
<div class="cyc" style="margin-bottom:8px">${["توصية ChatGPT", "سجل HQ Tasks", "موظف افتراضي", "تنسيق Claude", "النتيجة", "الأدلة", "مراجعة ChatGPT", "غرفة القيادة"].map(x => `<div class="st" style="flex-basis:80px;padding:6px"><span class="lbl">${x}</span></div>`).join("")}</div>
<table><tr><th>المصدر</th><th>مهام</th><th>خلصت</th><th>متبقية</th></tr>${row("ChatGPT", gpt)}${row("Claude", cl)}${row("مصادر تانية (المالك/المقر)", oth)}</table>
<div class="stat" style="margin-top:8px"><div><b>${gpt.filter(t => t.report).length + cl.filter(t => t.report).length}</b>تقارير</div><div><b>${qa.length}</b>مراجعات جودة</div><div><b>${qa.filter(t => t.status === "done").length}</b>تصحيحات خلصت</div><div><b>${T.filter(t => t.status === "proposed").length}</b>توصيات مستنية</div><div><b class="na" style="font-size:14px">غير موثّق</b>الأثر المالي</div></div>
<div class="note">آخر تفاعل من ChatGPT: ${lastG ? "#" + lastG.id + " · " + fmtT(lastG.createdAt) : "—"} · الجسر: ${br ? (br.status === "up" ? "شغال" : br.status) : "غير معروف"}. ChatGPT بيشتغل لما حد يكلّمه — مش بيشتغل لوحده؛ التشغيل الذاتي 24/7 عند منسّق حسام (Claude). مفيش حالة «بيفكر الآن» من غير سجل تنفيذ.</div>`);
  }
  function timeline(T, M) {
    const ev = [];
    T.forEach(t => { ev.push({ at: t.createdAt, s: SRC[t.source] || t.source || "—", who: NAME(t.assignee), d: DNAME(DEPT(t.assignee)), ty: "مهمة جديدة", r: "#" + t.id + " " + t.title, id: t.id });
      if (t.status === "done") ev.push({ at: t.updatedAt, s: "منسّق حسام", who: NAME(t.assignee), d: DNAME(DEPT(t.assignee)), ty: "اكتمال + أدلة", r: "#" + t.id + " " + t.title, id: t.id });
      if (t.approval_note) ev.push({ at: t.updatedAt, s: "المالك", who: "أحمد", d: "الإدارة", ty: "قرار تنفيذي", r: "#" + t.id + " " + t.approval_note, id: t.id }); });
    if (M && ok(M.signed_contracts)) (M.signed_contracts.refs || []).forEach(r => ev.push({ at: M.as_of, s: "أودو", who: "المبيعات", d: "المبيعات", ty: "عقد موقّع (الشهر)", r: r }));
    ev.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    return panel("s6", "🕒 الخط الزمني التنفيذي", ev.length + " حدث موثّق", `<div class="scroll"><table><tr><th>الوقت</th><th>النوع</th><th>المصدر</th><th>المسؤول</th><th>القسم</th><th>السجل</th></tr>${ev.slice(0, 60).map(e => `<tr${e.id ? ` class="click" data-t="${e.id}"` : ""}><td style="white-space:nowrap">${fmtT(e.at)}</td><td>${esc(e.ty)}</td><td>${esc(e.s)}</td><td>${esc(e.who)}</td><td style="font-size:11px">${esc(e.d)}</td><td style="font-size:11px" class="${e.id ? "" : "pv"}">${esc(String(e.r).slice(0, 90))}</td></tr>`).join("")}</table></div><div class="note">أحداث الاجتماعات والمدفوعات الفردية والنشر التسويقي والأمن مش متاحة كسجل أحداث لسه.</div>`);
  }
  function team(M) {
    const PE = M && M.people;
    return panel("s6", "🧑‍💼 الفريق الحقيقي — أنشطة أودو", ok(PE) ? PE.total_open + " نشاط مفتوح" : "", ok(PE) ? `<div class="scroll"><table><tr><th>الموظف</th><th>مفتوح</th><th>متأخر</th><th>النهارده</th><th>الجاي</th></tr>${PE.users.map(u => `<tr><td>${esc(u.user)}</td><td>${u.open}</td><td>${u.overdue ? `<span class="chip bad">${u.overdue}</span>` : 0}</td><td>${u.due_today}</td><td style="font-size:11px" class="pv">${u.next ? esc(u.next.date + " — " + u.next.summary) : "—"}</td></tr>`).join("")}</table></div><div class="note">الحضور والانصراف: غير متاح (مش متسجل في أودو). مفيش تقييمات أداء آلية.</div>` : NA());
  }
  function decisions(waiting, proposed, RK, compact) {
    const list = waiting.concat(proposed);
    const body = `<div class="stat"><div><b>${waiting.length}</b>مستنية قرارك</div><div><b>${proposed.length}</b>توصيات</div><div><b>${RK.filter(r => r.level === "high").length}</b>مخاطر عالية</div></div>
<div class="${compact ? "" : "scroll"}" style="margin-top:6px"><table><tr><th>القرار</th><th>القسم</th><th>الطالب</th><th>التوصية / السبب</th><th>الحالة</th></tr>${list.slice(0, compact ? 4 : 30).map(t => `<tr class="click" data-t="${t.id}"><td>#${t.id} ${esc(String(t.title).slice(0, 50))}</td><td style="font-size:11px">${esc(DNAME(DEPT(t.assignee)))}</td><td>${esc(NAME(t.assignee))}${t.source === "chatgpt" ? " ← ChatGPT" : ""}</td><td style="font-size:11px">${esc(String(t.report || t.details || "").split("\n")[0].slice(0, 110))}</td><td><span class="chip warn">${esc(ST[t.status])}</span></td></tr>`).join("") || `<tr><td colspan="5">مفيش حاجة مستنياك دلوقتي.</td></tr>`}</table></div>
<div class="note">اضغط القرار ← موافق / رفض / اطلب معلومات / اطلب تعديل / أجّل. التكلفة والمخاطر والموعد بتظهر في تفاصيل المهمة لما الموظف يكتبها؛ مفيش تنفيذ حساس تلقائي.</div>`;
    return panel(compact ? "gold" : "s5 gold", "⚖️ مركز القرار والموافقات", "", body);
  }
  function health(M, compact) {
    const H = M && M.integration_health; const NM = { odoo_read_only_api: "أودو (قراءة)", cloudflare_bridge_worker: "الجسر v0.6", hq_tasks_registry: "سجل المهام", n8n: "n8n", bank_statement_feed: "كشوف البنك" };
    const rows = (H ? H.integrations : []).map(i => `<tr><td>${esc(NM[i.name] || i.name)}</td><td><span class="chip ${i.status === "up" ? "ok" : i.status === "not_configured" ? "warn" : "bad"}">${esc(i.status === "up" ? "شغال" : i.status === "not_configured" ? "مش متضبط" : i.status === "degraded" ? "جزئي" : "واقف")}</span></td>${compact ? "" : `<td style="font-size:11px">${esc(i.detail || "")}</td>`}</tr>`).join("");
    return panel(compact ? "" : "s6", "🩺 صحة الأنظمة", H ? "فحص حي " + fmtT(H.checked_at) : "", `<table>${rows || `<tr><td>n8n / أودو</td><td><span class="chip bad">غير متصل</span></td></tr>`}<tr><td>النسخ الاحتياطي</td><td><span class="chip ok">مجدول أسبوعيًا</span></td>${compact ? "" : '<td style="font-size:11px">الجمعة 4:11 ص على Drive — آخر نسخة ناجحة: غير مسجّلة في الفحص</td>'}</tr><tr><td>تيليجرام / غزل</td><td><span class="chip na">غير مراقب</span></td>${compact ? "" : "<td></td>"}</tr><tr><td>Metricool / Adspirer</td><td><span class="chip na">غير مراقب</span></td>${compact ? "" : "<td></td>"}</tr></table>`);
  }
  function oppTable(list) { return `<table><tr><th>الفرصة</th><th>المرحلة</th><th>المندوب</th><th>القيمة</th><th>الاحتمال</th><th>النشاط الجاي</th></tr>${list.map(o => `<tr><td class="pv">${esc(o.name)}</td><td>${esc(o.stage)}</td><td>${esc(o.salesperson || "—")}</td><td class="pv">${f0(o.expected_revenue)}</td><td>${o.probability == null ? "—" : Math.round(o.probability) + "%"}</td><td style="font-size:11px">${esc(o.next_activity || "—")}</td></tr>`).join("")}</table>`; }
  function qCat(q) { if (q.days_left == null) return ["محتاج تأهيل", "fc"]; if (q.days_left < 0) return ["منتهي", "bad"]; if (q.days_left <= 3) return ["بينتهي قريب جدًا", "bad"]; if (q.days_left <= 7) return [q.state === "sent" ? "بينتهي قريب — متبعت" : "بينتهي قريب — مسودة محتاجة موافقتك", "warn"]; return q.state === "sent" ? ["تفاوض نشط", "ok"] : ["جاهز لقرارك (مسودة)", "warn"]; }
  function quoteTable(list) { return `<table><tr><th>العميل</th><th>العرض</th><th>الفرصة</th><th>القيمة قبل الضريبة</th><th>الحالة</th><th>المندوب</th><th>ينتهي</th><th>الفئة</th><th>الموافقة المطلوبة</th></tr>${list.slice().sort((a, b) => (a.days_left ?? 999) - (b.days_left ?? 999)).map(q => { const [c, k] = qCat(q); return `<tr><td class="pv">${esc(q.partner)}</td><td>${esc(q.ref)}</td><td>${q.opportunity_id ? "#" + esc(Array.isArray(q.opportunity_id) ? q.opportunity_id[0] : q.opportunity_id) : "—"}</td><td class="pv">${f0(q.amount_untaxed)}</td><td>${q.state === "sent" ? "متبعت" : "مسودة"}</td><td>${esc(q.salesperson || "—")}</td><td style="white-space:nowrap">${esc(q.validity_date || "—")}${q.days_left != null ? ` (${q.days_left})` : ""}</td><td><span class="chip ${k}">${c}</span></td><td style="font-size:11px">${q.days_left < 0 ? "تمديد أو قفل — أحمد" : q.state === "draft" ? "إرسال — أحمد" : "متابعة حسم"}</td></tr>`; }).join("")}</table>`; }
  function warRoom(M) {
    const Q = M && M.quotes, PI = M && M.pipeline, S = M && M.signed_contracts;
    if (!ok(Q)) return panel("s12", "⚔️ غرفة حرب المبيعات", "", NA());
    const list = Q.list || []; const cats = {}; list.forEach(q => { const c = qCat(q)[0]; cats[c] = (cats[c] || 0) + 1; });
    return panel("s12 gold", "⚔️ غرفة حرب المبيعات — عروض وفرص ديسمبر", `محدّث من أودو ${fmtT(M.as_of)} · سارية ${f0(Q.valid_total_untaxed)} · منتهية ${f0(Q.expired_total_untaxed)} ر.س`, `<div class="fl">${Object.entries(cats).map(([c, n]) => `<span class="chip fc">${esc(c)}: ${n}</span>`).join(" ")} <span class="chip ok">موقّع: ${ok(S) ? (S.refs || []).length : "—"}</span> <span class="chip na">خسرانة: غير متاح في CX-01</span></div>
<div class="scroll">${quoteTable(list)}</div>
<div class="note">القيم الكبيرة مش بتتصنف «احتمال عالي» تلقائيًا. آخر تواصل وتاريخ القرار المتوقع وعائق كل عرض: في تقارير مهام 121 و123 (اضغط من مركز المهام). الإرسال والتمديد بموافقة أحمد بس.</div>
${ok(PI) ? `<h2 style="margin:10px 0 6px;font:600 14px var(--display);color:#e8d9a8">أكبر فرص CRM المفتوحة (توقّع — مش إيراد)</h2><div class="scroll">${oppTable(PI.top_opportunities || [])}</div>` : ""}`);
  }
  function finance(M) {
    const C = M && M.cash_collection, F = M && M.cash_flow, R = M && M.receivables, P = M && M.payables, E = M && M.expenses, Y = M && M.payroll, FC = M && M.cash_forecast, RK = (M && M.risks) || [];
    if (!M) return panel("s12", "💹 الحركة المالية والتدفق النقدي", "", NA());
    return panel("s12", "💹 الحركة المالية والتدفق النقدي", `أودو · الفترة ${esc(M.period && M.period.from)} → ${esc(M.period && M.period.to)}`, `<div class="row">
<div><div class="lbl">قيمة العقود الموقّعة</div><div class="mid">${ok(M.signed_contracts) ? sar(M.signed_contracts.signed_contracts_untaxed) : sar(null)}</div><span class="chip ok">فعلي</span></div>
<div><div class="lbl">إيراد مفوتر</div><div class="mid">${ok(M.kpis) ? sar(M.kpis.invoiced_untaxed) : sar(null)}</div><span class="chip ok">محاسبي</span></div>
<div><div class="lbl">مدفوعات عملاء مسجّلة</div><div class="mid">${ok(C) ? sar(C.cash_collected) : sar(null)}</div><span class="chip warn">مسجّل — مش بنك</span></div>
<div><div class="lbl">مدفوعات تحت التحصيل</div><div class="mid">${ok(C) ? sar(C.in_process_not_confirmed) : sar(null)}</div><span class="chip warn">غير مؤكد</span></div>
<div><div class="lbl">كاش مطابق مع البنك</div><div class="mid na">غير متاح</div><span class="chip na">BANK-RECONCILED CASH UNAVAILABLE</span></div></div>
<div class="row" style="margin-top:10px"><div>${ok(F) ? `<div class="lbl">داخل / خارج (الشهر)</div>${hbars([{ l: "داخل", v: F.cash_in, c: "#2bb07a" }, { l: "خارج", v: F.cash_out, c: "#c2334a" }])}<div class="lbl">الصافي ${sar(F.net)}</div>` : NA()}</div>
<div>${ok(FC) ? `<div class="lbl">توقع 30 يوم <span class="chip fc">توقّع</span></div>${hbars([{ l: "داخل متوقع", v: (FC.expected_in || 0) + (FC.overdue_in || 0), c: "#2bb07a" }, { l: "خارج متوقع", v: (FC.expected_out || 0) + (FC.overdue_out || 0), c: "#c2334a" }])}<div class="lbl">لو كله اتدفع في ميعاده ${sar(FC.net_if_all_paid_on_time)}</div>` : NA()}</div>
<div><div class="lbl">المستحقات / الالتزامات</div>${hbars([{ l: "على العملاء", v: ok(R) ? R.open_receivables : null, c: "#7c4dff" }, { l: "متأخر عملاء", v: ok(R) ? R.overdue_receivables : null, c: "#f5a524" }, { l: "للموردين", v: ok(P) ? P.open_payables : null, c: "#c2334a" }, { l: "مصروفات الشهر", v: ok(E) ? E.vendor_bills_untaxed : null, c: "#8a6a1f" }, { l: "رواتب الشهر", v: ok(Y) ? Y.net_payroll : null, c: "#5b3d94" }])}</div>
<div><div class="lbl">مخاطر مالية موثّقة</div>${RK.length ? RK.map(r => `<div class="note" style="opacity:1;font-size:12px">${r.level === "high" ? "🔴" : r.level === "medium" ? "🟠" : "🟣"} <span class="pv">${esc(r.text)}</span></div>`).join("") : '<div class="lbl">مفيش مخاطر مرصودة.</div>'}</div></div>
<div class="note">التدفقات اليومية والأسبوعية، وتوقع 13 أسبوع، وتقويم الالتزامات بالتواريخ: غير متاحة في CX-01 لسه. بند سري عند أحمد مستبعد من التحصيل ومطابقته المحاسبية معلّقة لحين تأكيد الإيداع.</div>`);
  }

  // ---------- load / refresh ----------
  async function load() {
    $("cxasof").textContent = "جاري التحديث…";
    const [tr, mr] = await Promise.allSettled([fetch(TASKS, { cache: "no-store" }).then(r => r.ok ? r.json() : Promise.reject(r.status)), fetch(METRICS, { cache: "no-store" }).then(r => r.ok ? r.json() : Promise.reject(r.status))]);
    if (tr.status === "fulfilled") { const l = Array.isArray(tr.value) ? tr.value : (tr.value && tr.value.data) || []; TASKS_ALL = l.filter(x => x && x.id != null).map(x => Object.assign({}, x, { id: Number(x.id) })).sort((a, b) => b.id - a.id); }
    if (mr.status === "fulfilled" && mr.value) { lastM = mr.value; lastOkAt = Date.now(); }
    const stale = !lastOkAt || Date.now() - lastOkAt > 3 * REFRESH_MS;
    const lv = $("cxlive"); lv.classList.toggle("stale", stale); lv.querySelector("span").textContent = stale ? (lastOkAt ? "بيانات قديمة — بنحاول نعيد الاتصال" : "أودو غير متصل") : "مباشر — تحديث كل دقيقة";
    render(stale && lastOkAt ? lastM : (mr.status === "fulfilled" ? lastM : (lastOkAt ? lastM : null)));
    const M = lastM;
    $("cxasof").textContent = (M ? `أودو: ${fmtT(M.as_of)} · ${M.company || ""} · ${M.currency || ""}` : "أودو غير متصل — المؤشرات المالية غير متاحة") + ` · المهام: ${tr.status === "fulfilled" ? TASKS_ALL.length + " مهمة" : "غير متاح"} · آخر محاولة ${fmtT(new Date().toISOString())}`;
  }
  function tick() { const c = $("cxclock"); if (c) c.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " الرياض"; }
  setInterval(tick, 1000); tick();
  function setMode(m) { box.dataset.mode = m; box.querySelectorAll(".tb [data-m]").forEach(b => b.classList.toggle("on", b.dataset.m === m)); render(lastM); box.scrollTop = 0; }
  box.querySelectorAll(".tb [data-m]").forEach(b => b.onclick = () => setMode(b.dataset.m));
  let timer = null, rot = null, lastAct = 0;
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(ev => box.addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true }));
  $("cxrot").onclick = () => { if (rot) { clearInterval(rot); rot = null; $("cxrot").classList.remove("on"); $("cxrot").textContent = "▶ عرض تلقائي"; return; } $("cxrot").classList.add("on"); $("cxrot").textContent = "⏸ إيقاف العرض"; lastAct = 0; rot = setInterval(() => { if (Date.now() - lastAct < IDLE_MS || modal.classList.contains("on")) return; const o = ["A", "B", "C"]; setMode(o[(o.indexOf(box.dataset.mode) + 1) % 3]); }, ROTATE_MS); };
  $("cxpriv").onclick = () => { box.classList.toggle("priv"); modal.classList.toggle("priv", box.classList.contains("priv")); $("cxpriv").classList.toggle("on", box.classList.contains("priv")); };
  function bgOn() { const v = $("cxbg"); if (!v.src) { const vid = G("VID"); v.src = vid ? vid("data") : "vdata.mp4"; v.oncanplay = () => v.classList.add("on"); } v.play().catch(() => {}); }
  function open() { bgOn(); box.classList.add("on"); document.documentElement.style.overflow = "hidden"; load(); clearInterval(timer); timer = setInterval(() => { if (box.classList.contains("on") && !document.hidden) load(); }, REFRESH_MS); if (location.hash !== "#command") history.pushState({ cx: 1 }, "", "#command"); }
  function close() { try { $("cxbg").pause(); } catch (e) {} maxP = null; box.classList.remove("on"); document.documentElement.style.overflow = ""; clearInterval(timer); if (rot) $("cxrot").onclick(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (location.hash === "#command") history.replaceState(null, "", location.pathname + location.search.replace(/[?&]ops=1/, "")); }
  $("cxclose").onclick = close; $("cxref").onclick = load;
  addEventListener("popstate", () => { if (box.classList.contains("on") && location.hash !== "#command") close(); });
  addEventListener("keydown", (e) => { if (!box.classList.contains("on")) return; if (e.key === "Escape") { if (modal.classList.contains("on")) modal.classList.remove("on"); else if (maxP) { maxP = null; render(lastM); } } });
  $("cxfs").onclick = () => { if (!document.fullscreenElement) box.requestFullscreen && box.requestFullscreen().catch(() => {}); else document.exitFullscreen(); };
  // privacy blur inside modal too
  const st2 = document.createElement("style"); st2.textContent = "#cxm.priv .pv{filter:blur(7px)}"; document.head.appendChild(st2);

  // ---------- door on the HQ map + shortcut in the CEO office ----------
  function mountDoor() {
    const corr = document.getElementById("corr"); if (corr && !document.getElementById("cxdoor")) {
      const d = document.createElement("button"); d.id = "cxdoor"; d.type = "button"; d.setAttribute("aria-label", "ادخل غرفة القيادة والسيطرة المركزية");
      d.innerHTML = `<div class="in"><div class="mini"><i class="w2"></i><i></i><i class="h2"></i><i></i><i></i><i></i><i class="w2"></i><i></i><i></i><i></i><i class="w2"></i></div><div><span class="en">COREX GLOBAL COMMAND CENTER</span><b>🛰️ غرفة القيادة والسيطرة المركزية</b><small>الشاشة الرقمية الكبيرة: الهدف، الفلوس، الأقسام، المهام، الخطة، تعاون ChatGPT وClaude، والقرارات — في مكان واحد.</small></div><span class="go">ادخل الغرفة ←</span></div>`;
      d.onclick = open; corr.insertBefore(d, corr.firstChild);
    }
    const bar = document.querySelector("#room .roombar"); if (!bar) return;
    let b = document.getElementById("cxgo"); const isOwner = (typeof G("cur") !== "undefined" && G("cur") === "owner");
    if (isOwner && !b) { b = document.createElement("button"); b.id = "cxgo"; b.textContent = "🛰️ غرفة القيادة"; b.onclick = open; bar.appendChild(b); }
    if (!isOwner && b) b.remove();
  }
  setInterval(mountDoor, 700); mountDoor();
  if (/[?&](ops|cmd)=1/.test(location.search) || location.hash === "#command" || location.hash === "#ops") setTimeout(open, 1200);
  window.CXCMD = { open, close, setMode };
})();
