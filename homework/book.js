// 錯題本：錯題池（再寫對一次移出）、錯題庫（寫錯過的都留著，按章節或錯因分組）、收藏本（自建，可輸出 PDF），都跟著帳號走。
// 錯題狀態在成績裡（at[].w），收藏在「收藏（勿改）」分頁；批改一律由伺服器做。
'use strict';
const CLEAR_AFTER = 1, FOLD_MAX = 20, FOLD_LEN = 12;   // 與 Code.gs 一致
let tab = 'wrong', fold = '', filt = '';   // tab：wrong 錯題池、lib 錯題庫、fav 收藏本； fold：正在看的收藏本（''＝全部，'#none'＝未分類）
const plain = s => String(s).replace(/\[\[\/?uu?\]\]/g, '');
const no = id => `第 ${num(id)} 題`, bookName = id => bookOf(id.split('-')[0]).name;
/** 錯題 → [在哪一份紀錄, 已連續答對幾次, 最近作答時間] */
function wrongs() { const o = {}; for (const t of home.at) if (t.state === '已交') for (const [id, n] of Object.entries(t.w || {})) o[id] = [t.id, n, t.end]; return o; }
function badge() { const n = home ? Object.keys(wrongs()).length : 0, b = $('#navWrong'); b.hidden = !n; b.textContent = n; }

