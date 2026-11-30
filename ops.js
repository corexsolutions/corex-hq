/* COREX LIVE OPERATIONS ROOM — digital wall inside the CEO office.
   Reuses the Command Center's authenticated backends (CX-01 read-only Odoo metrics + HQ Tasks registry).
   The page's fetch wrapper adds the device key. No business figures live in this public file:
   anything a backend does not return is shown as "غير متاح" — never as zero. */
(function () {
  const TASKS = "https://corex.app.n8n.cloud/webhook/hq-nd6gRyhyMRCI-tasks";
  const METRICS = "https://corex.app.n8n.cloud/webhook/cx01-metrics-review";
  const REFRESH_MS = 60000;
  const RUN_HOURS = [1, 3, 6, 9, 12, 15, 17, 19, 21, 23]; // Hossam orchestration 24/7 (Riyadh, minute 17) — policy 30/11
  const WIN = { from: 17, to: 3 }; // owner approval window (Riyadh)
  const NAMES = { hamad: 'حسام', shahd: 'منى', nada: 'ندى', khaled: 'كريم', reem: 'ياسمين', yousef: 'شريف', noura: 'دينا', lina: 'رانيا', sara: 'سلمى', fahad: 'حازم', majed: 'باسم', abdullah: 'عادل', haya: 'هبة', dana: 'نهى', sultan: 'مدحت', tarek: 'هشام', jood: 'مروة', rakan: 'إسلام', lama: 'نورهان', badr: 'تامر', rahaf: 'شيماء', nayef: 'أشرف', nasser: 'جمال', waleed: 'أيمن', rima: 'إيمان', omar: 'عمر', ziad: 'زياد', chatgpt: 'ChatGPT', claude: 'Claude' };
  const ST = { new: 'جديدة', working: 'شغالين عليها', waiting: 'مستنية موافقتك', proposed: 'مقترح', approved: 'اتوافق عليها', rejected: 'اترفضت', done: 'خلصت' };
  const css = `
#opsbtn{background:linear-gradient(135deg,#8a6a1f,#d4af37);color:#1a1030;border:0;border-radius:999px;padding:9px 16px;font:700 14px var(--display);cursor:pointer;box-shadow:0 6px 18px rgba(212,175,55,.35);margin-inline-start:8px}
#opsx{position:fixed;inset:0;z-index:9100;display:none;background:radial-gradient(1400px 700px at 85% -10%,#3b1c7a 0,#120a24 55%,#07040f 100%);color:#f2ecff;font-family:var(--body);overflow:auto}
#opsx.on{display:block}
#opsx .w{padding:18px clamp(12px,2vw,28px) 50px;max-width:2200px;margin:0 auto}
#opsx .top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:1px solid #d4af3740;padding-bottom:12px}
#opsx .brand{font:600 11px system-ui;letter-spacing:4px;color:#d4af37}
#opsx h1{margin:0;font:700 clamp(20px,2.2vw,34px) var(--display)}
#opsx .clock{font:700 clamp(18px,1.8vw,28px) var(--display);color:#d4af37;margin-inline-start:auto;direction:ltr}
#opsx .asof{font-size:12px;opacity:.7}
#opsx .tb button{background:#ffffff12;border:1px solid #ffffff30;color:#fff;border-radius:10px;padding:8px 12px;cursor:pointer;font:600 13px var(--display)}
#opsx .live{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#7ee2b8}#opsx .live i{width:8px;height:8px;border-radius:50%;background:#7ee2b8;box-shadow:0 0 10px #7ee2b8;animation:opsp 1.6s infinite}
@keyframes opsp{50%{opacity:.3}}
#opsx .wall{display:grid;grid-template-columns:repeat(12,1fr);gap:14px;margin-top:16px}
#opsx .p{grid-column:span 4;background:linear-gradient(180deg,#ffffff10,#ffffff05);border:1px solid #ffffff1f;border-radius:18px;padding:16px;position:relative;min-width:0}
#opsx .p.s3{grid-column:span 3}#opsx .p.s6{grid-column:span 6}#opsx .p.s8{grid-column:span 8}#opsx .p.s12{grid-column:span 12}
#opsx .p.gold{border-color:#d4af3766;box-shadow:inset 0 0 0 1px #d4af3722,0 10px 40px #00000040}
#opsx .p h2{margin:0 0 10px;font:600 14px var(--display);color:#e8d9a8;display:flex;align-items:center;gap:8px}
#opsx .p h2 small{margin-inline-start:auto;font:400 11px var(--body);color:#ffffff80}
#opsx .big{font:700 clamp(28px,3vw,52px) var(--display);line-height:1.1}
#opsx .mid{font:700 clamp(18px,1.6vw,26px) var(--display)}
#opsx .lbl{font-size:12px;opacity:.72}
#opsx .na{font:600 15px var(--display);color:#f5c26b}
#opsx .row{display:flex;gap:16px;flex-wrap:wrap}#opsx .row>div{flex:1;min-width:120px}
#opsx .chip{display:inline-block;font-size:11px;padding:2px 8px;border-radius:999px;border:1px solid;margin-top:6px}
#opsx .ok{color:#7ee2b8;border-color:#7ee2b866}#opsx .warn{color:#f5c26b;border-color:#f5c26b66}#opsx .bad{color:#ff8a9a;border-color:#ff8a9a66}#opsx .fc{color:#b9a4ff;border-color:#b9a4ff66}
#opsx table{width:100%;border-collapse:collapse;font-size:13px}#opsx td,#opsx th{padding:7px 6px;border-bottom:1px solid #ffffff12;text-align:start;vertical-align:top}#opsx th{font-weight:600;color:#e8d9a8;font-size:12px}
#opsx .tl{display:flex;flex-direction:column;gap:8px;max-height:360px;overflow:auto}
#opsx .tl div{border-inline-start:2px solid #d4af3766;padding-inline-start:10px;font-size:13px}
#opsx .tl b{font-family:var(--display)}#opsx .tl span{display:block;font-size:11px;opacity:.6}
#opsx .click{cursor:pointer}#opsx .click:hover{border-color:#d4af37aa}
#opsx .stat{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:8px}
#opsx .stat div{background:#ffffff0a;border-radius:12px;padding:10px;text-align:center}#opsx .stat b{display:block;font:700 24px var(--display)}
#opsx svg text{fill:#f2ecff;font-family:var(--body)}
#opsx .note{font-size:11px;opacity:.6;margin-top:8px;line-height:1.6}
#opsm{position:fixed;inset:0;z-index:9200;background:#000a;display:none;align-items:center;justify-content:center;padding:16px}#opsm.on{display:flex}
#opsm .b{background:#1b1030;border:1px solid #d4af3766;border-radius:16px;max-width:900px;width:100%;max-height:85vh;overflow:auto;padding:18px;color:#f2ecff}
#opsm h3{margin:0 0 10px;font:700 18px var(--display);color:#e8d9a8}#opsm pre{white-space:pre-wrap;font:13px/1.8 var(--body)}
@media(max-width:1100px){#opsx .p,#opsx .p.s3,#opsx .p.s6,#opsx .p.s8{grid-column:span 6}}
@media(max-width:700px){#opsx .p,#opsx .p.s3,#opsx .p.s6,#opsx .p.s8,#opsx .p.s12{grid-column:span 12}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const box = document.createElement("div"); box.id = "opsx"; box.setAttribute("dir", "rtl");
  box.innerHTML = `<div class="w"><div class="top"><div><div class="brand">COREX LIVE OPERATIONS ROOM</div><h1>غرفة العمليات الحية</h1><div class="asof" id="opsasof">جاري التحميل…</div></div>
<span class="live"><i></i>تحديث تلقائي كل دقيقة</span><div class="clock" id="opsclock"></div>
<div class="tb"><button id="opsref">تحديث</button> <button id="opsfs">ملء الشاشة</button> <button id="opsclose">رجوع ✕</button></div></div>
<div class="wall" id="opswall"></div></div>`;
  document.body.appendChild(box);
  const modal = document.createElement("div"); modal.id = "opsm"; modal.setAttribute("dir", "rtl"); modal.innerHTML = `<div class="b"><h3 id="opsmt"></h3><div id="opsmb"></div><p><button id="opsmc" style="margin-top:10px;background:#d4af37;border:0;border-radius:10px;padding:8px 16px;font:700 13px var(--display);cursor:pointer">إغلاق</button></p></div>`;
  document.body.appendChild(modal);
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const n = (x) => (x == null || isNaN(x)) ? null : Number(x);
  const sar = (x) => n(x) == null ? '<span class="na">غير متاح</span>' : Math.round(n(x)).toLocaleString("en-US") + ' <small style="font-size:.45em;opacity:.7">ر.س</small>';
  const ok = (sec) => sec && sec.status === "connected";
  const NA = (why) => `<div class="na">غير متاح</div><div class="note">${esc(why || "المصدر مش متصل — القيمة مش صفر")}</div>`;
  const fmtT = (iso) => { if (!iso) return "—"; const d = new Date(iso); return d.toLocaleString("ar-EG", { timeZone: "Asia/Riyadh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
  const riyadh = () => new Date(Date.now() + 3 * 3600e3);
  function nextRun() { const r = riyadh(); for (let add = 0; add < 48; add++) { const t = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth(), r.getUTCDate(), r.getUTCHours() + add, 17)); if (RUN_HOURS.includes(t.getUTCHours()) && t > r) return t; } return null; }
  const details = {};
  function openDetail(key) { const d = details[key]; if (!d) return; $("opsmt").textContent = d.t; $("opsmb").innerHTML = d.h; modal.classList.add("on"); }
  $("opsmc").onclick = () => modal.classList.remove("on"); modal.onclick = (e) => { if (e.target === modal) modal.classList.remove("on"); };
  function bars(items, max) { const W = 520, H = 22 * items.length + 10; max = max || Math.max(1, ...items.map(i => i.v || 0)); return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">${items.map((it, i) => { const w = Math.max(2, (W - 200) * (it.v || 0) / max); return `<text x="${W - 4}" y="${i * 22 + 16}" text-anchor="end" font-size="12">${esc(it.l)}</text><rect x="${W - 200 - w}" y="${i * 22 + 5}" width="${w}" height="14" rx="5" fill="${it.c || '#9b7bff'}"></rect><text x="${W - 206 - w}" y="${i * 22 + 16}" text-anchor="end" font-size="11" opacity=".85">${it.v == null ? 'غير متاح' : Math.round(it.v).toLocaleString('en-US')}</text>`; }).join("")}</svg>`; }
  function ring(pct, label) { const R = 54, C = 2 * Math.PI * R, p = Math.max(0, Math.min(1, pct || 0)); return `<svg viewBox="0 0 140 140" width="150" height="150"><circle cx="70" cy="70" r="${R}" stroke="#ffffff1a" stroke-width="12" fill="none"/><circle cx="70" cy="70" r="${R}" stroke="url(#opsg)" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C * p} ${C}" transform="rotate(-90 70 70)"/><defs><linearGradient id="opsg"><stop offset="0" stop-color="#7c4dff"/><stop offset="1" stop-color="#d4af37"/></linearGradient></defs><text x="70" y="74" text-anchor="middle" font-size="24" font-weight="700">${Math.round(p * 100)}%</text><text x="70" y="96" text-anchor="middle" font-size="10" opacity=".7">${esc(label)}</text></svg>`; }
  function panel(cls, title, sub, body, key) { return `<div class="p ${cls}${key ? ' click' : ''}"${key ? ` data-k="${key}"` : ''}><h2>${title}${sub ? `<small>${sub}</small>` : ''}</h2>${body}</div>`; }

  async function load() {
    $("opsasof").textContent = "جاري التحديث…";
    const [tr, mr] = await Promise.allSettled([fetch(TASKS).then(r => r.ok ? r.json() : []), fetch(METRICS).then(r => r.ok ? r.json() : null)]);
    const tasks = tr.status === "fulfilled" && Array.isArray(tr.value) ? tr.value : [];
    const M = mr.status === "fulfilled" ? mr.value : null;
    const out = [];
    const hr = riyadh().getUTCHours(); const winOpen = hr >= WIN.from || hr < WIN.to;
    const pend = tasks.filter(t => t.status === 'waiting').length;
    out.push(`<div class="p s12" style="display:flex;gap:18px;flex-wrap:wrap;align-items:center;border-color:${winOpen ? '#7ee2b866' : '#d4af3766'}"><div><div class="lbl">حالة التشغيل</div><div class="mid">🟢 الشركة شغالة 24/7</div></div><div><div class="lbl">نافذة قرارات المالك (5 م – 3 الفجر)</div><div class="mid">${winOpen ? '🟢 مفتوحة — القرارات بتتعرض عليك' : '⏸️ مقفولة — القرارات متخزنة لحد 5 م'}</div></div><div><div class="lbl">قرارات مستنياك</div><div class="mid">${pend}</div></div><div style="flex:2;min-width:260px" class="note">الموظفين الافتراضيين والتحليل ومهام ChatGPT شغالين طول اليوم. أي إجراء حساس (فلوس، عملاء، عقود، أمان، نشر) بيستنى موافقتك. الطوارئ الحرجة بس بتوصلك برا النافذة (🚨).</div></div>`);
    // ---------- Financial intelligence ----------
    const T = M && M.december_target, S = M && M.signed_contracts;
    if (T && ok(S)) {
      const ach = T.active ? (T.achieved || 0) : 0;
      out.push(panel("s6 gold", "🎯 هدف ديسمبر — 100,000 ر.س عقود موقّعة (قبل الضريبة)", "أودو مباشر", `<div class="row" style="align-items:center"><div style="flex:0">${ring(ach / T.target, T.active ? 'من الهدف' : 'يبدأ 1 ديسمبر')}</div>
<div><div class="lbl">المحقق</div><div class="big">${T.active ? sar(ach) : '<span class="mid">يبدأ العدّ 1/12</span>'}</div><div class="lbl" style="margin-top:6px">الباقي</div><div class="mid">${sar(T.remaining)}</div></div>
<div><div class="lbl">المطلوب يوميًا</div><div class="mid">${sar(T.daily_required)}</div><div class="lbl" style="margin-top:6px">الأيام الفاضلة</div><div class="mid">${T.days_left}</div><div class="lbl" style="margin-top:6px">الخطة لحد النهارده</div><div class="mid">${sar(T.plan_to_date)}</div></div></div>
${bars((T.weekly_plan || []).map(w => ({ l: 'أسبوع ' + w.week + ' (حتى ' + w.to.slice(8) + '/12)', v: w.cumulative, c: '#5b3d94' })).concat([{ l: 'الفعلي حتى الآن', v: T.active ? ach : 0, c: '#d4af37' }]), 100000)}
<div class="note">الخطة الأسبوعية تراكمية (25/50/75/100 ألف). الفعلي = أوامر بيع مؤكدة في أودو خلال ديسمبر.</div>`, "target"));
      details.target = { t: "العقود الموقّعة (الشهر الحالي)", h: `<pre>${esc((S.refs || []).join("\n") || "مفيش عقود موقّعة في الفترة")}\n\n${esc(S.definition)}</pre>` };
    } else out.push(panel("s6 gold", "🎯 هدف ديسمبر — 100,000 ر.س", "", NA()));
    const C = M && M.cash_collection, F = M && M.cash_flow;
    out.push(panel("s3", "💰 التحصيل والسيولة", "مسجّل في أودو", ok(C) ? `<div class="lbl">مدفوعات محصّلة (الشهر)</div><div class="big">${sar(C.cash_collected)}</div>
<div class="lbl" style="margin-top:6px">تحت التحصيل (غير مؤكد)</div><div class="mid">${sar(C.in_process_not_confirmed)}</div>
<div class="lbl" style="margin-top:6px">كاش مطابق مع البنك</div><div class="na">غير متاح</div><div class="note">مفيش كشوف بنك متسجلة في أودو.</div>` : NA()));
    out.push(panel("s3", "🔁 الداخل والخارج", "الشهر الحالي", ok(F) ? bars([{ l: 'داخل', v: F.cash_in, c: '#2bb07a' }, { l: 'خارج', v: F.cash_out, c: '#c2334a' }]) + `<div class="lbl" style="margin-top:6px">الصافي</div><div class="mid">${sar(F.net)}</div><div class="note">مدفوعات مسجّلة في أودو، مش كشف بنك.</div>` : NA()));
    const R = M && M.receivables, P = M && M.payables;
    out.push(panel("s3", "📥 المستحق على العملاء", "", ok(R) ? `<div class="big">${sar(R.open_receivables)}</div><div class="lbl">${R.open_invoices_count} فاتورة · متأخر ${Math.round(R.overdue_receivables).toLocaleString('en-US')}</div><span class="chip ${R.overdue_receivables > 0 ? 'warn' : 'ok'}">مستحق خلال 30 يوم: ${Math.round(R.due_next_30_days || 0).toLocaleString('en-US')}</span>` : NA()));
    out.push(panel("s3", "📤 المستحق للموردين", "", ok(P) ? `<div class="big">${sar(P.open_payables)}</div><div class="lbl">${P.open_bills_count} فاتورة مورد · متأخر ${Math.round(P.overdue_payables).toLocaleString('en-US')}</div><span class="chip ${P.overdue_payables > 0 ? 'warn' : 'ok'}">مستحق خلال 30 يوم: ${Math.round(P.due_next_30_days || 0).toLocaleString('en-US')}</span>` : NA(), ok(P) ? "pay" : null));
    if (ok(P)) details.pay = { t: "أكبر فواتير الموردين المفتوحة", h: `<table><tr><th>الفاتورة</th><th>المورد</th><th>المبلغ</th><th>الاستحقاق</th></tr>${(P.top || []).map(b => `<tr><td>${esc(b.ref)}</td><td>${esc(b.partner)}</td><td>${Math.round(b.amount).toLocaleString('en-US')}</td><td>${esc(b.due || '—')}</td></tr>`).join('')}</table>` };
    const E = M && M.expenses, Y = M && M.payroll;
    out.push(panel("s3", "🧾 المصروفات التشغيلية", "فواتير موردين الشهر", ok(E) ? `<div class="big">${sar(E.vendor_bills_untaxed)}</div><div class="lbl">${E.bills_count} فاتورة</div><div class="note">المصروفات المسجلة كقيود يومية بس مش داخلة.</div>` : NA()));
    out.push(panel("s3", "👥 الرواتب", "الشهر الحالي", ok(Y) ? `<div class="big">${sar(Y.net_payroll)}</div><div class="lbl">${Y.payslips_count} قسيمة</div>` : NA("مفتاح القراءة الحالي مش مسموحله يقرا الرواتب، أو مفيش قسائم للشهر.")));
    const FC = M && M.cash_forecast;
    out.push(panel("s3", "🔮 توقع الكاش 30 يوم", "توقّع — مش كاش", ok(FC) ? bars([{ l: 'داخل متوقع', v: (FC.expected_in || 0) + (FC.overdue_in || 0), c: '#2bb07a' }, { l: 'خارج متوقع', v: (FC.expected_out || 0) + (FC.overdue_out || 0), c: '#c2334a' }]) + `<div class="lbl" style="margin-top:6px">الصافي لو كله اتدفع في ميعاده</div><div class="mid">${sar(FC.net_if_all_paid_on_time)}</div><span class="chip fc">توقع من تواريخ الاستحقاق</span><div class="note">الرواتب والمصروفات من غير فواتير مش داخلة.</div>` : NA()));
    const RK = (M && M.risks) || [];
    out.push(panel("s3", "⚠️ المخاطر المالية", RK.length + " تنبيه", RK.length ? `<div class="tl">${RK.map(r => `<div style="border-color:${r.level === 'high' ? '#ff8a9a' : r.level === 'medium' ? '#f5c26b' : '#b9a4ff'}">${esc(r.text)}</div>`).join('')}</div>` : (M ? '<div class="lbl">مفيش مخاطر مرصودة.</div>' : NA())));
    // ---------- Revenue recovery ----------
    const Q = M && M.quotes, PI = M && M.pipeline;
    if (ok(Q)) {
      const rd = (q) => q.days_left == null ? ['—', 'fc'] : q.days_left < 0 ? ['منتهي — محتاج تمديد', 'bad'] : q.state === 'sent' ? ['متبعت — جاهز للحسم', 'ok'] : ['مسودة — محتاج موافقتك للإرسال', 'warn'];
      out.push(panel("s8 gold", "🚀 استرداد الإيراد — عروض الأسعار المفتوحة", `سارية ${Math.round(Q.valid_total_untaxed).toLocaleString('en-US')} · منتهية ${Math.round(Q.expired_total_untaxed).toLocaleString('en-US')} ر.س`, `<table><tr><th>العرض</th><th>العميل</th><th>القيمة (قبل الضريبة)</th><th>ينتهي</th><th>المسؤول</th><th>الجاهزية</th></tr>${(Q.list || []).map(q => { const [t, c] = rd(q); return `<tr><td>${esc(q.ref)}</td><td>${esc(q.partner)}</td><td>${Math.round(q.amount_untaxed).toLocaleString('en-US')}</td><td>${esc(q.validity_date || '—')}${q.days_left != null && q.days_left >= 0 ? ` <span class="chip ${q.days_left <= 3 ? 'bad' : 'warn'}">${q.days_left} يوم</span>` : ''}</td><td>${esc(q.salesperson || '—')}</td><td><span class="chip ${c}">${t}</span></td></tr>`; }).join('')}</table><div class="note">أي إرسال أو تمديد أو تعديل في عرض محتاج موافقتك.</div>`));
    } else out.push(panel("s8 gold", "🚀 استرداد الإيراد", "", NA()));
    out.push(panel("s4", "📈 خط المبيعات", "توقّع — مش إيراد", ok(PI) ? `<div class="row"><div><div class="lbl">فرص مفتوحة</div><div class="mid">${PI.open_opportunities}</div></div><div><div class="lbl">القيمة المتوقعة</div><div class="mid">${sar(PI.expected_revenue_total)}</div></div><div><div class="lbl">القيمة المرجّحة بالاحتمال</div><div class="mid">${sar(PI.weighted_revenue)}</div></div></div>${bars((PI.top_opportunities || []).slice(0, 6).map(o => ({ l: o.name.slice(0, 28), v: o.expected_revenue })))}` : NA(), ok(PI) ? "pipe" : null));
    if (ok(PI)) details.pipe = { t: "أكبر الفرص المفتوحة", h: `<table><tr><th>الفرصة</th><th>المرحلة</th><th>المندوب</th><th>القيمة</th><th>الاحتمال</th><th>النشاط الجاي</th></tr>${PI.top_opportunities.map(o => `<tr><td>${esc(o.name)}</td><td>${esc(o.stage)}</td><td>${esc(o.salesperson || '—')}</td><td>${Math.round(o.expected_revenue).toLocaleString('en-US')}</td><td>${Math.round(o.probability)}%</td><td>${esc(o.next_activity || '—')}</td></tr>`).join('')}</table>` };
    // ---------- AI operations ----------
    const cnt = (s) => tasks.filter(t => t.status === s).length;
    const byNow = tasks.slice().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    const fromGPT = tasks.filter(t => t.source === 'chatgpt');
    const lastAgent = byNow.find(t => t.report && t.source !== 'chatgpt' || t.report) || null;
    const nr = nextRun();
    out.push(panel("s6", "🤖 عمليات الذكاء الاصطناعي — دورة المهام المشتركة", `سجل HQ Tasks · ${tasks.length} مهمة آخر 80`, tasks.length ? `<div class="stat">${['new', 'working', 'waiting', 'proposed', 'done', 'rejected'].map(s => `<div><b>${cnt(s)}</b><span class="lbl">${ST[s]}</span></div>`).join('')}</div>
<div class="row" style="margin-top:12px"><div><div class="lbl">مهام من ChatGPT</div><div class="mid">${fromGPT.length}</div><div class="lbl">${fromGPT.filter(t => t.status === 'done').length} خلصت</div></div>
<div><div class="lbl">Claude (منسّق حسام)</div><div class="mid">${tasks.filter(t => t.status === 'done').length} تقرير</div><div class="lbl">آخر تحديث: ${fmtT(byNow[0] && byNow[0].updatedAt)}</div></div>
<div><div class="lbl">التشغيلة الجاية (حسب الجدول)</div><div class="mid" style="direction:ltr;text-align:end">${nr ? String(nr.getUTCHours()).padStart(2, '0') + ':17' : '—'}</div><div class="lbl">24/7: 6ص · 9ص · 12ظ · 3م · 5م · 7م · 9م · 11م · 1ص · 3ص</div></div></div>
<div class="note">ChatGPT بيبعت ويقرا لما حد يكلّمه — مش بيشتغل لوحده. التشغيل الذاتي 24/7 عند منسّق حسام (Claude).</div>` : NA("سجل المهام مش متاح على الجهاز ده — افتح المقر من رابط تيليجرام."), tasks.length ? "ai" : null));
    if (tasks.length) details.ai = { t: "توزيع المهام على الموظفين الافتراضيين", h: bars(Object.entries(tasks.reduce((m, t) => { const a = NAMES[t.assignee] || t.assignee || '—'; m[a] = (m[a] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ l, v }))) };
    out.push(panel("s6", "🕒 الخط الزمني للتعاون (آخر النشاطات الحقيقية)", "من السجل", tasks.length ? `<div class="tl">${byNow.slice(0, 14).map(t => `<div><b>#${t.id} ${esc(String(t.title || '').slice(0, 70))}</b><span>${esc(t.source === 'chatgpt' ? 'ChatGPT ← ' : '')}${esc(NAMES[t.assignee] || t.assignee || '')} · ${esc(ST[t.status] || t.status)} · ${fmtT(t.updatedAt)}</span></div>`).join('')}</div>` : NA()));
    // ---------- Humans ----------
    const PE = M && M.people;
    out.push(panel("s6", "🧑‍💼 أداء الفريق الحقيقي — أنشطة أودو المفتوحة", ok(PE) ? PE.total_open + " نشاط" : "", ok(PE) ? `<table><tr><th>الموظف</th><th>مفتوح</th><th>متأخر</th><th>النهارده</th><th>الجاي</th></tr>${PE.users.slice(0, 10).map(u => `<tr><td>${esc(u.user)}</td><td>${u.open}</td><td>${u.overdue ? `<span class="chip bad">${u.overdue}</span>` : 0}</td><td>${u.due_today}</td><td style="font-size:12px">${u.next ? esc(u.next.date + ' — ' + u.next.summary) : '—'}</td></tr>`).join('')}</table><div class="note">من أنشطة أودو (مهام، مكالمات، اجتماعات). النتايج اليومية التفصيلية في تقارير الفريق.</div>` : NA()));
    // ---------- Executive decisions ----------
    const waiting = tasks.filter(t => t.status === 'waiting'), proposed = tasks.filter(t => t.status === 'proposed'), decided = tasks.filter(t => t.status === 'approved' || t.status === 'rejected' || t.approval_note);
    out.push(panel("s6 gold", "⚖️ مركز القرار التنفيذي", "", `<div class="stat"><div><b>${waiting.length}</b><span class="lbl">مستنية قرارك</span></div><div><b>${proposed.length}</b><span class="lbl">توصيات مقترحة</span></div><div><b>${decided.length}</b><span class="lbl">قرارات اتاخدت</span></div><div><b>${RK.filter(r => r.level === 'high').length}</b><span class="lbl">تنبيهات حرجة</span></div></div>
<div class="tl" style="margin-top:10px">${waiting.concat(proposed).slice(0, 8).map(t => `<div><b>#${t.id} ${esc(String(t.title || '').slice(0, 80))}</b><span>${esc(String(t.report || '').split('\n')[0].slice(0, 140))}</span></div>`).join('') || '<div>مفيش حاجة مستنياك.</div>'}</div><div class="note">الموافقة أو الرفض من تبويب «الموافقات» في مركز القيادة.</div>`));
    // ---------- System health ----------
    const H = M && M.integration_health;
    const NMAP = { odoo_read_only_api: 'أودو', cloudflare_bridge_worker: 'Cloudflare (الجسر v0.6)', hq_tasks_registry: 'سجل HQ Tasks', n8n: 'n8n', bank_statement_feed: 'كشوف البنك' };
    const hs = (H ? H.integrations : []).map(i => `<tr><td>${esc(NMAP[i.name] || i.name)}</td><td><span class="chip ${i.status === 'up' ? 'ok' : i.status === 'not_configured' ? 'warn' : 'bad'}">${esc(i.status === 'up' ? 'شغال' : i.status === 'not_configured' ? 'مش متضبط' : i.status === 'degraded' ? 'جزئي' : 'واقف')}</span></td><td style="font-size:12px">${esc(i.detail || '')}</td></tr>`).join('');
    out.push(panel("s6", "🩺 صحة الأنظمة", H ? "فحص حي " + fmtT(H.checked_at) : "", `<table>${hs || `<tr><td>n8n / أودو</td><td><span class="chip bad">غير متصل</span></td><td></td></tr>`}
<tr><td>تكامل الذكاء الاصطناعي (ChatGPT ↔ الجسر)</td><td><span class="chip ${H && H.integrations.some(i => i.name === 'cloudflare_bridge_worker' && i.status === 'up') ? 'ok' : 'warn'}">${H ? 'الجسر شغال' : 'غير معروف'}</span></td><td style="font-size:12px">آخر مهمة من ChatGPT: ${fromGPT[0] ? '#' + fromGPT[0].id : '—'}</td></tr>
<tr><td>التواصل (تيليجرام / منى)</td><td><span class="chip warn">غير مراقب</span></td><td style="font-size:12px">مفيش فحص حي ليه لسه</td></tr>
<tr><td>تكاملات التسويق (Metricool / Adspirer)</td><td><span class="chip warn">غير مراقب</span></td><td style="font-size:12px">مفيش فحص حي ليه لسه</td></tr>
<tr><td>النسخ الاحتياطي</td><td><span class="chip ok">مجدول</span></td><td style="font-size:12px">كل جمعة 4:11 الفجر على Drive (ملف بتاريخه)</td></tr></table>`));
    $("opswall").innerHTML = out.join("");
    document.querySelectorAll("#opswall .click").forEach(el => el.onclick = () => openDetail(el.dataset.k));
    $("opsasof").textContent = M ? `آخر تحديث من أودو: ${fmtT(M.as_of)} · ${M.company} · ${M.currency} · الفترة ${M.period.from} → ${M.period.to}` : "أودو غير متصل — الأرقام المالية غير متاحة";
  }
  function tick() { const c = $("opsclock"); if (c) c.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " الرياض"; }
  setInterval(tick, 1000); tick();
  let timer = null;
  function open() { box.classList.add("on"); load(); clearInterval(timer); timer = setInterval(() => { if (box.classList.contains("on") && !document.hidden) load(); }, REFRESH_MS); }
  function close() { box.classList.remove("on"); clearInterval(timer); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
  $("opsclose").onclick = close; $("opsref").onclick = load;
  $("opsfs").onclick = () => { if (!document.fullscreenElement) box.requestFullscreen && box.requestFullscreen().catch(() => {}); else document.exitFullscreen(); };
  function mount() {
    const bar = document.querySelector("#room .roombar"); if (!bar) return;
    let b = document.getElementById("opsbtn"); const isOwner = (typeof cur !== "undefined" && cur === "owner");
    if (isOwner && !b) { b = document.createElement("button"); b.id = "opsbtn"; b.textContent = "🖥️ غرفة العمليات"; b.onclick = open; bar.appendChild(b); }
    if (!isOwner && b) b.remove();
  }
  setInterval(mount, 600);
  if (/[?&]ops=1/.test(location.search) || location.hash === "#ops") setTimeout(open, 1500);
  window.CXOPS = { open };
})();
