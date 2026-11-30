/* COREX EXECUTIVE COMMAND CENTER — review build (branch dev/command-center).
   Lives inside the CEO office. Reads only the existing authenticated HQ endpoints (device key added by the page's fetch wrapper).
   No business figures are embedded in this public file: anything not served by an authenticated backend is shown as "غير متصل". */
(function () {
  const TASKS = "https://corex.app.n8n.cloud/webhook/hq-nd6gRyhyMRCI-tasks";
  const METRICS = "https://corex.app.n8n.cloud/webhook/cx01-metrics-review"; // CX-01 review: read-only Odoo, device-key gated
  const DECIDE_URL = "https://corex.app.n8n.cloud/webhook/hq-decide-web";
  const css = `
#ccbtn{margin-inline-start:auto;background:linear-gradient(135deg,#4b1fa8,#7c4dff);color:#fff;border:0;border-radius:999px;padding:9px 16px;font:600 14px var(--display);cursor:pointer;box-shadow:0 6px 18px rgba(124,77,255,.35)}
#ccx{position:fixed;inset:0;z-index:9000;display:none;background:radial-gradient(1200px 600px at 80% -10%,#3a1d78 0,#140b26 55%,#0b0716 100%);color:#efe9fb;font-family:var(--body);overflow:auto}
#ccx.on{display:block}
#ccx .wrap{max-width:1180px;margin:0 auto;padding:22px 18px 60px}
#ccx header{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
#ccx h1{font:700 22px var(--display);margin:0;letter-spacing:.3px}
#ccx .en{font:600 11px system-ui;letter-spacing:3px;opacity:.6}
#ccx .asof{opacity:.65;font-size:13px}
#ccx .close{margin-inline-start:auto;background:#ffffff14;border:1px solid #ffffff2a;color:#fff;border-radius:10px;padding:8px 14px;cursor:pointer}
#ccx nav{display:flex;gap:8px;margin:18px 0;flex-wrap:wrap}
#ccx nav button{background:#ffffff0d;border:1px solid #ffffff22;color:#e9e1fb;border-radius:999px;padding:8px 14px;cursor:pointer;font:500 14px var(--display)}
#ccx nav button.on{background:#7c4dff;border-color:#7c4dff;color:#fff}
#ccx .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
#ccx .tile{background:linear-gradient(180deg,#ffffff12,#ffffff06);border:1px solid #ffffff1f;border-radius:16px;padding:16px;position:relative;overflow:hidden}
#ccx .tile .k{font-size:13px;opacity:.75}
#ccx .tile .v{font:700 30px var(--display);margin-top:6px}
#ccx .tile .v.na{font-size:16px;opacity:.7}
#ccx .ccchip{display:inline-block;background:transparent;font-size:11px;padding:2px 8px;border-radius:999px;margin-top:8px;border:1px solid}
#ccx .ccchip.ok{color:#7ee2b8;border-color:#7ee2b866}#ccx .ccchip.na{color:#f5c26b;border-color:#f5c26b66}#ccx .ccchip.mock{color:#ff9aa9;border-color:#ff9aa966}
#ccx section{display:none}#ccx section.on{display:block}
#ccx .list{display:flex;flex-direction:column;gap:10px}
#ccx .card{background:#ffffff0b;border:1px solid #ffffff1c;border-radius:14px;padding:14px}
#ccx .card h3{margin:0 0 6px;font:600 15px var(--display)}
#ccx .card p{margin:0;opacity:.82;line-height:1.75;font-size:14px;white-space:pre-line}
#ccx .meta{font-size:12px;opacity:.6;margin-top:6px}
#ccx .acts{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
#ccx .acts button{border:0;border-radius:10px;padding:8px 14px;cursor:pointer;font:600 13px var(--display);color:#fff}
#ccx .ap{background:#1f9d63}#ccx .rj{background:#c2334a}
#ccx .ag{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}
#ccx .bar{height:6px;border-radius:6px;background:#ffffff14;overflow:hidden;margin-top:8px}#ccx .bar i{display:block;height:100%;background:linear-gradient(90deg,#7c4dff,#b388ff)}
#ccx .empty{opacity:.65;padding:18px;text-align:center}
#ccx .note{font-size:12px;opacity:.6;margin-top:14px;line-height:1.7}
@media (max-width:600px){#ccx .tile .v{font-size:24px}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const NAME = id => { try { const p = STAFF.find(x => x[0] === id || x.id === id); return p ? (p[1] || p.name) : id; } catch (e) { return id; } };
  const DEPT = id => { try { const p = STAFF.find(x => x[0] === id || x.id === id); const d = p && (p[3] || p.dept); const D = DEPTS.find(x => x.id === d); return D ? D.name : ""; } catch (e) { return ""; } };

  const box = document.createElement("div"); box.id = "ccx"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "مركز القيادة التنفيذي");
  box.innerHTML = `<div class="wrap"><header><div><div class="en">COREX EXECUTIVE COMMAND CENTER</div><h1>مركز القيادة التنفيذي</h1></div><span class="asof" id="ccasof"></span><button class="close" id="ccclose">رجوع للمكتب ✕</button></header>
<nav id="ccnav"><button data-t="ov" class="on">نظرة عامة</button><button data-t="dec">خطة ديسمبر</button><button data-t="ap">الموافقات</button><button data-t="ag">الموظفين الافتراضيين</button><button data-t="rs">آخر النتايج</button><button data-t="br">الجسر الذكي</button></nav>
<section data-s="ov" class="on"><div class="grid" id="cctiles"></div><p class="note">أرقام أودو بتتقري مباشرة (قراءة بس) لشركة CoreX Solutions بالريال. لو الاتصال وقع الكارت بيكتب «غير متصل»، فالصفر معناه صفر فعلي. خط المبيعات توقّع مش إيراد. عدادات المهام حقيقية من سجل HQ Tasks.</p><p class="note" id="ccodoo"></p></section>
<section data-s="ap"><div class="list" id="ccap"></div></section>
<section data-s="ag"><div class="ag" id="ccag"></div></section>
<section data-s="rs"><div class="list" id="ccrs"></div></section>
<section data-s="dec"><div class="list" id="ccdec"></div></section><section data-s="br"><div class="list" id="ccbr"></div></section></div>`;
  document.body.appendChild(box);
  const $c = s => box.querySelector(s);
  $c("#ccclose").onclick = () => box.classList.remove("on");
  $c("#ccnav").onclick = e => { const b = e.target.closest("button"); if (!b) return; box.querySelectorAll("#ccnav button").forEach(x => x.classList.toggle("on", x === b)); box.querySelectorAll("section").forEach(s => s.classList.toggle("on", s.dataset.s === b.dataset.t)); };

  const tile = (k, v, cls, chip) => `<div class="tile"><div class="k">${esc(k)}</div><div class="v ${v == null ? "na" : ""}">${v == null ? "غير متصل" : esc(v)}</div><span class="ccchip ${cls}">${esc(chip)}</span></div>`;

  async function load() {
    $c("#ccasof").textContent = "بيحمّل…";
    let rows = [];
    let M = null;
    const [tr, mr] = await Promise.allSettled([fetch(TASKS).then(r => r.json()), fetch(METRICS).then(r => r.ok ? r.json() : null)]);
    rows = tr.status === "fulfilled" && Array.isArray(tr.value) ? tr.value : [];
    M = mr.status === "fulfilled" && mr.value && mr.value.kpis ? mr.value : null;
    const K = M && M.kpis.status === "connected" ? M.kpis : null;
    const PL = M && M.pipeline.status === "connected" ? M.pipeline : null;
    const SC = M && M.signed_contracts && M.signed_contracts.status === "connected" ? M.signed_contracts : null;
    const CA = M && M.cash_collection && M.cash_collection.status === "connected" ? M.cash_collection : null;
    const RC = M && M.receivables && M.receivables.status === "connected" ? M.receivables : null;
    const sar = n => Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 }) + " ر.س";
    const now = Date.now();
    const open = rows.filter(t => ["new", "working", "approved"].includes(t.status));
    const waiting = rows.filter(t => t.status === "waiting");
    const done24 = rows.filter(t => t.status === "done" && now - new Date(t.updatedAt).getTime() < 864e5);
    const stale = open.filter(t => now - new Date(t.updatedAt).getTime() > 1728e5);
    $c("#ccasof").textContent = rows.length ? "آخر تحديث: " + new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) + " — من آخر " + rows.length + " مهمة" : "مفيش اتصال بسجل المهام";
    $c("#cctiles").innerHTML =
      tile("فواتير مرحّلة الشهر ده (قبل الضريبة)", K ? sar(K.invoiced_untaxed) : null, K ? "ok" : "na", K ? "حقيقي — أودو · " + M.period.from + " → " + M.period.to : "أودو غير متصل") +
      tile("خط المبيعات المفتوح (توقّع مش إيراد)", PL ? sar(PL.expected_revenue_total) : null, PL ? "ok" : "na", PL ? "أودو CRM · " + PL.open_opportunities + " فرصة مفتوحة" : "أودو غير متصل") +
      tile("عقود موقّعة الشهر ده (قبل الضريبة)", SC ? sar(SC.signed_contracts_untaxed) : null, SC ? "ok" : "na", SC ? "أودو · " + SC.signed_contracts_count + " أمر بيع مؤكَّد · الهدف 100,000 في ديسمبر" : "أودو غير متصل") +
      tile("مدفوعات مسجّلة في أودو الشهر ده", CA ? sar(CA.cash_collected) : null, CA ? "ok" : "na", CA ? CA.payments_count + " دفعة مدفوعة" + (CA.in_process_not_confirmed ? " · تحت التحصيل (مش مؤكد): " + sar(CA.in_process_not_confirmed) : "") : "أودو غير متصل") +
      tile("كاش مطابق مع كشف البنك", CA && CA.bank_reconciled_cash != null ? sar(CA.bank_reconciled_cash) : null, "na", "غير متاح — مفيش كشوف بنك متسجلة في أودو") +
      tile("مستحق على العملاء", RC ? sar(RC.open_receivables) : null, RC ? "ok" : "na", RC ? "متأخر: " + sar(RC.overdue_receivables) + " · " + RC.overdue_count + " فاتورة" : "أودو غير متصل") +
      tile("مهام مستنية موافقتك", rows.length ? waiting.length : null, "ok", "حقيقي — HQ Tasks") +
      tile("مهام مفتوحة", rows.length ? open.length : null, "ok", "حقيقي — HQ Tasks") +
      tile("خلصت آخر 24 ساعة", rows.length ? done24.length : null, "ok", "حقيقي — HQ Tasks") +
      tile("مهام واقفة +48 ساعة", rows.length ? stale.length : null, "ok", "حقيقي — HQ Tasks");
    $c("#ccodoo").textContent = M ? "آخر تحديث من أودو: " + new Date(M.as_of).toLocaleString("ar-EG", { timeZone: "Asia/Riyadh", dateStyle: "medium", timeStyle: "short" }) + " — " + M.company + " — " + M.currency : "أودو: غير متصل دلوقتي";
    $c("#ccap").innerHTML = waiting.length ? waiting.map(t => `<div class="card"><h3>#${t.id} — ${esc(t.title)}</h3><p>${esc(String(t.report || t.details || "").slice(0, 900))}</p><div class="meta">${esc(NAME(t.assignee))} · ${esc(DEPT(t.assignee))}</div><div class="acts"><button class="ap" data-id="${t.id}" data-d="approve">موافق</button><button class="rj" data-id="${t.id}" data-d="reject">رفض</button></div></div>`).join("") : `<div class="empty">مفيش حاجة مستنية موافقتك دلوقتي.</div>`;
    const by = {};
    rows.forEach(t => { const a = t.assignee || "—"; (by[a] = by[a] || { o: 0, w: 0, d: 0, last: "" }); if (t.status === "done") by[a].d++; else if (t.status === "waiting") by[a].w++; else by[a].o++; if (t.updatedAt > by[a].last) by[a].last = t.updatedAt; });
    const ags = Object.entries(by).sort((a, b) => (b[1].o + b[1].w) - (a[1].o + a[1].w));
    $c("#ccag").innerHTML = ags.map(([id, s]) => { const tot = s.o + s.w + s.d || 1; return `<div class="card"><h3>${esc(NAME(id))}</h3><div class="meta">${esc(DEPT(id))}</div><p>مفتوحة ${s.o} · مستنية ${s.w} · خلصت ${s.d}</p><div class="bar"><i style="width:${Math.round(100 * s.d / tot)}%"></i></div><div class="meta">آخر حركة: ${s.last ? new Date(s.last).toLocaleString("ar-EG") : "—"}</div></div>`; }).join("") || `<div class="empty">مفيش بيانات.</div>`;
    const res = rows.filter(t => t.status === "done").slice(0, 12);
    $c("#ccrs").innerHTML = res.map(t => `<div class="card"><h3>#${t.id} — ${esc(t.title)}</h3><p>${esc(String(t.report || "").slice(0, 700))}</p><div class="meta">${esc(NAME(t.assignee))} · ${new Date(t.updatedAt).toLocaleString("ar-EG")}</div></div>`).join("") || `<div class="empty">مفيش نتايج.</div>`;
    const DT = M && M.december_target ? M.december_target : null;
    const TOP = PL && PL.top_opportunities ? PL.top_opportunities : [];
    const pct = DT && DT.achieved != null ? Math.min(100, Math.round(DT.achieved / DT.target * 100)) : 0;
    $c("#ccdec").innerHTML = (DT ? `<div class="card"><h3>هدف ديسمبر 2026: 100,000 ر.س عقود موقّعة إضافية (قبل الضريبة)</h3><p>${DT.active ? "المحقق من أودو: " + sar(DT.achieved) + " · الباقي: " + sar(DT.remaining) + " · فاضل " + DT.days_left + " يوم" : "الخطة بتبدأ 1 ديسمبر — العداد بيقرا العقود المؤكَّدة من أودو أول بأول."}</p><div style="height:10px;border-radius:6px;background:#ffffff1a;overflow:hidden"><div style="height:100%;width:${pct}%;background:#8b5cf6"></div></div><span class="ccchip ok">حقيقي — أوامر بيع مؤكَّدة في أودو</span></div>` : `<div class="card"><h3>هدف ديسمبر</h3><p>غير متصل</p><span class="ccchip na">أودو غير متصل</span></div>`) +
      `<div class="card"><h3>أكبر الفرص المفتوحة (توقّع مش إيراد)</h3>${TOP.length ? TOP.map(o => `<p>${esc(o.name)} — ${sar(o.expected_revenue)} · ${esc(o.stage || "")} · ${esc(o.salesperson || "بدون مندوب")}${o.next_activity ? " · نشاط " + esc(o.next_activity) : " · ⚠️ مفيش نشاط جاي"}</p>`).join("") : "<p>غير متصل</p>"}<span class="ccchip na">قرارات الإرسال والتجديد عند أحمد</span></div>`;
    const HL = M && M.integration_health ? M.integration_health.integrations : null;
    const NM = { odoo_read_only_api: "أودو (قراءة بس)", cloudflare_bridge_worker: "بوابة Cloudflare", hq_tasks_registry: "سجل مهام المقر", bank_statement_feed: "كشوف البنك في أودو" };
    $c("#ccbr").innerHTML = `<div class="card"><h3>CX-13 CoreX Intelligence Bridge</h3><p>بيئة مراجعة. ChatGPT بيقرا بس: الموظفين، والمهام، والفواتير، وخط المبيعات، والعقود الموقّعة، والكاش المحصّل، والمستحقات، وحالة التكاملات. مفيش أي كتابة.</p><span class="ccchip ok">متصل — قراءة بس</span></div>` +
      (HL ? HL.map(h => `<div class="card"><h3>${esc(NM[h.name] || h.name)}</h3><p>${h.status === "up" ? "شغال" : h.status === "not_configured" ? "مش متضبط" : "واقف"}${h.last_task_update ? " · آخر تحديث مهمة: " + new Date(h.last_task_update).toLocaleTimeString("ar-EG", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" }) : ""}</p><span class="ccchip ${h.status === "up" ? "ok" : "na"}">فحص حي</span></div>`).join("") : `<div class="card"><h3>حالة التكاملات</h3><p>غير متصل — الفحص ما رجعش.</p><span class="ccchip na">غير معروف</span></div>`);
  }

  $c("#ccap").addEventListener("click", async e => {
    const b = e.target.closest("button[data-id]"); if (!b) return;
    const card = b.closest(".card"); card.querySelectorAll("button").forEach(x => x.disabled = true);
    try {
      const r = await fetch(DECIDE_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: (typeof HQK !== "undefined" ? HQK : ""), task_id: b.dataset.id, decision: b.dataset.d, note: "من مركز القيادة", by: "مركز القيادة" }) });
      let m = ""; try { m = (await r.json()).message || ""; } catch (x) { }
      card.insertAdjacentHTML("beforeend", `<div class="meta">${esc(m || ("HTTP " + r.status))}</div>`);
      setTimeout(load, 1200);
    } catch (x) { card.querySelectorAll("button").forEach(y => y.disabled = false); }
  });

  function mountButton() {
    const bar = document.querySelector("#room .roombar"); if (!bar) return;
    let btn = document.getElementById("ccbtn");
    const isOwner = (typeof cur !== "undefined" && cur === "owner");
    if (isOwner && !btn) { btn = document.createElement("button"); btn.id = "ccbtn"; btn.textContent = "🛰️ مركز القيادة"; btn.onclick = () => { box.classList.add("on"); load(); }; bar.appendChild(btn); }
    if (!isOwner && btn) btn.remove();
  }
  setInterval(mountButton, 600);
  window.CXCC = { open: () => { box.classList.add("on"); load(); } };
})();