// ---------- 收藏（先改畫面，再依序存到伺服器） ----------
let favQ = Promise.resolve();
function favOp(op) {
  const q = fav.q;
  if (op.op === 'put') { q[op.id] = [q[op.id] ? q[op.id][0] : Date.now(), op.fold || '']; if (op.fold && !fav.f.includes(op.fold)) fav.f.push(op.fold); }
  if (op.op === 'del') delete q[op.id];
  if (op.op === 'add' && !fav.f.includes(op.fold)) fav.f.push(op.fold);
  if (op.op === 'move') { for (const k in q) if (q[k][1] === op.fold) q[k][1] = op.to; fav.f = [...new Set(fav.f.map(x => x === op.fold ? op.to : x).filter(Boolean))]; }   // 改名；to 空白＝刪除收藏本，題目留在未分類
  favQ = favQ.then(() => api('fav', op)).catch(e => { if (e.code === 'auth' || e.code === 'banned') return signOut(e.message); home = null; toast('收藏沒存到：' + e.message); });
}
const cleanFold = s => s.replace(/[\s<>"'\\]+/g, ' ').replace(/^[ =+\-@#]+/, '').trim().slice(0, FOLD_LEN).trim();
const foldSel = id => `<select class="fsel" data-fold="${esc(id)}" aria-label="收藏本"><option value="">未分類</option>${fav.f.map(f => `<option ${fav.q[id][1] === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}<option value="#new">＋ 新收藏本</option></select>`;
const foldForm = (act, id, v = '') => `<form class="ff" data-ff="${act}" data-id="${esc(id)}"><input maxlength="${FOLD_LEN}" value="${esc(v)}" placeholder="收藏本名稱" aria-label="收藏本名稱" autocomplete="off"><button class="btn sm">確定</button></form>`;
const favBox = id => `<span class="favbox">${fav.q[id] ? foldSel(id) : ''}<button class="fav" data-act="fav" data-id="${esc(id)}" aria-pressed="${!!fav.q[id]}">${fav.q[id] ? '★ 已收藏' : '☆ 收藏'}</button></span>`;

// ---------- 錯題本頁 ----------
const nIn = f => Object.values(fav.q).filter(v => !f || (v[1] || '#none') === f).length;
function bookIds() {
  const w = wrongs(), ids = tab === 'wrong' ? Object.keys(w).sort((a, b) => a < b ? -1 : 1) : Object.keys(fav.q).filter(id => !fold || (fav.q[id][1] || '#none') === fold).sort();
  return ids.filter(id => qLv(id) && (!filt || id.startsWith(filt + '-')) && isOpen(id.split('-')[0]));
}
const answered = id => progress(id.split('-')[0], home.at).from[id];
const TABS = [['wrong', '錯題池'], ['lib', '錯題庫'], ['fav', '收藏本']];
const TIP = { wrong: '寫錯的題會自動收進來，再寫對一次就移出。', lib: '每一題寫錯的紀錄都留在這裡，不會移出。系統自動按章節和錯因分好。', fav: '自己建收藏本，把想留的題分類收好，也可以輸出成 PDF。' };
const pickBtns = (ids, g = '') => `<button class="btn pri sm" data-act="book" data-g="${esc(g)}">練${ids.length > 20 ? '前' : '這'} ${Math.min(ids.length, 20)} 題</button>${home.ask ? `<button class="btn sm" data-act="pdf" data-g="${esc(g)}">輸出 PDF</button>` : ''}`;
function reviewView() {
  if (fold && fold !== '#none' && !fav.f.includes(fold)) fold = '';
  const ids = tab === 'lib' ? [] : bookIds(), byCh = tab === 'lib' && libBy === 'ch';
  view.innerHTML = `<h1>錯題本</h1><p class="lede">${TIP[tab]}</p>
    ${statRow(doneN(), home.weak.n ? pct(home.weak.ok, home.weak.n) + '%' : '－', Object.keys(wrongs()).length, Object.keys(fav.q).length, '錯題池')}
    <section class="card"><div class="chips tabs3">${chips('tab', TABS, v => v === tab)}</div>
    ${tab === 'fav' ? `<div class="folds"><div class="chips vols">${chips('foldtab', [['', `全部 ${nIn('')}`], ['#none', `未分類 ${nIn('#none')}`], ...fav.f.map(f => [f, `${f} ${nIn(f)}`])], v => v === fold)}<button class="chip add" data-act="foldNew">＋ 新收藏本</button></div>
      ${fold && fold !== '#none' ? '<button class="link" data-act="foldRename">改名</button>　<button class="link" data-act="foldDel">刪除這個收藏本</button>' : ''}<div id="ffbox"></div></div>` : ''}
    ${tab === 'lib' ? `<div class="chips vols" style="margin-bottom:12px">${chips('libby', [['ch', '按章節'], ['why', '按錯因']], v => v === libBy)}</div>` : ''}
    <div class="tools">${byCh ? '' : `<select id="filt" class="fsel" style="max-width:100%" aria-label="篩選章節"><option value="">全部章節</option>${books.books.map(b => `<option value="${esc(b.code)}" ${b.code === filt ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>`}
      ${ids.length ? pickBtns(ids) : ''}</div>
    ${tab === 'lib' ? libHtml() : `<div id="bookList">${ids.length ? '<p class="empty">載入中…</p>' : `<p class="empty">${tab === 'wrong' ? '錯題池是空的。寫錯過的題，在「錯題庫」還找得到。' : fold ? '這個收藏本還沒有題目。' : '還沒有收藏題目。作答、看詳解或在錯題池按「☆ 收藏」，就會出現在這裡。'}</p>`}</div>`}</section>`;
  if (ids.length) list($('#bookList'), ids);
  view.querySelectorAll('[data-grp]').forEach(d => { const show = () => { if (!d.open) return openG.delete(d.dataset.grp); openG.add(d.dataset.grp); const el = d.querySelector('.glist'); if (!el.dataset.on) { el.dataset.on = 1; list(el, groupIds(d.dataset.grp)); } }; d.addEventListener('toggle', show); if (d.open) show(); });
}
// ---------- 錯題庫：曾經寫錯的題都留著；分組代號＝c:章 或 w:錯因（−1＝還沒標） ----------
const GUESS = CAUSES.indexOf('用猜的');
let libBy = 'ch'; const openG = new Set();   // 正在展開的分組，重畫時保留
/** 曾經寫錯的題 → [在哪一份紀錄, 錯因] */
function missed() { const o = {}; for (const t of home.at) if (t.state === '已交') for (const [id, c] of Object.entries(t.e || t.w || {})) if (qLv(id) && isOpen(id.split('-')[0])) o[id] = [t.id, t.e ? c : -1]; return o; }
function groupIds(g) {
  const m = missed(), w = wrongs(), v = g.slice(2), hit = g[0] === 'c' ? id => id.startsWith(v + '-') : id => m[id][1] === +v && (!filt || id.startsWith(filt + '-'));
  return Object.keys(m).filter(hit).sort((a, b) => (b in w) - (a in w) || (a < b ? -1 : 1));   // 還在錯題池的排前面
}
const groupName = g => g[0] === 'c' ? bookOf(g.slice(2)).name : CAUSES[+g.slice(2)] || '還沒標錯因';
function libHtml() {
  const gs = libBy === 'ch' ? books.books.map(b => 'c:' + b.code) : ['w:-1', ...CAUSES.map((t, i) => 'w:' + i)], w = wrongs();
  const L = gs.map(g => [g, groupIds(g)]).filter(x => x[1].length); if (libBy === 'why') L.sort((a, b) => (b[0] === 'w:-1') - (a[0] === 'w:-1') || b[1].length - a[1].length);
  if (!L.length) return '<p class="empty">還沒有寫錯的題。</p>';
  return L.map(([g, ids]) => { const n = ids.filter(id => id in w).length; return `<details data-grp="${g}" ${openG.has(g) ? 'open' : ''}><summary><span style="flex:1">${esc(groupName(g))}</span><small class="gn">${ids.length} 題${n ? `，${n} 題還沒訂正` : ''}</small></summary>${g === 'w:-1' ? '<p class="hint" style="margin:10px 0 0">選一個錯因，題目就會自動歸到那一類。</p>' : ''}<div class="tools" style="margin:12px 0 4px">${pickBtns(ids, g)}</div><div class="glist"><p class="empty">載入中…</p></div></details>`; }).join('');
}
const causeSel = (id, c) => `<select class="fsel" data-why1="${esc(id)}" aria-label="錯因"><option value="-1" disabled ${c < 0 ? 'selected' : ''}>標錯因</option>${CAUSES.map((t, i) => `<option value="${i}" ${i === c ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
function noteCause(at, id, c) { const h = home && home.at.find(a => a.id === at); if (h && h.e && id in h.e) h.e[id] = c; }
async function setCause(t) {
  const id = t.dataset.why1, c = +t.value, [at] = missed()[id]; t.disabled = true;
  try { await api('cause', { id: at, q: id, c }); noteCause(at, id, c); stale++; toast(`已歸到「${CAUSES[c]}」`); } catch (e) { if (e.code === 'auth' || e.code === 'banned') return signOut(e.message); toast('錯因沒存到：' + e.message); }
  if (location.hash === '#review' && tab === 'lib') { const y = scrollY; reviewView(); scrollTo(0, y); }
}
const keys = {};   // 題目金鑰
async function needKeys(ids) { const miss = ids.filter(id => !keys[id]); for (let i = 0; i < miss.length; i += 60) Object.assign(keys, (await api('keys', { ids: miss.slice(i, i + 60) })).keys); }
async function list(el, ids, n = 30) {   // n：先列幾題
  const w = wrongs(), m = missed(), part = ids.slice(0, n), lib = el.classList.contains('glist'), book = lib || el.id === 'bookList'; let qs;
  try { await needKeys(part); qs = await Promise.all(part.map(id => unseal(id, 'q', keys[id]))); } catch (e) { if (e.code === 'auth' || e.code === 'banned') return signOut(e.message); el.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
  if (!el.isConnected) return;
  el.innerHTML = qs.map((q, i) => { const id = part[i], head = q.crop ? q.head : q.stem.find(s => s.trim()) || (q.group && q.group.stem[0]) || '（圖題）';
    return `<div class="item"><button data-act="one" data-id="${id}"><span class="t">${esc(plain(head))}</span><small>${no(id)}　${esc(q.type)}　${esc(bookName(id))}${lib ? id in w ? '　還沒訂正' : '　已訂正' : ''}${answered(id) ? '' : '　還沒寫'}</small></button>${tab === 'fav' && el.id === 'bookList' ? foldSel(id) + `<button class="btn sm" data-act="favDel" data-id="${id}" aria-label="移除第 ${num(id)} 題">移除</button>` : book ? `<div class="ctl">${lib ? causeSel(id, m[id] ? m[id][1] : -1) : ''}${favBox(id)}</div>` : ''}</div>`; }).join('') + (ids.length > part.length ? `<p style="margin:12px 0 0"><button class="btn sm" data-more="1">再列 ${Math.min(30, ids.length - part.length)} 題（共 ${ids.length} 題）</button></p>` : '');
  const more = el.querySelector('[data-more]'); if (more) more.onclick = () => { more.disabled = true; list(el, ids, n + 30); };
}

// ---------- 輸出 PDF：排成 A4 預覽，再用瀏覽器的列印存檔；每題都蓋學生姓名的浮水印 ----------
const PDF_N = 50; let pdfPart = 0;   // 一份最多幾題；正在看第幾份
let pdfSet = null;   // 要輸出的題目：{ids, title}
async function pdfView() {
  const all = pdfSet ? pdfSet.ids : []; if (!all.length || !home.ask) { location.hash = '#review'; return; }
  const n = Math.ceil(all.length / PDF_N); if (pdfPart >= n) pdfPart = 0;
  const part = pdfPart, ids = all.slice(part * PDF_N, (part + 1) * PDF_N); let K, qs;
  view.innerHTML = `<p class="empty">排版中，共 ${ids.length} 題…</p>`;
  try { K = (await api('sheet', { ids })).q; qs = await Promise.all(ids.filter(id => K[id]).map(async id => ({ id, ans: K[id][2], q: await unseal(id, 'q', K[id][0]), s: K[id][1] ? await unseal(id, 's', K[id][1]) : null }))); }
  catch (e) { return fail(e); }
  if (location.hash !== '#pdf' || part !== pdfPart) return;
  const who = me.profile.name, d = new Date(Date.now() + skew + 8 * 36e5).toISOString().slice(0, 10), title = pdfSet.title;
  const wm = `<div class="wm" aria-hidden="true">${`<span>${esc(who)}<br>周逸化學專用教材</span>`.repeat(60)}</div>`, head = x => `<p class="ph"><b>${no(x.id)}</b>　${esc(x.q.type)}　${esc(bookName(x.id))}</p>`;
  const W = 680; paperPx = W - 20;
  const body = qs.map(x => `<section class="pq" data-id="${x.id}">${head(x)}${qHtml(x.q, x.q.options, { pressed: () => false })}${wm}</section>`).join(''), sols = qs.map(x => `<section class="pq" data-id="${x.id}">${head(x)}${x.s ? `<p class="pa">答案 ${esc(x.ans)}</p><div class="sol">${solHtml(x.s)}</div>` : '<p>還沒寫過這題，寫完才有詳解。</p>'}${wm}</section>`).join('');
  paperPx = 0;
  view.innerHTML = `<div class="noprint"><p class="up"><a href="#review">‹ 錯題本</a></p><h1>輸出 PDF</h1><p class="lede">共 ${qs.length} 題，前面是題目，後面是答案和詳解。每一題都有你的姓名浮水印，請自己使用，不要外傳。</p>
    ${n > 1 ? `<div class="chips" style="margin-bottom:12px">${chips('part', Array.from({ length: n }, (_, i) => [i, `第 ${i * PDF_N + 1}–${Math.min(all.length, (i + 1) * PDF_N)} 題`]), v => v === part)}</div>` : ''}
    <div class="tools"><button class="btn pri" data-act="pdfSave">存成 PDF</button></div><p class="hint">按下去會開啟列印畫面。電腦和 Android：印表機選「另存為 PDF」。iPhone、iPad：按「分享」，再選「儲存到檔案」。</p></div>
    <div class="sheet" style="--z:${Math.min(1, (Math.min(innerWidth, 800) - 32) / W).toFixed(3)};width:${W}px"><h1>${esc(title)}　${esc(who)}</h1><p class="ph">周逸化學・百題炸裂　${n > 1 ? `第 ${part + 1}／${n} 份　` : ''}${d}　共 ${qs.length} 題</p>${body}<h1 class="brk">答案與詳解</h1>${sols}</div>`;
  const P = Object.fromEntries(qs.map(x => [x.id, { ...x.q.pic, ...(x.s ? x.s.pic : {}) }]));
  view.querySelectorAll('.pq').forEach(el => showImages(el, P[el.dataset.id])); scrollTo(0, 0);
  pdfName = `${title}_${who}_${d}${n > 1 ? `_${part + 1}` : ''}`.replace(/[\\/:*?"<>|\s]+/g, '_');   // 不能當檔名的字換掉
}
let pdfName = '';
async function pdfSave(b) {
  b.disabled = true; await Promise.all([...view.querySelectorAll('.sheet img')].map(i => i.decode().catch(() => {})));   // 圖都解碼完再印，才不會缺圖
  const old = document.title; document.title = pdfName;   // 預設檔名
  addEventListener('afterprint', () => { document.title = old; }, { once: true }); b.disabled = false; print();
}

function redoList() {   // 從口袋系列帶過來的錯題
  const ids = LINK.redo.take().filter(id => qLv(id) && isOpen(id.split('-')[0]) && answered(id));
  history.replaceState(null, '', ids.length ? '#q' : '#review'); if (!ids.length) return route();
  begin('重做錯題', ids); run.start = true;
}
/** 批改後把手上的進度一起改掉，不必整份重抓 */
function noteFix(at, id, o) {
  results.delete(at); const h = home && home.at.find(a => a.id === at); if (!h) return;
  if (o.w < CLEAR_AFTER) h.w[id] = o.w; else delete h.w[id];
  if (o.right && !h.q[id]) h.q[id] = 1; if (!o.right && h.e && !(id in h.e)) h.e[id] = -1; badge();
}

Object.assign(ACT, {
  pdf: b => {
    const g = b.dataset.g, ch = filt && !(g && g[0] === 'c') ? '－' + bookOf(filt).name : '';
    pdfPart = 0; pdfSet = g ? { ids: groupIds(g), title: '錯題庫－' + groupName(g) + ch } : { ids: bookIds(), title: (tab === 'wrong' ? '錯題池' : '收藏本' + (fold ? '－' + (fold === '#none' ? '未分類' : fold) : '')) + ch };
    location.hash = '#pdf';
  }, pdfSave,
  review: () => { location.hash = '#review'; }, one: b => begin('單題練習', [b.dataset.id]), book: b => { const g = b.dataset.g; begin(g ? '錯題庫練習' : tab === 'wrong' ? '錯題練習' : '收藏練習', (g ? groupIds(g) : bookIds().sort()).slice(0, 20)); },
  fav: b => { const id = b.dataset.id; favOp(fav.q[id] ? { op: 'del', id } : { op: 'put', id, fold: '' }); b.closest('.favbox').outerHTML = favBox(id); },
  favDel: b => { favOp({ op: 'del', id: b.dataset.id }); reviewView(); },
  foldNew: () => { $('#ffbox').innerHTML = foldForm('add', ''); $('#ffbox input').focus(); },
  foldRename: () => { $('#ffbox').innerHTML = foldForm('rename', '', fold); $('#ffbox input').select(); },
  foldDel: b => {   // 按兩次才刪；題目留在收藏的「未分類」
    if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = '再按一次確定刪除（題目會移到未分類）'; return; }
    favOp({ op: 'move', fold, to: '' }); fold = ''; reviewView();
  },
});
document.addEventListener('click', e => {
  const d = (e.target.closest('button') || { dataset: {} }).dataset;
  if (d.part) { pdfPart = +d.part; pdfView(); } else if (d.tab) { tab = d.tab; reviewView(); } else if (d.libby) { libBy = d.libby; openG.clear(); reviewView(); } else if (d.foldtab != null) { fold = d.foldtab; reviewView(); }
});
document.addEventListener('change', e => {
  const t = e.target, id = t.dataset.fold; if (t.dataset.why1) return setCause(t);
  if (t.id === 'filt') { filt = t.value; reviewView(); }
  if (!id) return;
  if (t.value === '#new') { t.outerHTML = foldForm('put', id); view.querySelector(`.ff[data-id="${id}"] input`).focus(); return; }
  favOp({ op: 'put', id, fold: t.value }); toast(t.value ? `已放進「${t.value}」` : '已移到未分類'); if (location.hash === '#review' && tab === 'fav') reviewView();
});
document.addEventListener('submit', e => {
  const f = e.target; if (!f.dataset.ff) return;
  e.preventDefault(); const act = f.dataset.ff, id = f.dataset.id, name = cleanFold(f.querySelector('input').value);
  if (!name) return toast('請輸入收藏本名稱');
  if (!fav.f.includes(name) && act !== 'rename' && fav.f.length >= FOLD_MAX) return toast(`最多 ${FOLD_MAX} 本收藏本`);
  if (act === 'put') favOp({ op: 'put', id, fold: name }); else if (act === 'add') favOp({ op: 'add', fold: name }); else if (name !== fold) favOp({ op: 'move', fold, to: name });
  if (act !== 'put') fold = name;
  toast(act === 'put' ? `已放進「${name}」` : act === 'add' ? '已新增收藏本' : '已改名');
  const box = f.closest('.favbox'); if (box) box.outerHTML = favBox(id); else reviewView();
});
