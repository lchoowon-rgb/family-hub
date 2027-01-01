/* 우리가족 대시보드 */
(() => {
  // ───────── 가족 ─────────
  // 이름·학교 같은 집안 정보는 코드에 넣지 않아요 (공개 저장소에 올라가니까요).
  // 설정 → 가족 정보에서 정하면 가족 공용 저장소(비공개 구글 시트)에 저장돼요.
  const DEFAULT_MEMBERS = [
    { id: 'dad', name: '아빠', emoji: '👨', role: 'parent', goal: 100 },
    { id: 'mom', name: '엄마', emoji: '👩', role: 'parent', goal: 100 },
    { id: 'kid1', name: '첫째', emoji: '👧', role: 'kid', goal: 100 },
    { id: 'kid2', name: '둘째', emoji: '👦', role: 'kid', goal: 100 },
  ];
  const MEMBERS = DEFAULT_MEMBERS.map(m => ({ ...m }));
  const M = Object.fromEntries(MEMBERS.map(m => [m.id, m]));
  let SCHOOL = null; // { office, code, name, who }
  function applyFamily() {
    const f = Store.get('cfg:family') || {};
    for (const d of DEFAULT_MEMBERS) Object.assign(M[d.id], d, (f.members || {})[d.id] || {});
    SCHOOL = f.school && f.school.code ? f.school : null;
  }
  const XP = { plan: 10, todo: 10, diary: 10, read: 10, perPage: 1, perBook: 20 }; // XP는 무엇을 하든 한 번에 10. perPage·perBook은 독서 친구 성장 점수
  // 보석은 XP와 따로, 아껴서 줘요 (하루 10~15개쯤)
  // 보석은 천천히: 할 일마다 주지 않고, 하루 목표 XP를 채운 날에만 줘요 (하루 최대 5~8개)
  const GEMS = { todo: 0, goal: 5, allDone: 3, combo: 0, streak: { 3: 3, 7: 5, 14: 10, 30: 15, 50: 20, 100: 30, 200: 50, 365: 100 } };

  // ───────── 도우미 ─────────
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
  const today = () => ymd(new Date());
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const mondayOf = s => { const d = parse(s); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return ymd(d); };
  const fmtMD = s => { const d = parse(s); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const fmtLong = s => { const d = parse(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${DOW[d.getDay()]}요일`; };
  // 레퍼런스처럼 색깔 있는 선 아이콘
  const P = {
    cal: '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M7.5 13h.01M12 13h.01M16.5 13h.01M7.5 16.5h.01M12 16.5h.01"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 5.5l1 1 2-2M4 11.5l1 1 2-2M4 17.5l1 1 2-2"/>',
    meal: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 005 0V3M7 11v10"/><path d="M17 21V3c-2.2 1.3-3.5 4-3.5 7.5V13H17"/>',
    cart: '<path d="M3 4h2.2l2.3 11h10.2l2-8H6.3"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="16.5" cy="19.5" r="1.4"/>',
    chat: '<path d="M4 5.5A2.5 2.5 0 016.5 3h11A2.5 2.5 0 0120 5.5v8a2.5 2.5 0 01-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 014 14.5z"/><path d="M8.5 9.5h.01M12 9.5h.01M15.5 9.5h.01"/>',
    book: '<path d="M4 4.5A1.5 1.5 0 015.5 3H11v17H5.5A1.5 1.5 0 014 18.5z"/><path d="M20 4.5A1.5 1.5 0 0018.5 3H13v17h5.5a1.5 1.5 0 001.5-1.5z"/>',
    pen: '<path d="M4 20l4-1L19 8a2.1 2.1 0 00-3-3L5 16z"/><path d="M14 7l3 3"/>',
    home: '<path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    school: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M7 11.5V16c1.5 1.5 3 2 5 2s3.5-.5 5-2v-4.5"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 20h7M10 17h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
  };
  const ICOL = { cal: '#3b7cf6', list: '#3b7cf6', meal: '#ff9600', cart: '#22a55a', chat: '#f2b400', book: '#8b5cf6', pen: '#ec4899', home: 'currentColor', mail: 'currentColor', check: 'currentColor', sun: '#e8476a', school: '#ff9600', moon: '#3b7cf6', trophy: '#ff9600', plus: 'currentColor' };
  const I = (n, col) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="${col || ICOL[n]}" stroke-width="${n === 'check' ? 3.2 : 2}" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;
  const FLAME = '<svg class="ic" viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 1.5-4.5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" fill="#ff9600"/><path d="M12 12c.6 2 3 3 3 5.5a3 3 0 01-6 0c0-1.5.8-2.3 1.6-3 .2 1 .7 1.5 1.2 1.5 0-1.8-.4-2.7.2-4z" fill="#ffc800"/></svg>';
  const FLAME_OFF = FLAME.replace('#ff9600', '#d5dae3').replace('#ffc800', '#e9ecf1');
  const GEM = '<svg class="ic" viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="#1cb0f6"/><path d="M2 9h20M8 3l4 18M16 3l-4 18M6 3l2 6M18 3l-2 6" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" fill="none"/></svg>';
  const SPARK = '<svg class="spark" viewBox="0 0 24 24"><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b7cf6"/><stop offset=".5" stop-color="#a855f7"/><stop offset="1" stop-color="#58cc02"/></linearGradient></defs><path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z" fill="url(#sg)"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" fill="#ffc800"/></svg>';

  // 얼굴 사진: 설정에서 고르면 작게 줄여 가족 저장소(비공개 시트)에만 저장. 없으면 이모지.
  const photoOf = id => { const p = Store.get(`photo:${id}`)?.src; return typeof p === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p) ? p : ''; };
  const av = (id, size = '') => { const p = photoOf(id); return p ? `<span class="av ${size} c-${id} ph"><img src="${p}" alt=""></span>` : `<span class="av ${size} c-${id}">${M[id]?.emoji || '👪'}</span>`; };

  // ───────── 상태 ─────────
  const ui = {
    me: 'family', // 기록에 남는 '누가 했는지' 표시용
    draft: {}, // 계획 세우는 중 적은 시간·쉬기 (저장 전)
    viewer: sessionStorage.getItem('fam.viewer'), // 이번에 들어온 사람 (앱을 새로 열면 다시 물어요)
    tab: 'home', // 열 때는 항상 '오늘' 화면부터
    todoView: 'all',
    calMonth: today().slice(0, 7),
    calSel: today(),
    week: mondayOf(today()),
    usTab: 'mail',
    readWho: null,
    closed: new Set(),
    todoWho: 'all',
    diaryOpen: null,
    todoDate: null,
    calMode: 'ev',
  };
  const S = Store;
  const isNew = w => !(w.replies || []).length && !(w.hearts || []).length && Date.now() - w.at < 3 * 864e5;

  // ───────── 방학 ─────────
  // cfg:vacation = { who, from, to, off: [모든 수업이 없는 날] } · 방학 동안에는 vac 표시가 있는 시간표·매일 할 일만 보여요 (학기 것은 지우지 않고 숨김)
  const inVac = (who, date) => { const v = S.get('cfg:vacation'); return !!v && v.who === who && date >= v.from && date <= v.to; };
  const termOk = (t, date) => !t.repeat || t.repeat === 'none' || (t.group === '생활습관' || t.fixed && !t.vac) || !!t.vac === inVac(t.who, date);

  // ───────── 방학 문제집 진도표 ─────────
  // book:{id} = { who, title, pace, order, chapters: [[장 이름, [칸 이름…]]] } · 한 칸을 하면 bk:{id}:{장번호}:{칸} = { date }
  const booksOf = who => inVac(who, today()) ? S.list('book:').map(([k, v]) => ({ id: k.slice(5), ...v })).filter(b => b.who === who).sort((a, b) => (a.order || 0) - (b.order || 0)) : [];
  const unitsOf = b => b.chapters.flatMap((c, ci) => c[1].map(u => ({ ci, u, plan: b.plan?.[`${ci}:${u}`], done: S.get(`bk:${b.id}:${ci}:${u}`) })));
  // 공부한 날 수: 문제집 칸을 하나라도 한 날
  const studyDays = who => new Set(booksOf(who).flatMap(b => S.list(`bk:${b.id}:`).map(([, v]) => v.date)));
  const md = d => { const x = parse(d); return `${x.getMonth() + 1}/${x.getDate()}`; };
  // 긴 이름 속 날짜(1/4 …)는 칸 날짜와 겹치니 빼요
  const unitName = u => u.replace(/^\d+\/\d+ /, '');
  function bookCard(who) {
    const books = booksOf(who);
    if (!books.length) return '';
    const t = today(), sd = studyDays(who);
    const n = sd.size, dayNo = sd.has(t) ? n : n + 1;
    const step = (dayNo - 1) % 5 + 1;
    const stamps = [1, 2, 3, 4, 5].map(i => { const on = i < step || (i === step && sd.has(t)); return `<i class="${on ? 'on' : ''} ${i === step ? 'now' : ''}">${i === 5 ? '🎆' : on ? '⭐' : i}</i>`; }).join('');
    const chip = (b, x, late) => `<button class="uchip ${x.done ? 'on' : ''} ${late ? 'late' : ''}" data-bkunit="${b.id}:${x.ci}:${esc(x.u)}"><b>${x.done ? '✓ ' : ''}${esc(unitName(x.u))}</b><small>${x.done ? `${md(x.done.date)} 완료` : x.plan ? `${md(x.plan)}${late ? ' 밀림' : ''}` : '언제든'}</small></button>`;
    const next = books.flatMap(b => unitsOf(b).filter(x => x.plan > t && !x.done).map(x => x.plan)).sort()[0];
    const missionsOf = t => books.map(b => {
      const us = unitsOf(b);
      const now = us.filter(x => x.plan && (x.plan === t || (x.plan < t && !x.done) || x.done?.date === t));
      const extra = us.filter(x => !x.plan && x.done?.date === t);
      const list = [...now, ...extra];
      if (!list.length) return '';
      const left = list.filter(x => !x.done).length;
      return `<div class="mission" style="--bc:${b.color || '#8b5cf6'}"><div class="m-h"><span class="m-ic">${b.icon || '📘'}</span><b>${esc(b.short || b.title)}</b><span class="m-n">${left ? `${left}칸 남음` : '다 했어요 🎉'}</span></div>
        <div class="m-chips">${list.slice(0, 12).map(x => chip(b, x, x.plan && x.plan < t && !x.done)).join('')}</div></div>`;
    }).join('');
    const missions = missionsOf(t);
    const openId = books.some(b => b.id === ui.bookOpen) ? ui.bookOpen : null;
    const shelf = books.map(b => {
      const us = unitsOf(b), d = us.filter(x => x.done).length, pct = Math.floor(d / us.length * 100);
      return `<button class="shelf ${openId === b.id ? 'on' : ''}" data-bookopen="${b.id}" style="--bc:${b.color || '#8b5cf6'};--p:${d / us.length * 100}%"><span class="ring"><span>${b.icon || '📘'}</span></span><b>${esc(b.short || b.title)}</b><small>${pct}% · ${d}/${us.length}</small></button>`;
    }).join('');
    const ob = books.find(b => b.id === openId);
    let detail = '';
    if (ob) {
      const us = unitsOf(ob);
      detail = `<div class="b-detail" style="--bc:${ob.color || '#8b5cf6'}"><b>${esc(ob.title)}</b>
        ${ob.links?.length ? `<div class="book-links">${ob.links.filter(l => /^https:\/\//.test(l[1])).map(l => `<a class="pill" href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>`).join('')}</div>` : ''}
        <div class="tiny">${[ob.pace, ob.after].filter(Boolean).map(esc).join(' · ')}</div>
        ${ob.chapters.map((c, ci) => `<div class="book-name">${esc(c[0])}</div><div class="m-chips">${us.filter(x => x.ci === ci).map(x => chip(ob, x, x.plan && x.plan < t && !x.done)).join('')}</div>`).join('')}</div>`;
    }
    return `<div class="card book-card">
      <div class="stamp5"><div><b>공부 ${dayNo}일차</b><small>${step === 5 ? '오늘은 폭죽 데이! 🎆' : `폭죽까지 ${5 - step}일`}</small></div><div class="st5">${stamps}</div></div>
      <h3>🎯 오늘 할 공부</h3>
      ${missions || `<div class="empty">오늘은 잡힌 공부가 없어요 🛝</div>${next ? `<h3>👀 다음 공부 ${md(next)} <small class="tiny">미리 해도 돼요</small></h3>${missionsOf(next)}` : ''}`}
      <h3>📚 내 책장 <small class="tiny">눌러서 전체 보기</small></h3>
      <div class="shelves">${shelf}</div>${detail}</div>`;
  }
  function checkBook(key) {
    const k = `bk:${key}`;
    if (S.get(k)) return S.del(k, ui.me);
    S.put(k, { date: today() }, ui.me);
    const who = S.get(`book:${key.split(':')[0]}`)?.who, n = studyDays(who).size;
    if (n && n % 5 === 0) { confetti(160); setTimeout(() => confetti(120), 450); toast(`🎆 공부 ${n}일차 달성!`); }
    else confetti(14);
  }

  // ───────── 할 일 ─────────
  function occurs(t, date) {
    if (!t || date < t.date) return false;
    if (t.until && date > t.until) return false;
    if (!termOk(t, date)) return false;
    const dow = parse(date).getDay();
    switch (t.repeat) {
      case 'daily': return true;
      case 'weekdays': return dow >= 1 && dow <= 5;
      case 'weekend': return dow === 0 || dow === 6;
      case 'weekly': return (t.dow || []).includes(dow);
      case 'every2': return Math.round((parse(date) - parse(t.date)) / 864e5) % 2 === 0;
      default: return date === t.date;
    }
  }
  const isDone = (tid, date) => !!S.get(`done:${tid}:${date}`);
  // '생활습관' 묶음(또는 fixed 표시)은 고르지 않아도 오늘의 할 일에 늘 들어가요
  const isFixed = t => !!t && t.repeat && t.repeat !== 'none' && (t.fixed || t.group === '생활습관');
  function todosFor(who, date) {
    const out = [];
    const plan0 = S.get(`plan:${who}:${date}`);
    const planned = !!plan0 && plan0.final !== false;
    for (const [k, t] of S.list('todo:')) {
      if (t.who !== who) continue;
      const id = k.slice(5);
      if (occurs(t, date)) {
        const pl = S.get(`plan:${who}:${date}`);
        if (pl?.skip?.includes(id)) continue;
        if (pl?.pick && t.repeat && t.repeat !== 'none' && !pl.pick.includes(id) && !isFixed(t)) continue;
        const tm = pl?.times?.[id];
        out.push({ id, t: tm !== undefined ? { ...t, time: tm } : t, date, done: isDone(id, date) });
      }
      else if (date === today() && t.repeat && t.repeat !== 'none' && termOk(t, date) && S.get(`plan:${who}:${date}`)?.pick?.includes(id) && date >= t.date && !(t.until && date > t.until)) {
        const tm = S.get(`plan:${who}:${date}`)?.times?.[id];
        out.push({ id, t: tm !== undefined ? { ...t, time: tm } : t, date, done: isDone(id, date) });
      }
      // 지난 일주일 동안 못 한 한 번짜리 할 일은 오늘로 끌어와요
      else if (date === today() && (!t.repeat || t.repeat === 'none') && t.date < date && t.date >= addDays(date, -7) && !isDone(id, t.date))
        out.push({ id, t, date: t.date, done: false, late: true });
    }
    const gOrder = {}; out.forEach(x => { const g = x.t.group || ''; const o = x.t.order ?? x.t.created ?? 0; if (gOrder[g] === undefined || o < gOrder[g]) gOrder[g] = o; });
    if (planned) return out.sort((a, b) => (a.t.time || '99:99').localeCompare(b.t.time || '99:99') || (gOrder[a.t.group || ''] - gOrder[b.t.group || '']) || ((a.t.order ?? a.t.created ?? 0) - (b.t.order ?? b.t.created ?? 0)));
    return out.sort((a, b) => (gOrder[a.t.group || ''] - gOrder[b.t.group || '']) || (a.t.time || '99:99').localeCompare(b.t.time || '99:99') || ((a.t.order ?? a.t.created ?? 0) - (b.t.order ?? b.t.created ?? 0)));
  }

  // ───────── 주간 시간표 (학교·학원·출퇴근) ─────────
  const MCOLOR = { dad: '#3b7cf6', mom: '#ec4899', kid1: '#8b5cf6', kid2: '#ff9600' };
  // 끝나는 시간을 모르는 수업은 화면엔 시작만 보여 주고, '지금' 계산에만 1시간으로 봐요
  const schedAll = () => S.list('sched:').map(([k, v]) => ({ id: k.slice(6), ...v, ...(v.end ? {} : { end: addMin(v.start, 60), noEnd: true }) }));
  const onDate = (b, date) => {
    const vac = inVac(b.who, date);
    if (!!b.vac !== vac) return false;
    if (vac && (S.get('cfg:vacation').off || []).includes(date)) return false;
    if ((b.off || []).includes(date)) return false;
    return b.dates ? b.dates.includes(date) : (b.dow || []).includes(parse(date).getDay());
  };
  const schedFor = (who, date) => schedAll().filter(b => b.who === who && onDate(b, date)).sort((a, b) => a.start.localeCompare(b.start));
  const span = b => b.noEnd ? b.start : `${b.start}–${b.end}`;
  const bColor = b => b.color || kindOf(b).color;
  // 주소 끝에 ?t=17:00&d=2026-12-14 를 붙이면 그 시각·날짜로 미리 볼 수 있어요 (확인용)
  const QS = new URLSearchParams(location.search);
  const nowMin = () => { if (QS.get('t')) return TRACK.toMin(QS.get('t')); const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  const townDate = () => QS.get('d') || today();
  const kindOf = b => TRACK.KINDS[b.kind] || TRACK.KINDS.etc;

  // ───────── 경험치·연속 기록 ─────────
  // 체크 기록은 그 할 일이 아직 있고, 그날 오늘의 할 일에 들어 있을 때만 셈해요 (빼거나 지우면 XP·보석도 빠져요)
  function doneCounts(k, v) {
    const id = k.split(':')[1], t = S.get(`todo:${id}`);
    if (!t) return false;
    if (!t.repeat || t.repeat === 'none' || isFixed(t)) return true;
    const p = S.get(`plan:${v.who}:${v.date}`);
    return !p || !Array.isArray(p.pick) || p.pick.includes(id);
  }
  // XP 내역: 하루마다 [이름, 점수] 목록. 합계와 팝업이 같은 규칙을 써요
  function xpItems(who) {
    const out = {};
    const add = (d, label, n) => (out[d] = out[d] || []).push([label, n]);
    for (const [k, v] of S.list('done:')) if (v.who === who && doneCounts(k, v)) add(v.date, '✅ ' + (S.get(`todo:${k.split(':')[1]}`)?.text || '할 일'), XP.todo);
    for (const [k, v] of S.list(`diary:${who}:`)) if (v.text || v.mood) add(k.split(':')[2], '✏️ 오늘의 한 줄', XP.diary);
    const readDays = {}; for (const [, v] of S.list('read:')) if (v.who === who) (readDays[v.date] = readDays[v.date] || []).push(v.book || '책');
    for (const d in readDays) add(d, '📖 독서 기록 · ' + [...new Set(readDays[d])].join(', '), XP.read); // 독서는 하루 한 번
    for (const [k, v] of S.list(`plan:${who}:`)) { const d = k.split(':')[2];
      if (v.final !== false && ((v.pick || []).length || S.list('todo:').some(([, t]) => t.who === who && t.date === d && (!t.repeat || t.repeat === 'none')))) add(d, '🎯 오늘 계획 세우기', XP.plan); }
    return out;
  }
  function xpByDay(who) {
    const map = {}, items = xpItems(who);
    for (const d in items) map[d] = items[d].reduce((a, x) => a + x[1], 0);
    return map;
  }
  function stats(who) {
    const map = xpByDay(who);
    const t = today();
    let streak = 0, d = map[t] ? t : addDays(t, -1);
    while (map[d]) { streak++; d = addDays(d, -1); }
    const total = Object.values(map).reduce((a, b) => a + b, 0);
    const spent = S.list('redeem:').filter(([, r]) => r.who === who).reduce((a, [, r]) => a + (r.cost || 0), 0);
    const mon = mondayOf(t);
    let week = 0; for (let i = 0; i < 7; i++) week += map[addDays(mon, i)] || 0;
    const goal = S.get(`goal:${who}`)?.xp || M[who].goal;
    // 보너스는 지금 규칙의 값으로 셈하고, 하루 보너스(연속·다 끝냄)는 그날 체크한 일이 남아 있을 때만 셈해요
    const bonus = S.list(`bonus:${who}:`).reduce((a, [k, v]) => {
      const p = k.split(':'), last = p[p.length - 1];
      if (/^streak\d+$/.test(p[2])) return a + (GEMS.streak[+p[2].slice(6)] || 0);
      if (last === 'allDone' || /^combo\d+$/.test(last)) return a + ((map[p[2]] || 0) > 0 && S.list('done:').some(([dk, dv]) => dv.who === who && dv.date === p[2] && doneCounts(dk, dv)) ? (last === 'allDone' ? GEMS.allDone : GEMS.combo) : 0);
      return a + Math.min(v.gems || 0, 10);
    }, 0);
    const doneN = S.list('done:').filter(([k, v]) => v.who === who && doneCounts(k, v)).length;
    return { today: map[t] || 0, streak, total, gems: Object.values(map).filter(x => x >= goal).length * GEMS.goal - spent + bonus, week, goal, map };
  }
  const readPoints = who => S.list('read:').filter(([, v]) => v.who === who).reduce((a, [, v]) => a + (v.points || 0), 0);

  // ───────── 급식 (교육청 나이스) ─────────
  const mealCache = JSON.parse(localStorage.getItem('fam.meals') || '{}'); // date -> [dishes] ; 'w:YYYY-MM-DD' -> fetchedAt
  const mealLoading = {};
  function cleanDish(s) {
    return s.replace(/\([0-9.\s]*\)/g, '').replace(/\(급식\)/g, '').replace(/[*#]/g, '').replace(/&amp;/g, '&').trim();
  }
  async function loadWeekMeals(monday) {
    if (!SCHOOL) return;
    const key = 'w:' + SCHOOL.code + ':' + monday;
    if (mealLoading[key]) return;
    const fresh = mealCache[key] && Date.now() - mealCache[key] < 6 * 3600e3;
    if (fresh) return;
    mealLoading[key] = true;
    try {
      const from = monday.replace(/-/g, ''), to = addDays(monday, 4).replace(/-/g, '');
      const apiKey = localStorage.getItem('fam.neisKey');
      const url = `https://open.neis.go.kr/hub/mealServiceDietInfo?Type=json&pIndex=1&pSize=10&ATPT_OFCDC_SC_CODE=${SCHOOL.office}&SD_SCHUL_CODE=${SCHOOL.code}&MMEAL_SC_CODE=2&MLSV_FROM_YMD=${from}&MLSV_TO_YMD=${to}${apiKey ? '&KEY=' + apiKey : ''}`;
      const j = await (await fetch(url)).json();
      for (let i = 0; i < 5; i++) delete mealCache[addDays(monday, i)];
      const rows = j.mealServiceDietInfo?.[1]?.row || [];
      for (const r of rows) {
        const d = `${r.MLSV_YMD.slice(0, 4)}-${r.MLSV_YMD.slice(4, 6)}-${r.MLSV_YMD.slice(6, 8)}`;
        mealCache[d] = r.DDISH_NM.split(/<br\s*\/?>/i).map(cleanDish).filter(Boolean);
      }
      mealCache[key] = Date.now();
      localStorage.setItem('fam.meals', JSON.stringify(mealCache));
      render();
    } catch (e) { console.warn('meal', e); }
    finally { mealLoading[key] = false; }
  }
  const lunch = date => mealCache[date];

  // 겹치는 메뉴 찾기
  const STAPLE = ['밥', '쌀밥', '흰밥', '현미밥', '잡곡밥', '흑미밥', '보리밥', '김치', '배추김치', '깍두기', '총각김치', '석박지', '포기김치', '열무김치', '우유', '우유(급식)', '요구르트', '요플레', '과일'];
  const KEYS = ['카레', '돈까스', '돈가스', '커틀릿', '카츠', '불고기', '떡볶이', '짜장', '짬뽕', '스파게티', '파스타', '피자', '치킨', '닭강정', '닭갈비', '찜닭', '닭볶음', '제육', '미역국', '된장국', '된장찌개', '김치찌개', '순두부', '갈비', '수육', '보쌈', '볶음밥', '비빔밥', '라면', '우동', '국수', '냉면', '만두', '고등어', '연어', '갈치', '삼치', '새우', '오징어', '함박', '햄버거', '버거', '떡국', '잡채', '부대찌개', '탕수육', '덮밥', '김밥', '샌드위치', '계란말이', '어묵', '소시지', '육개장', '곰탕', '설렁탕', '감자탕', '콩나물국', '북엇국', '동태', '마파두부', '쌀국수', '오므라이스', '리조또', '그라탕', '떡갈비', '너겟', '핫도그', '토스트', '주먹밥', '유부초밥', '샤브', '훠궈', '탕수', '깐풍', '유린기', '가츠동', '규동', '스테이크', '삼겹', '목살', '족발', '감자조림', '장조림', '멸치볶음', '시금치', '콩나물무침', '숙주', '김자반', '두부조림', '어묵볶음'];
  const norm = s => s.replace(/\s+/g, '').replace(/돈까스/g, '돈가스');
  function overlaps(home, school) {
    const a = norm(cleanDish(home)), b = norm(school);
    if (a.length < 2 || b.length < 2 || STAPLE.includes(a) || STAPLE.includes(b)) return false;
    if (a.includes(b) || b.includes(a)) return true;
    return KEYS.some(k => { const n = norm(k); return a.includes(n) && b.includes(n); });
  }
  const splitDishes = s => (s || '').split(/[\n,·/]+/).map(x => x.trim()).filter(Boolean);
  // 그날 집 메뉴(아침·저녁) 중 점심과 겹치는 것
  function hitsFor(date) {
    const l = lunch(date) || [];
    const m = S.get(`menu:${date}`) || {};
    const home = [...splitDishes(m.b), ...splitDishes(m.d)];
    const pairs = [];
    for (const h of home) for (const s of l) if (overlaps(h, s)) pairs.push([h, s]);
    return pairs;
  }

  // ───────── 렌더 ─────────
  // 다시 그려도 안쪽 목록(매일 할 일 등)의 스크롤 위치가 위로 튀지 않게 기억했다가 되돌려요
  function render() {
    const sel = '.plan2 > .pcol, .sheet';
    const before = [...document.querySelectorAll(sel)].map(e => e.scrollTop);
    render0();
    const after = [...document.querySelectorAll(sel)];
    if (after.length === before.length) after.forEach((e, i) => { if (before[i]) e.scrollTop = before[i]; });
  }
  function render0() {
    applyFamily();
    if (ui.tab === 'menu') { ui.tab = 'cal'; ui.calMode = 'menu'; }
    if (!ui.viewer || (ui.viewer !== 'all' && !M[ui.viewer])) return renderWhoAmI();
    $('#app').innerHTML = `
      ${topBar()}
      <main id="main">${cheerBar()}${{ home: viewHome, cal: viewCalPage, read: viewRead, us: viewUs }[ui.tab]()}</main>
      ${tabBar()}`;
    if (ui.tab === 'home') loadWeekMeals(mondayOf(today()));
    if (ui.tab === 'cal' && ui.calMode === 'menu') loadWeekMeals(ui.week);
  }

  // 응원 전광판: 최근 3일 메시지가 옆으로 흘러가요
  const cheers = () => S.list('cheer:').map(([k, v]) => ({ id: k.slice(6), ...v })).filter(c => c.date >= addDays(today(), -2)).sort((a, b) => b.id - a.id);
  // 우리 집 응원 친구 '반짝이' (직접 그린 별 캐릭터)
  const BUDDY = `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M32 3 C35 3 37 6 40 14 L43 20 L52 21 C61 22 63 28 56 34 L49 40 L51 50 C53 60 47 63 39 58 L32 54 L25 58 C17 63 11 60 13 50 L15 40 L8 34 C1 28 3 22 12 21 L21 20 L24 14 C27 6 29 3 32 3 Z" fill="#ffd43b" stroke="#7a5c45" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="24" cy="31" rx="4" ry="5.5" fill="#3b2a1e"/><ellipse cx="40" cy="31" rx="4" ry="5.5" fill="#3b2a1e"/><circle cx="25.5" cy="29" r="1.6" fill="#fff"/><circle cx="41.5" cy="29" r="1.6" fill="#fff"/>
    <ellipse cx="17" cy="39" rx="4" ry="2.6" fill="#ff8fab"/><ellipse cx="47" cy="39" rx="4" ry="2.6" fill="#ff8fab"/>
    <path d="M26 40 Q32 49 38 40 Z" fill="#e8590c" stroke="#7a5c45" stroke-width="2" stroke-linejoin="round"/></svg>`;
  // 지금 상황에 맞춰 반짝이가 말을 걸어요
  function buddyLines() {
    const who = ui.viewer !== 'all' ? ui.viewer : '';
    if (!who) return ['우리 가족 안녕! 나 반짝이야 ✨', '오늘도 서로 한마디씩 응원해요 💛'];
    const name = M[who].name, code = name.charCodeAt(name.length - 1) - 0xac00;
    const call = who.startsWith('kid') ? `${name}${code >= 0 && code % 28 ? '아' : '야'}` : name;
    const l = todosFor(who, today()), done = l.filter(x => x.done).length, h = nowMin() / 60;
    const first = h < 11 ? `${call}, 좋은 아침! 기다리고 있었어 👀` : h < 18 ? `${call}, 나 왔어! 오늘 뭐부터 해 볼까?` : `${call}, 오늘 하루 수고했어 🌙`;
    const prog = !l.length ? '계획을 세우면 내가 응원할게!' : done === l.length ? '다 해냈어?! 진짜 최고야 🎉' : done ? `벌써 ${done}개 했네! 남은 건 ${l.length - done}개 💪` : '딱 하나만 먼저 해 보자. 할 수 있어!';
    return [first, prog];
  }
  function cheerBar() {
    const list = cheers();
    // 반짝이의 말 + 가족이 보낸 응원이 번갈아 계속 흘러요
    const items = [...buddyLines().map(text => ({ who: '⭐ 반짝이', text })), ...list.map(c => ({ who: `${M[c.from]?.emoji || '💛'} ${M[c.from]?.name || '가족'}`, text: c.text }))];
    // 화면보다 길어질 때까지 반복한 뒤 두 벌을 이어 붙여 빈틈 없이 돌려요
    const len = items.reduce((n, c) => n + c.text.length + c.who.length + 4, 0), times = Math.max(1, Math.ceil(120 / len));
    const half = Array(times).fill(items).flat().map(c => `<span><b>${esc(c.who)}</b>${esc(c.text)}</span>`).join('');
    const sec = Math.round(len * times / 4);
    // 화면을 다시 그려도 글자가 처음으로 튀지 않게 시각에 맞춰 위치를 잡아요
    return `<div class="cheer" data-act="cheer"><div class="cheer-buddy">${BUDDY}</div><div class="cheer-win"><div class="cheer-run" style="animation-duration:${sec}s;animation-delay:-${(Date.now() / 1000 % sec).toFixed(2)}s"><div>${half}</div><div aria-hidden="true">${half}</div></div></div><button class="cheer-btn" data-act="cheer">💌 응원 보내기</button></div>`;
  }
  function openCheer() {
    const me = ui.viewer !== 'all' ? ui.viewer : '';
    const list = cheers();
    sheet(`<h3>💌 응원 보내기</h3>
      ${me ? '' : `<div class="field"><label>누가 보내요?</label>${whoPick('from', ['mom'], false)}</div>`}
      <div class="field"><label>응원 한마디 (60자까지)</label><input type="text" id="f_cheer" maxlength="60" placeholder="예) 오늘도 힘내! 사랑해"></div>
      <div class="pills">${['오늘도 화이팅! 💪', '사랑해 ❤️', '잘하고 있어 👍', '고마워 😊'].map(t => `<button class="pill" data-cheerq="${t}">${t}</button>`).join('')}</div>
      <button class="btn block" data-act="sendCheer">전광판에 올리기</button>
      ${list.map(c => `<div class="cheer-item"><span>${esc(M[c.from]?.name || '가족')} · ${esc(c.text)}<small>${fmtMD(c.date)}</small></span><button class="linkish" data-delcheer="${c.id}">지우기</button></div>`).join('')}`);
  }

  function topBar() {
    const titles = { home: '우리가족 허브', cal: ui.calMode === 'menu' ? '이주의 메뉴' : ui.calMode === 'sched' ? '주간 시간표' : '이번 달 일정', read: '독서 친구', us: '마음 우체통' };
    const st = S.status;
    const badge = st === 'local' ? '<span class="pill-badge local">이 폰만</span>' : st === 'err' ? '<span class="pill-badge err">연결 확인</span>' : '<span class="pill-badge">가족 연결</span>';
    if (ui.tab === 'home' && ui.viewer && ui.viewer !== 'all') {
      const h = nowMin() / 60; titles.home = `${h < 11 ? '좋은 아침' : h < 17 ? '안녕' : '좋은 저녁'}, ${esc(M[ui.viewer].name)} ${h < 17 ? '☀️' : '🌙'}`;
    }
    return `<header class="top">
      <div class="brand"><h1>${titles[ui.tab]} ${ui.tab === 'home' && ui.viewer !== 'all' && S.status === 'local' ? '' : badge}</h1><div class="subt">${fmtLong(today())} · 오늘도 함께</div></div>
      ${ui.tab === 'home' && ui.viewer && ui.viewer !== 'all' ? topStats(ui.viewer) : ''}
      <button class="me-chip ${ui.viewer !== 'all' ? 'c-' + ui.viewer : ''}" data-act="whoami">${ui.viewer === 'all' ? '👨‍👩‍👧‍👦 가족 모두' : av(ui.viewer, 's') + esc(M[ui.viewer].name)} <span class="tiny">바꾸기</span></button>
      <button class="icon-btn" data-act="settings" aria-label="설정">⚙️</button>
    </header>`;
  }

  function xpBreakdown(who, s) {
    const l = xpItems(who)[today()] || [];
    return `<div class="xp-pop" role="tooltip"><b>오늘 XP 내역</b>
      ${l.length ? l.map(([t, n]) => `<div class="xr"><span>${esc(t)}</span><em>+${n}</em></div>`).join('') : '<div class="xr none">아직 없어요. 할 일을 체크하면 +10씩 쌓여요</div>'}
      <div class="xr sum"><span>합계</span><em>${s.today} / ${s.goal}</em></div></div>`;
  }
  function topStats(who) {
    const s = stats(who);
    return `<div class="top-stats">
      <div class="tchip lime xp-chip" tabindex="0" aria-label="오늘 XP 내역 보기">${ring(s.today, s.goal, '#58cc02')}<b>${s.today}<small>/${s.goal}</small></b><span>오늘 XP</span>${xpBreakdown(who, s)}</div>
      <div class="tchip pink">${s.streak ? FLAME : FLAME_OFF}<b style="color:${s.streak ? '#ff7a00' : 'inherit'}">${s.streak}일</b><span>연속</span></div>
      <div class="tchip blue">${GEM}<b style="color:#1c9ee6">${s.gems}</b><span>보석</span></div></div>`;
  }

  function tabBar() {
    const unread = S.list('wish:').filter(([, w]) => isNew(w)).length;
    const tabs = [['home', 'home', '오늘'], ['cal', 'cal', '달력'], ['read', 'book', '독서'], ['us', 'mail', '우체통']];
    return `<nav class="tabbar"><button class="home-logo" data-act="whoami" aria-label="처음 화면으로">🏡</button>${tabs.map(([id, ic, nm]) => `<button class="${ui.tab === id ? 'on' : ''}" data-tab="${id}"><span class="tb">${I(ic, 'currentColor')}</span>${nm}${id === 'us' && unread ? `<span class="badge">${unread}</span>` : ''}</button>`).join('')}</nav>`;
  }

  function renderWhoAmI() {
    $('#app').innerHTML = `<div class="splash">
      <div class="who-hello">🏡</div>
      <h1>누구로 들어갈까요?</h1>
      <p class="muted">고른 사람의 오늘 할 일이 먼저 보여요. 위쪽 이름을 누르면 언제든 바꿀 수 있어요.</p>
      <div class="whoami">${MEMBERS.map(m => { const l = todosFor(m.id, today()); const dn = l.filter(x => x.done).length;
        return `<button class="c-${m.id}" data-pick-me="${m.id}">${av(m.id, 'l')}${esc(m.name)}<span class="tiny">${l.length ? `할 일 ${dn}/${l.length}` : '오늘 계획 세우기'}</span></button>`; }).join('')}
        <button class="fam-btn" data-pick-me="all">👨‍👩‍👧‍👦 가족 모두 보기</button></div>
    </div>`;
  }

  // ── 오늘 ──
  function ring(v, goal, color) {
    const p = Math.min(1, v / goal), r = 16, c = 2 * Math.PI * r;
    return `<svg class="ring" viewBox="0 0 40 40"><circle cx="20" cy="20" r="${r}" stroke="#e3e7ee" stroke-width="6" fill="none"/>
      <circle cx="20" cy="20" r="${r}" stroke="${color}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" transform="rotate(-90 20 20)"/>
      ${p >= 1 ? `<path d="M13.5 20.5l4 4 9-9" stroke="${color}" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : `<text x="20" y="24" text-anchor="middle" font-size="11" font-weight="900" fill="#1d2433">${Math.round(p * 100)}</text>`}</svg>`;
  }

  function statStrip(who) {
    const s = stats(who);
    return `<div class="stats">
      <div class="stat">${ring(s.today, s.goal, '#58cc02')}<div><b>${s.today}<small style="font-size:12px;color:var(--sub)">/${s.goal}</small></b><span>오늘 XP</span></div></div>
      <div class="stat">${s.streak ? FLAME : FLAME_OFF}<div><b style="color:${s.streak ? '#ff9600' : 'inherit'}">${s.streak}일</b><span>연속 기록</span></div></div>
      <div class="stat">${GEM}<div><b style="color:#1cb0f6">${s.gems}</b><span>보석</span></div></div>
    </div>`;
  }

  // 듀오링고처럼 캐릭터가 말을 걸어요 — 가족 전체 기준
  function coachLine() {
    const t = today();
    let total = 0, done = 0;
    const per = MEMBERS.map(m => { const l = todosFor(m.id, t); total += l.length; const dn = l.filter(x => x.done).length; done += dn; return { m, left: l.length - dn, s: stats(m.id) }; });
    const best = [...per].sort((a, b) => b.s.today - a.s.today)[0];
    const nearEvo = MEMBERS.map(m => { const p = S.get(`pet:${m.id}`); if (!p) return null; const pts = readPoints(m.id); const nx = PETS.STAGES[PETS.stageOf(pts) + 1]; return nx ? { m, p, gap: nx.min - pts } : null; }).filter(Boolean).sort((a, b) => a.gap - b.gap)[0];
    if (total && done === total) return ['오늘 가족 할 일 모두 끝! 최고예요 🎉', `오늘의 1등은 ${best.m.name} (${best.s.today} XP)`];
    if (nearEvo && nearEvo.gap <= 40) return [`${nearEvo.m.name}의 ${nearEvo.p.name}, ${nearEvo.gap}점만 더 읽으면 진화해요!`, '오늘 몇 쪽 읽어 볼까요?'];
    if (total) return [`오늘 가족 할 일 ${done}/${total} 했어요`, best.s.today ? `지금 1등은 ${best.m.name} (${best.s.today} XP) 🔥` : '하나씩 체크하면 XP가 쌓여요'];
    return ['오늘도 함께 힘내요!', '할 일을 추가하면 같이 체크할 수 있어요'];
  }
  function familyCard() {
    const [line, sub] = coachLine();
    const lead = MEMBERS.map(m => ({ m, p: S.get(`pet:${m.id}`), pts: readPoints(m.id) })).filter(x => x.p).sort((a, b) => b.pts - a.pts)[0];
    return `<div class="card">
      <div class="coach"><div class="pet">${lead ? PETS.svg(lead.p.kind, PETS.stageOf(lead.pts)) : PETS.svg('star', 0)}</div>
        <div class="bubble">${esc(line)}<small>${esc(sub)}</small></div></div>
      <div class="fam-stats">${MEMBERS.map(m => { const s = stats(m.id); return `<div class="fs c-${m.id}">
        ${ring(s.today, s.goal, '#58cc02')}<b>${esc(m.name)}</b>
        <span>${s.streak ? '🔥' : '·'} ${s.streak}일 · 💎 ${s.gems}</span></div>`; }).join('')}</div>
    </div>`;
  }

  const REP = { daily: '매일', weekdays: '평일', weekend: '주말', weekly: '매주', every2: '이틀마다' };
  const CHECK = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#1d2433" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function todoBlock(who, date, big) {
    const list = todosFor(who, date);
    const done = list.filter(x => x.done).length;
    const pct = list.length ? done / list.length * 100 : 0;
    // 내 목록은 펼치고, 다른 가족은 접어서 진행 막대만 보여요 (눌러서 펼치기)
    const open = big || !ui.closed.has(who);
    let lastG = null;
    const rows = list.map(x => {
      const g = x.t.group || '';
      const head = g !== lastG && g ? `<div class="tgroup">${esc(g)}</div>` : '';
      lastG = g;
      return `${head}<div class="todo ${x.done ? 'done' : ''}">
          <button class="chk" data-toggle="${x.id}" data-date="${x.date}" data-who="${who}" aria-label="완료">${x.done ? CHECK : ''}</button>
          ${x.t.time ? `<span class="ttime">${esc(x.t.time)}</span>` : ''}
          <button class="txt" data-edittodo="${x.id}">${esc(x.t.text)}${x.late ? `<span class="tag warn">${fmtMD(x.date)} 밀린 일</span>` : ''}${REP[x.t.repeat] && x.t.repeat !== 'weekdays' && x.t.repeat !== 'weekend' && x.t.repeat !== 'daily' ? `<span class="tag">${REP[x.t.repeat]}</span>` : ''}
            ${x.t.note ? `<small>${esc(x.t.note)}</small>` : ''}${x.t.by && x.t.by !== who && (!x.t.repeat || x.t.repeat === 'none') ? `<small>${M[x.t.by]?.name}가 부탁했어요</small>` : ''}</button>
        </div>`;
    }).join('');
    if (big) return `<div class="member-block big c-${who}">
      ${list.length ? `<div class="big-prog"><div class="bar"><i style="width:${pct}%"></i></div><b>${done}/${list.length}${done === list.length ? ' 🎉' : ''}</b></div>` : ''}
      ${rows || `<div class="empty">아직 할 일이 없어요. 위에서 오늘의 계획을 세워 보세요!</div>`}
      ${date === today() && planIsDone(who, date) ? `<button class="add-btn" data-act="replan" data-who="${who}">← 계획 화면으로 돌아가서 고치기</button>` : `<button class="add-btn" data-addtodo="${who}">＋ 할 일 추가</button>`}
    </div>`;
    return `<div class="member-block c-${who}">
      <button class="member-head" data-opentodo="${who}">${av(who)}${M[who].name}<span class="prog">${list.length ? `${done}/${list.length}${done === list.length ? ' 🎉' : ''}` : ''} <span class="caret">${open ? '▲' : '▼'}</span></span></button>
      ${list.length ? `<div class="bar" style="margin-bottom:6px"><i style="width:${pct}%"></i></div>` : ''}
      ${open ? (rows || `<div class="empty">아직 할 일이 없어요</div>`) + `<button class="add-btn" data-addtodo="${who}">＋ ${M[who].name} 할 일 추가</button>` : ''}
    </div>`;
  }

  function eventsOn(date) {
    return S.list('ev:').map(([k, v]) => ({ id: k.slice(3), ...v }))
      .filter(e => e.date <= date && (e.end || e.date) >= date)
      .sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
  }
  const evColor = e => { const w = e.who || []; return w.length === 1 ? `c-${w[0]}` : ''; };
  function evRow(e, showDate) {
    const whos = e.who?.length ? e.who : [];
    return `<div class="ev ${evColor(e)}" data-editev="${e.id}">
      <span class="bar-c"></span>
      <div class="when">${showDate ? fmtMD(e.date) + '<br>' : ''}${e.time || '하루'}</div>
      <div class="what">${esc(e.title)}${e.note ? `<small>${esc(e.note)}</small>` : ''}</div>
      <div class="who">${whos.length === 4 || !whos.length ? '<span class="tag green">가족</span>' : whos.map(w => av(w, 's')).join('')}</div>
    </div>`;
  }

  // 레퍼런스 "Today's Meal": 아이콘 + 제목 + 설명
  function mealCard(date) {
    const dow = parse(date).getDay();
    const l = lunch(date);
    const hits = hitsFor(date);
    const hs = new Set(hits.map(h => h[1])), hh = new Set(hits.map(h => h[0]));
    const m = S.get(`menu:${date}`) || {};
    const dish = (arr, set) => arr.map(x => `<span class="dish ${set.has(x) ? 'hit' : ''}">${esc(x)}</span>`).join(', ');
    return `<div class="card">
      <h2>${I('meal')} 오늘의 식사 <button class="more" data-calmode="menu">이번 주 식단 →</button></h2>
      <button class="meal-row" data-editmenu="${date}"><span class="mi b">${I('sun', 'currentColor')}</span><div class="mb"><b>아침</b><div>${m.b ? dish(splitDishes(m.b), hh) : '눌러서 적기'}</div></div></button>
      <div class="meal-row"><span class="mi l">${I('school', 'currentColor')}</span><div class="mb"><b>점심 ${SCHOOL ? `<span class="tag">${esc(M[SCHOOL.who]?.name || '')} 학교 급식</span>` : ''}</b><div>${!SCHOOL ? '⚙️ 설정 → 가족 정보에서 학교를 정하면 급식이 나와요' : l ? dish(l, hs) : (dow === 0 || dow === 6 ? '주말이라 급식이 없어요' : '급식 정보를 불러오는 중이에요')}</div></div></div>
      <button class="meal-row" data-editmenu="${date}"><span class="mi d">${I('moon', 'currentColor')}</span><div class="mb"><b>저녁</b><div>${m.d ? dish(splitDishes(m.d), hh) : '눌러서 적기'}</div></div></button>
      ${hits.length ? `<div class="overlap-note">⚠️ 점심이랑 겹쳐요: ${hits.map(h => esc(h[0])).join(', ')}</div>` : ''}
    </div>`;
  }

  // 레퍼런스 "Message Board": 포스트잇
  function boardCard() {
    const all = S.list('wish:').map(([k, v]) => ({ id: k.slice(5), ...v })).sort((a, b) => b.at - a.at);
    const show = all.slice(0, 3);
    return `<div class="card">
      <h2>${I('chat')} 메시지 보드 <button class="more" data-tab="us">모두 보기 →</button></h2>
      ${show.length ? show.map(w => noteHTML(w, false)).join('') : '<div class="empty">엄마·아빠에게 바라는 점을 보내 보세요</div>'}
      <button class="btn block small ghost" data-act="writewish">✉️ 마음 편지 쓰기</button>
    </div>`;
  }

  // 레퍼런스 "Grocery List": 장보기
  function shopCard() {
    const items = S.list('shop:').map(([k, v]) => ({ id: k.slice(5), ...v })).sort((a, b) => (a.done - b.done) || a.at - b.at);
    return `<div class="card">
      <h2>${I('cart')} 장보기 목록 ${items.filter(i => !i.done).length ? `<span class="tag">${items.filter(i => !i.done).length}개</span>` : ''}
        ${items.some(i => i.done) ? '<button class="more" data-act="clearShop">산 것 지우기</button>' : ''}</h2>
      ${items.map(i => `<div class="shop-item ${i.done ? 'done' : ''}"><button class="chk" data-shop="${i.id}">${i.done ? I('check', '#fff') : ''}</button><span>${esc(i.text)}</span><button class="del" data-delshop="${i.id}">✕</button></div>`).join('') || '<div class="empty">살 것을 적어 두세요</div>'}
      <div class="inline-add"><input type="text" id="shopIn" placeholder="예) 우유, 계란 한 판" maxlength="40" enterkeyhint="done"><button class="btn small" data-act="addShop">추가</button></div>
    </div>`;
  }

  function diaryCard(date) {
    return `<div class="card">
      <h2>${I('pen')} 오늘의 한 줄 <span class="tag warn">한 줄 쓰면 +${XP.diary} XP</span></h2>
      ${MEMBERS.map(m => { const d = S.get(`diary:${m.id}:${date}`); return d && (d.text || d.mood) ? diaryItem(m.id, date, d, true) :
        `<button class="diary-empty c-${m.id}" data-writediary="${m.id}">${av(m.id)}<span>${esc(m.name)}의 오늘 한 줄 쓰기</span><b>＋</b></button>`; }).join('')}
      <button class="add-btn" data-act="diaryHistory">📖 지난 일기 보기</button>
    </div>`;
  }
  function diaryItem(who, date, d, editable) {
    const reacts = d.react || {};
    const opts = ['❤️', '👍', '😂', '🥹'];
    return `<div class="diary-item">${av(who)}<div class="bub"><b>${M[who].name} ${d.mood || ''}</b>${editable ? `<button class="more" data-writediary="${who}" style="float:right;font-size:12px;color:var(--blue);font-weight:700">고치기</button>` : ''}<div>${esc(d.text || '')}</div>
      <div class="react">${opts.map(e => { const n = Array.isArray(reacts[e]) ? reacts[e].length : (reacts[e] || 0); return `<button class="${n ? 'on' : ''}" data-react="${who}|${date}|${e}">${e}${n ? ' ' + n : ''}</button>`; }).join('')}</div></div></div>`;
  }

  // 달력 칸 (레퍼런스: 숫자 + 점)
  function calGrid(month, big) {
    const [y, m] = month.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const start = addDays(ymd(first), -first.getDay());
    const t = today();
    const cells = [];
    for (let i = 0; i < 42; i++) {
      const d = addDays(start, i);
      if (i >= 35 && d.slice(0, 7) !== month) break;
      const evs = eventsOn(d);
      const dow = parse(d).getDay();
      cells.push(`<button class="d ${d.slice(0, 7) !== month ? 'out' : ''} ${d === t ? 'today' : ''} ${big && d === ui.calSel && d !== t ? 'sel' : ''} ${dow === 0 ? 'sun' : dow === 6 ? 'sat' : ''}" data-calsel="${d}">
        <span class="n">${parse(d).getDate()}</span>
        <span class="dots">${evs.slice(0, 3).map(e => `<i class="${evColor(e)}"></i>`).join('')}</span>
        ${big ? evs.slice(0, 3).map(e => `<span class="lbl ${evColor(e)}" title="${esc(e.title)}">${esc(e.title)}</span>`).join('') : ''}
      </button>`);
    }
    return `<div class="cal ${big ? 'big' : ''}">${['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d, i) => `<div class="dow">${DOW[i]}</div>`).join('')}${cells.join('')}</div>`;
  }

  function quickBar() {
    return `<div class="quickbar">${SPARK}<input type="text" id="quickIn" placeholder="빠르게 적기… (엔터 = 할 일로)" maxlength="60" enterkeyhint="done">
      <button class="q" data-quick-as="todo" aria-label="할 일로">${I('list', 'currentColor')}</button>
      <button class="q" data-quick-as="ev" aria-label="일정으로">${I('cal', 'currentColor')}</button>
      <button class="q" data-quick-as="shop" aria-label="장보기로">${I('cart', 'currentColor')}</button></div>`;
  }

  function trackCard() {
    const t = townDate(), n = nowMin();
    const find = (l, f) => l.find(f) || null;
    const rows = MEMBERS.map(m => {
      const l = schedFor(m.id, t);
      return { id: m.id, name: esc(m.name), emoji: m.emoji, color: MCOLOR[m.id],
        cur: find(l, b => TRACK.toMin(b.start) <= n && n < TRACK.toMin(b.end)), next: find(l, b => TRACK.toMin(b.start) > n && b.kind !== 'move'), prev: [...l].reverse().find(b => TRACK.toMin(b.end) <= n && b.kind !== 'move') || null };
    });
    // 오른쪽 '오늘' 칸: 아이·엄마·아빠 중 골라 보기
    const kid0 = SCHOOL?.who || 'kid1';
    const kid = M[ui.dayWho] ? ui.dayWho : kid0;
    const isParent = kid === 'dad' || kid === 'mom';
    const kl = schedFor(kid, t);
    const nextIdx = kl.findIndex(b => TRACK.toMin(b.start) > n);
    const hm = m => m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + (m % 60) + '분' : ''}` : `${m}분`;
    const steps = kl.map((b, i) => {
      const s0 = TRACK.toMin(b.start), e0 = TRACK.toMin(b.end);
      const st = e0 <= n ? 'past' : s0 <= n ? 'now' : i === nextIdx ? 'next' : '';
      const k = kindOf(b);
      const extra = b.noEnd ? '' : st === 'now' ? `<div class="kbar"><i style="width:${(n - s0) / (e0 - s0) * 100}%"></i></div><small>${hm(e0 - n)} 남음</small>`
        : st === 'next' ? `<small>${hm(s0 - n)} 뒤 시작</small>` : '';
      return `<div class="kstep ${st}" style="--kc:${bColor(b)}"><span class="kt">${esc(span(b))}</span><b>${k.emoji} ${esc(b.place || k.label)}</b>${st === 'now' ? '<span class="tag green">지금</span>' : st === 'next' ? '<span class="tag blue">다음</span>' : ''}${extra}</div>`;
    }).join('');
    return `<div class="card town-card">
      <div class="town-head"><b>🏘️ 지금 우리 가족은?</b><span class="tiny">${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}</span><button class="more" data-calmode="sched">시간표 ✎</button></div>
      <div class="town-wrap">${TRACK.town(rows, n, S.get('cfg:places') || [])}
        <div class="kid-day c-${kid}">
          <div class="pills day-who">${MEMBERS.filter(m => m.id !== 'kid2').map(m => `<button class="pill ${m.id === kid ? 'on' : ''}" data-daywho="${m.id}">${m.emoji} ${esc(m.name)}</button>`).join('')}</div>
          <div class="kd-h">${av(kid, 's')} ${esc(M[kid].name)}의 오늘${isParent ? `<button class="more" data-commute="${kid}">🚗 출퇴근 ✎</button>` : ''}</div>
          ${steps || (isParent ? `<div class="empty">오늘은 출퇴근 일정이 없어요<br><button class="btn small" data-commute="${kid}" style="margin-top:8px">🚗 출퇴근 시간 넣기</button></div>` : '<div class="empty">오늘은 학교·학원 일정이 없어요 🎈</div>')}</div>
      </div>
    </div>`;
  }

  function viewHome() {
    if (ui.viewer !== 'all') return viewMyHome();
    const t = today();
    const td = ui.todoDate || t;
    const people = ui.todoWho === 'all' ? MEMBERS.map(m => m.id) : [ui.todoWho];
    const evs = eventsOn(t), evsTom = eventsOn(addDays(t, 1));
    const [y, mo] = t.split('-').map(Number);
    const banner = S.status === 'local' ? `<div class="banner">📱 <div>지금은 <b>이 폰에만</b> 저장돼요. 가족과 함께 쓰려면 ⚙️ 설정에서 연결해 주세요.</div></div>` : '';
    return `${banner}
      ${trackCard()}
      <div class="grid hub" style="margin-top:12px">
        <div class="grid">
          ${familyCard()}
          <div class="card">
            <h2>${I('list')} 할 일
</h2>
            <div class="pills" style="margin-bottom:10px">
              <button class="pill ${ui.todoWho === 'all' ? 'on' : ''}" data-todowho="all">전체</button>
              ${MEMBERS.map(m => `<button class="pill ${ui.todoWho === m.id ? 'on' : ''}" data-todowho="${m.id}">${m.emoji} ${esc(m.name)}</button>`).join('')}
            </div>
            <div class="datebar"><button class="nav sm" data-tdnav="-1">‹</button><b>${td === t ? '오늘 · ' : ''}${fmtLong(td)}</b><button class="nav sm" data-tdnav="1">›</button>${td !== t ? '<button class="pill" data-tdnav="0">오늘로</button>' : ''}</div>
            ${people.map(id => todoBlock(id, td)).join('')}
          </div>
        </div>
        <div class="grid">
          <div class="card">
            <h2>${I('cal')} ${y}년 ${mo}월 <button class="more" data-tab="cal">크게 보기 →</button></h2>
            ${calGrid(t.slice(0, 7), false)}
            <hr class="soft">
            ${evs.length ? evs.map(e => evRow(e)).join('') : '<div class="empty">오늘은 일정이 없어요</div>'}
            ${evsTom.length ? `<div class="tiny" style="margin-top:8px">내일</div>${evsTom.map(e => evRow(e)).join('')}` : ''}
            <button class="add-btn" data-addev="${t}">＋ 일정 추가</button>
          </div>
          ${boardCard()}
        </div>
        <div class="grid">
          ${mealCard(t)}
          ${shopCard()}
          ${diaryCard(t)}
        </div>
      </div>
      ${quickBar()}`;
  }

  // ── 개인 첫 화면: 내 오늘 할 일이 가장 크게 ──
  const SUGGEST = {
    kid: ['책 20쪽 읽기', '방 정리하기', '줄넘기 100개', '영어 단어 10개', '동생이랑 놀아주기', '일찍 자기'],
    parent: ['운동 30분', '가족이랑 산책', '책 20쪽', '물 2L 마시기', '감사 일기', '스트레칭'],
  };
  const ampm = t => { const [h, m] = t.split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${String(m).padStart(2, '0')}`; };
  function timePop(id, tv, who) {
    const [h, m] = tv ? tv.split(':').map(Number) : [null, null];
    const hb = (x) => `<button class="${x === h ? 'on' : ''}" data-tph="${x}" data-id="${id}" data-who="${who}">${x < 12 ? '오전' : '오후'}<b>${x % 12 || 12}</b></button>`;
    return `<div class="tpop">
      <div class="tp-l">몇 시?</div><div class="tp-h">${[5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23].map(hb).join('')}</div>
      <div class="tp-l">몇 분?</div><div class="tp-m">${[0, 10, 15, 20, 30, 40, 45, 50].map(x => `<button class="${x === m ? 'on' : ''}" data-tpm="${x}" data-id="${id}" data-who="${who}">${String(x).padStart(2, '0')}분</button>`).join('')}</div>
      <div class="tp-f"><button class="pskip" data-tpclear="${id}" data-who="${who}">시간 지우기</button><button class="btn small" data-tpdone="1">확인</button></div></div>`;
  }
  const planIsDone = (who, date) => { const p = S.get(`plan:${who}:${date}`); return !!p && p.final !== false; };
  const planOf = who => S.get(`plan:${who}:${today()}`) || { pick: [], times: {}, final: false };
  const savePlan = (who, p) => S.put(`plan:${who}:${today()}`, { ...p, at: Date.now() }, ui.me);
  function planCard(who, date) {
    const plan = S.get(`plan:${who}:${date}`);
    const nm = esc(M[who].name), kid = M[who].role === 'kid';
    if (plan && plan.final !== false) {
      const l = todosFor(who, date);
      return `<div class="plan done"><span>🎯</span><div><b>오늘 계획 완료!</b> ${l.filter(x => x.done).length}/${l.length}개 했어요
        <div class="tiny">시간 순서대로 아래에 정리했어요</div></div>
        <button class="back-plan" data-act="replan" data-who="${who}">← 계획 고치기</button></div>`;
    }
    const pick = plan?.pick || [], times = plan?.times || {};
    // 오른쪽(폰은 아래): 매일 할 일 (반복되는 할 일)
    const routines = [];
    for (const [k, t] of S.list('todo:')) if (t.who === who && t.repeat && t.repeat !== 'none' && !isFixed(t) && termOk(t, date) && date >= t.date && !(t.until && date > t.until)) routines.push({ id: k.slice(5), t });
    const dow = parse(date).getDay(), weekend = dow === 0 || dow === 6;
    // 오늘 해당하는 묶음이 위로
    routines.sort((a, b) => (a.t.order ?? a.t.created ?? 0) - (b.t.order ?? b.t.created ?? 0)); // 평일 → 주말 순서
    let lg = null;
    const left = routines.map(x => { const on = pick.includes(x.id);
      const g = x.t.group || REP[x.t.repeat] || ''; const head = g !== lg ? `<div class="tgroup">${esc(g)}${occurs(x.t, date) ? ' <span class="tag green">오늘</span>' : ''}</div>` : ''; lg = g;
      return `${head}<button class="rrow ${on ? 'on' : ''}" data-pickr="${x.id}" data-who="${who}"><span class="ttl">${esc(x.t.text)}${x.t.note ? `<small>${esc(x.t.note)}</small>` : ''}</span><span class="rgo">${on ? '✓ 넣었어요' : '＋ 넣기'}</span></button>`; }).join('');
    // 왼쪽(폰은 위): 오늘의 할 일 (고른 것 + 직접 넣은 것)
    const right = todosFor(who, date).filter(x => plan || x.done || !x.t.repeat || x.t.repeat === 'none' || isFixed(x.t));
    right.sort((a, b) => ((times[a.id] ?? a.t.time) || '99:99').localeCompare((times[b.id] ?? b.t.time) || '99:99'));
    const rrows = right.map(x => { const tv = times[x.id] ?? x.t.time ?? '';
      return `<div class="prow ${x.done ? 'done' : ''}" data-pid="${x.id}">
        <button class="chk" data-toggle="${x.id}" data-date="${x.date}" data-who="${who}" aria-label="다 했어요">${x.done ? CHECK : ''}</button>
        <span class="ptxt">${esc(x.t.text)}${x.t.note ? `<small>${esc(x.t.note)}</small>` : ''}</span>
        <button class="ptime ${tv ? 'set' : ''}" data-pickt="${x.id}" data-who="${who}">${tv ? '⏰ ' + ampm(tv) : '＋ 시간'}</button>
        ${isFixed(x.t) ? '<span class="pfix" title="생활습관은 늘 들어가요">📌</span>' : `<button class="pout" data-unpick="${x.id}" data-who="${who}" aria-label="빼기">✕</button>`}
        ${ui.tpick === x.id ? timePop(x.id, tv, who) : ''}</div>`; }).join('');
    const sug = SUGGEST[kid ? 'kid' : 'parent'].filter(x => !right.some(m => m.t.text === x));
    return `<div class="plan">
      <div class="plan-h"><span class="plan-ico">🎯</span><div><b>${nm}${kid ? '아' : '님'}, 오늘 할 일을 골라 계획을 세워 볼까요?</b> <span class="tiny"><span class="hint-w">오른쪽 매일 할 일에서 골라 넣기</span><span class="hint-n">아래 매일 할 일에서 골라 넣기</span> · 다 세우면 <b style="color:var(--green-d)">+${XP.plan} XP</b></span></div></div>
      <div class="plan2">
        <div class="pcol today">
          <div class="pcol-h"><b>⭐ 오늘의 할 일</b><span class="tiny">${right.length}개</span></div>
          ${rrows || '<div class="empty"><span class="hint-w">오른쪽에서 골라 넣어 보세요 👉</span><span class="hint-n">아래 매일 할 일에서 골라 넣어 보세요 👇</span></div>'}
          <div class="inline-add"><input type="text" id="planIn" placeholder="더 하고 싶은 일 적기" maxlength="40" enterkeyhint="done"><button class="btn small" data-act="addPlan" data-who="${who}">＋</button></div>
          <div class="quick">${sug.slice(0, 3).map(x => `<button class="pill" data-plansug="${esc(x)}" data-who="${who}">＋ ${esc(x)}</button>`).join('')}</div>
          <button class="btn block" data-act="planDone" data-who="${who}" ${right.length ? '' : 'disabled'}>✓ 이렇게 할게요</button>
        </div>
        <div class="pcol">
          <div class="pcol-h"><b>📋 매일 할 일</b>${routines.length ? (() => { const tIds = routines.filter(x => occurs(x.t, today())).map(x => x.id); const allIn = tIds.length && tIds.every(id => pick.includes(id)); return `<button class="linkish" data-pickall="${who}">${allIn ? '다 빼기' : '오늘 것 다 넣기'}</button>`; })() : ''}</div>
          ${left || '<div class="empty">매일 할 일이 없어요.<br>＋ 할 일 추가에서 반복으로 넣어 두세요</div>'}
          <button class="add-btn" data-addtodo="${who}">＋ 매일 할 일 추가</button>
        </div>
      </div>
    </div>`;
  }

  function famProgressCard() {
    const t = today();
    return `<div class="card"><h2>👨‍👩‍👧‍👦 가족 할 일 현황</h2>
      ${MEMBERS.filter(m => m.id !== ui.viewer).map(m => { const l = todosFor(m.id, t); const dn = l.filter(x => x.done).length; const s = stats(m.id);
        return `<button class="fp c-${m.id}" data-pick-me="${m.id}">${av(m.id)}<div class="fp-b"><div class="fp-t"><b>${esc(m.name)}</b><span class="tiny">${l.length ? `${dn}/${l.length}` : '아직 없음'} · 🔥${s.streak}</span></div><div class="bar"><i style="width:${l.length ? dn / l.length * 100 : 0}%"></i></div></div></button>`; }).join('')}
      <button class="add-btn" data-pick-me="all">가족 모두 크게 보기</button>
    </div>`;
  }

  // 방학 때 하루 순서표: 고른 날의 일정을 위에서 아래로, 지금·다음을 크게
  const myEvs = (who, date) => eventsOn(date).filter(e => !e.who?.length || e.who.includes(who));
  const extraEvs = (who, date, list) => myEvs(who, date).filter(e => e.time && !list.some(b => b.start === e.time && e.title.includes((b.place || '').split(' ')[0])));
  const ampm12 = t => `${t < '12:00' ? '오전' : '오후'} ${h12(t)}`;
  function dayPlan(who, date) {
    if (!inVac(who, date)) return '';
    const list = schedFor(who, date).slice().sort((a, b) => a.start.localeCompare(b.start));
    const isToday = date === today(), now = new Date(), n = now.getHours() * 60 + now.getMinutes();
    const dow = parse(date).getDay();
    const off = schedAll().filter(x => x.vac && x.who === who && !x.dates && x.dow?.includes(dow) && x.off?.includes(date));
    const items = [...list.map(x => ({ t: x.start, b: x })), ...off.map(x => ({ t: x.start, b: x, off: true })), ...extraEvs(who, date, list).map(x => ({ t: x.time, ev: x }))].sort((a, b) => a.t.localeCompare(b.t));
    const next = isToday ? items.find(x => !x.off && mins(x.t) > n) : null;
    const rows = items.map(x => {
      const { b, ev } = x, s = mins(x.t), e = ev || b.noEnd ? s + 60 : mins(b.end);
      const st = x.off ? 'off' : !isToday ? '' : n >= s && n < e ? 'now' : n >= e ? 'past' : x === next ? 'next' : '';
      const tag = { now: '지금', next: '다음', past: '✓', off: '쉬어요' }[st];
      const name = ev ? `📌 ${ev.title}` : b.place || kindOf(b).label;
      return `<button class="dp-row ${st}" style="--kc:${ev ? '#e8590c' : bColor(b)}" ${ev ? `data-editev="${ev.id}"` : `data-editsched="${b.id}"`}><span class="dp-t">${ampm12(x.t)}<small>${ev ? '약속' : b.noEnd ? '시작' : `~ ${h12(b.end)}`}</small></span><b>${esc(name)}</b>${tag ? `<em>${tag}</em>` : ''}</button>`;
    }).join('');
    const notes = myEvs(who, date).filter(e => !e.time).map(e => `<div class="dp-note">📌 ${esc(e.title)}${e.note ? `<small>${esc(e.note)}</small>` : ''}</div>`).join('');
    const d = parse(date);
    return `<div class="dayplan"><h3>🕘 ${isToday ? '오늘의 하루' : `${fmtMD(date)}(${DOW[d.getDay()]})의 하루`}</h3>
      ${notes}${rows || '<div class="empty">정해진 수업이 없는 날이에요 🛝</div>'}</div>`;
  }
  // 순서표 아래: 다음 날을 작게 미리 보기 (누르면 그날로)
  function nextDay(who, date) {
    const d = addDays(date, 1);
    if (!inVac(who, d)) return '';
    const list = schedFor(who, d);
    const items = [...list.map(b => [b.start, b.place || kindOf(b).label]), ...extraEvs(who, d, list).map(e => [e.time, `📌 ${e.title}`])].sort((a, b) => a[0].localeCompare(b[0]));
    return `<button class="nextday" data-tdset="${d}"><b>👀 ${d === addDays(today(), 1) ? '내일' : fmtMD(d)} (${DOW[parse(d).getDay()]}) 미리 보기</b>${items.map(([t, n]) => `<span><i>${ampm12(t)}</i>${esc(n)}</span>`).join('') || '<span>수업이 없어요 🛝</span>'}</button>`;
  }
  function viewMyHome() {
    const who = ui.viewer, t = today();
    const td = ui.todoDate || t;
    const s = stats(who);
    const pet = S.get(`pet:${who}`);
    const [line, sub] = myCoach(who);
    const banner = S.status === 'local' ? `<div class="banner">📱 <div>지금은 <b>이 기기에만</b> 저장돼요. 가족과 함께 쓰려면 ⚙️ 설정에서 연결해 주세요.</div></div>` : '';
    const evs = eventsOn(t).filter(e => !e.who?.length || e.who.includes(who) || e.who.length === MEMBERS.length);
    const dp = dayPlan(who, td); // 방학이면 왼쪽 하루 순서표, 오른쪽 할 일
    return `<div class="grid my ${dp ? 'vac' : ''}">
      <div class="card my-main c-${who}">
        <div class="my-bar">
        <h2 class="my-h">${av(who)} ${esc(M[who].name)}의 ${td === t ? '오늘' : fmtMD(td)} 할 일</h2>
        <div class="daystrip">${[-3, -2, -1, 0, 1, 2, 3].map(i => { const d = addDays(td, i); const dd = parse(d);
          return `<button class="${d === td ? 'sel' : ''} ${d === t ? 'tod' : ''}" data-tdset="${d}">${d === t ? '오늘, ' : `<small>${'일월화수목금토'[dd.getDay()]}</small>`}${dd.getDate()}${d === t ? '일' : ''}</button>`; }).join('')}</div>
        </div>
        ${dp ? `<div class="vac-split"><div class="vac-left">${dp}${nextDay(who, td)}</div><div class="vac-right">` : ''}
        ${booksOf(who).length ? `<div class="mymode"><button class="${ui.myMode !== 'study' ? 'on' : ''}" data-mymode="todo">✅ 할 일</button><button class="${ui.myMode === 'study' ? 'on' : ''}" data-mymode="study">📚 공부</button></div>` : ''}
        ${ui.myMode === 'study' && booksOf(who).length ? bookCard(who) : `${td === t ? planCard(who, t) : ''}
        ${td !== t || planIsDone(who, t) ? todoBlock(who, td, true) : ''}`}
        ${dp ? '</div></div>' : ''}
      </div>
      <div class="grid side">
        ${questPath(who)}
        ${trackCard()}
        ${famProgressCard()}
        <div class="card">
          <h2>${I('cal')} 오늘 일정 <button class="more" data-tab="cal">달력 →</button></h2>
          ${evs.length ? evs.map(e => evRow(e)).join('') : '<div class="empty">오늘은 일정이 없어요</div>'}
          <button class="add-btn" data-addev="${t}">＋ 일정 추가</button>
        </div>
        ${mealCard(t)}
        ${boardCard()}
        ${diaryCard(t)}
        ${shopCard()}
        ${banner}
      </div>
    </div>`;
  }
  function myCoach(who) {
    const t = today(); const l = todosFor(who, t); const left = l.filter(x => !x.done).length; const s = stats(who); const nm = M[who].name;
    if (!planIsDone(who, t)) { const h = nowMin() / 60; const hi = h < 11 ? '좋은 아침' : h < 17 ? '안녕' : '좋은 저녁';
      return [`오늘 할 일을 보고 계획부터 세워 볼까요?`, '하고 싶은 일 1~3개를 정하면 하루가 훨씬 쉬워져요']; }
    if (l.length && !left) return ['오늘 할 일 모두 끝! 정말 멋져요 🎉', `🔥 ${s.streak}일 연속 기록 중`];
    if (left) return [`할 일 ${left}개 남았어요. 하나씩 해 봐요!`, s.today >= s.goal ? '오늘 목표 XP는 벌써 달성!' : `목표까지 ${s.goal - s.today} XP`];
    return ['오늘도 화이팅!', '책을 읽으면 독서 친구가 자라요'];
  }

  // ── 달력 (일정 | 이번 주 식단) ──
  function viewCalPage() {
    return `<div class="seg" style="margin-bottom:12px;max-width:420px">
      <button class="${ui.calMode !== 'menu' ? 'on' : ''}" data-calmode="ev">📅 일정</button>
      <button class="${ui.calMode === 'sched' ? 'on' : ''}" data-calmode="sched">🏃 주간 시간표</button>
      <button class="${ui.calMode === 'menu' ? 'on' : ''}" data-calmode="menu">🍚 이번 주 식단</button>
    </div>${ui.calMode === 'menu' ? viewMenu() : ui.calMode === 'sched' ? viewSched() : viewCal()}`;
  }

  // 방학 기본 시간표: 시간대 × 요일. 긴 수업은 아래 칸까지 이어서 보여 줘요
  const BANDS = [[9, 10, '오전 9~10시'], [10, 12, '오전 10~12시'], [12, 15, '오후 12~3시'], [15, 16, '오후 3~4시'], [16, 17, '오후 4~5시'], [17, 18, '오후 5~6시'], [18, 19, '오후 6~7시'], [19, 20, '오후 7~8시'], [20, 21, '오후 8~9시'], [21, 24, '오후 9~10시']];
  const h12 = t => { const [h, m] = t.split(':').map(Number); return `${(h + 11) % 12 + 1}:${String(m).padStart(2, '0')}`; };
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  // 이 수업이 매주 있는 요일: 요일 지정이 있으면 그대로, 날짜만 있으면 3번 넘게 나오는 요일
  const baseDows = b => b.dates ? [0, 1, 2, 3, 4, 5, 6].filter(w => b.dates.filter(d => parse(d).getDay() === w).length >= 3) : b.dow || [];
  function vacTable(days) {
    const v = S.get('cfg:vacation');
    if (!v || !inVac(v.who, days[3])) return ''; // 방학 전 날짜가 대부분인 주에는 안 보여요
    const vb = schedAll().filter(b => b.vac && b.who === v.who).sort((a, b) => a.start.localeCompare(b.start));
    if (!vb.length) return '';
    const wd = [1, 2, 3, 4, 5, 6, 0];
    const cell = (w, [from, to]) => vb.filter(b => baseDows(b).includes(w)).map(b => {
      const s = mins(b.start), e = b.noEnd ? s : mins(b.end), starts = s >= from * 60 && s < to * 60 || from === 9 && s < 540;
      if (!starts && !(s < from * 60 && e - from * 60 >= 30)) return '';
      const last = !starts && e <= to * 60;
      const text = starts ? `<b>${esc(b.place || kindOf(b).label)}</b><small>${b.noEnd ? `${h12(b.start)} 시작` : `${h12(b.start)}~${h12(b.end)}`}</small>` : `<b>${last ? `~${h12(b.end)}` : esc(b.place || kindOf(b).label)}</b>`;
      return `<button class="vcell ${starts ? '' : 'cont'}" style="--kc:${bColor(b)}" data-editsched="${b.id}">${text}</button>`;
    }).join('');
    // 이번에 보는 주가 기본 시간표와 다른 점
    const diff = days.filter(d => inVac(v.who, d)).map(d => {
      const w = parse(d).getDay(), base = vb.filter(b => baseDows(b).includes(w)), now = schedFor(v.who, d).filter(b => b.vac);
      if (v.off?.includes(d)) return [d, ['쉬는 날']];
      const nm = b => b.place || kindOf(b).label;
      return [d, [...base.filter(b => !now.some(x => x.id === b.id)).map(b => `${nm(b)} 없음`), ...now.filter(b => !base.some(x => x.id === b.id)).map(b => `➕ ${h12(b.start)} ${nm(b)}`), ...extraEvs(v.who, d, now).map(e => `📌 ${h12(e.time)} ${e.title}`)]];
    }).filter(x => x[1].length);
    return `<div class="card vac-card"><h2>🎒 ${esc(M[v.who].name)} ${+v.from.slice(5, 7)}~${+v.to.slice(5, 7)}월 기본 시간표</h2>
      ${diff.length ? `<div class="vac-diff"><b>📌 ${fmtMD(days[0])}~${fmtMD(days[6])}은 여기가 달라요</b>${diff.map(([d, l]) => `<div><span>${DOW[parse(d).getDay()]} ${fmtMD(d)}</span>${l.map(esc).join(' · ')}</div>`).join('')}</div>` : ''}
      <div class="vac-scroll"><table class="vac-table"><thead><tr><th>시간</th>${wd.map(w => `<th>${DOW[w]}</th>`).join('')}</tr></thead>
      <tbody>${BANDS.map(band => `<tr><th>${band[2]}</th>${wd.map(w => `<td>${cell(w, band)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    </div>`;
  }
  function viewSched() {
    const f = ui.schedWho || 'all';
    const vac = S.get('cfg:vacation');
    // 방학이 주 후반에 시작한 첫 주에는 다음 주(온전한 방학 주)부터 보여 줘요
    let base = mondayOf(today());
    if (vac && inVac(vac.who, today()) && addDays(base, 3) < vac.from) base = addDays(base, 7);
    const mon = addDays(base, (ui.schedWeek || 0) * 7);
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(mon, i));
    const all = schedAll().filter(b => f === 'all' || b.who === f);
    return `${vac && (f === 'all' || f === vac.who) ? vacTable(days) : ''}<div class="card">
      <h2>🏃 주간 시간표 <span class="tiny" style="font-weight:600">학교·학원·출퇴근처럼 매주 되풀이되는 일정</span></h2>
      <div class="datebar"><button class="nav sm" data-schedweek="-1">‹</button><b>${fmtMD(days[0])} ~ ${fmtMD(days[6])}</b><button class="nav sm" data-schedweek="1">›</button>${ui.schedWeek ? '<button class="pill" data-schedweek="0">처음으로</button>' : ''}</div>
      <div class="pills" style="margin-bottom:12px"><button class="pill ${f === 'all' ? 'on' : ''}" data-schedwho="all">전체</button>
        ${MEMBERS.map(m => `<button class="pill ${f === m.id ? 'on' : ''}" data-schedwho="${m.id}">${m.emoji} ${esc(m.name)}</button>`).join('')}</div>
      <div class="week-grid">${days.map(d => {
        const dw = parse(d).getDay();
        const l = all.filter(b => onDate(b, d)).sort((a, b) => a.start.localeCompare(b.start) || a.who.localeCompare(b.who));
        return `<div class="wcol ${d === today() ? 'today' : ''}"><div class="wh ${dw === 0 ? 'sun' : dw === 6 ? 'sat' : ''}">${DOW[dw]} <small>${fmtMD(d)}</small></div>
          ${l.map(b => `<button class="sblock" style="--kc:${bColor(b)}" data-editsched="${b.id}">
            <span class="st">${esc(span(b))}</span><span class="sp">${f === 'all' ? M[b.who]?.emoji + ' ' : ''}${kindOf(b).emoji} ${esc(b.place || kindOf(b).label)}</span></button>`).join('')}
          <button class="sadd" data-addsched="${dw}">＋</button></div>`;
      }).join('')}</div>
      <div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px">${MEMBERS.filter(m => m.id === 'dad' || m.id === 'mom').map(m => `<button class="btn small" data-commute="${m.id}">🚗 ${esc(m.name)} 출퇴근 넣기</button>`).join('')}</div>
      <p class="tiny">요일마다 시간이 다르면 요일별로 따로 넣고, 같으면 요일을 여러 개 골라 한 번에 넣으세요.</p>
    </div>`;
  }
  function viewCal() {
    const [y, m] = ui.calMonth.split('-').map(Number);
    const sel = eventsOn(ui.calSel);
    const monthEvs = S.list('ev:').map(([k, v]) => ({ id: k.slice(3), ...v })).filter(e => e.date.slice(0, 7) === ui.calMonth || (e.end || e.date).slice(0, 7) === ui.calMonth).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    const selLunch = lunch(ui.calSel);
    return `<div class="grid two">
      <div class="card">
        <div class="cal-head">
          <h2>${I('cal')} ${y}년 ${m}월</h2>
          <button class="nav" data-calnav="-1">‹</button>
          <button class="nav" data-calnav="1">›</button>
        </div>
        ${calGrid(ui.calMonth, true)}
        <div class="legend">${MEMBERS.map(m => `<span class="c-${m.id}"><i></i>${m.name}</span>`).join('')}<span style="--mc:var(--green)"><i></i>가족 함께</span></div>
      </div>
      <div class="grid">
        <div class="card" id="daySel">
          <h2>${fmtLong(ui.calSel)}</h2>
          ${sel.length ? sel.map(e => evRow(e)).join('') : '<div class="empty">일정이 없어요</div>'}
          ${selLunch ? `<div class="meal-row"><span class="mi l">${I('school', 'currentColor')}</span><div class="mb"><b>학교 점심</b><div>${selLunch.map(esc).join(', ')}</div></div></div>` : ''}
          <button class="btn block" data-addev="${ui.calSel}" style="margin-top:12px">＋ 이 날 일정 추가</button>
        </div>
        <div class="card">
          <h2>${I('list')} ${m}월 일정 모아보기 <span class="tag blue">${monthEvs.length}개</span></h2>
          ${monthEvs.length ? monthEvs.map(e => evRow(e, true)).join('') : '<div class="empty">이번 달 일정이 아직 없어요</div>'}
        </div>
      </div>
    </div>`;
  }

  // ── 식단 ──
  function viewMenu() {
    const days = [...Array(7)].map((_, i) => addDays(ui.week, i));
    const t = today();
    const weekHits = days.reduce((a, d) => a + hitsFor(d).length, 0);
    for (const d of days) if (d.slice(0, 7) !== ui.week.slice(0, 7)) { loadWeekMeals(ui.week); break; }
    return `<div class="card">
      <div class="cal-head">
        <h2>${I('meal')} ${fmtMD(days[0])} ~ ${fmtMD(days[6])}</h2>
        <button class="nav" data-weeknav="-7">‹</button>
        <button class="nav" data-weeknav="7">›</button>
      </div>
      <div class="banner" style="background:${weekHits ? '#fff0f0' : '#effaf1'};border-color:${weekHits ? '#ffc9c9' : '#bfe8c9'}">
        ${weekHits ? `⚠️ <div>이번 주 집 메뉴 중 <b>${weekHits}개</b>가 학교 점심과 겹쳐요. 빨간색을 확인해 보세요.</div>` : `✅ <div>학교 점심과 겹치는 집 메뉴가 없어요. 칸을 눌러 메뉴를 적어 보세요.</div>`}
      </div>
      ${days.map(d => {
        const l = lunch(d); const m = S.get(`menu:${d}`) || {};
        const hits = hitsFor(d); const hs = new Set(hits.map(h => h[1])); const hh = new Set(hits.map(h => h[0]));
        const dow = parse(d).getDay();
        const dish = (arr, set) => arr.map(x => `<span class="dish ${set.has(x) ? 'hit' : ''}">${esc(x)}</span>`).join('');
        return `<div class="day-row ${d === t ? 'today' : ''}">
          <div class="dlabel"><b>${parse(d).getDate()}</b><span style="${dow === 0 ? 'color:#e5484d' : dow === 6 ? 'color:#3b82f6' : ''}">${DOW[dow]}</span></div>
          <div class="meals">
            <button class="meal home ${m.b ? '' : 'emptym'}" data-editmenu="${d}"><div class="mt">${I('sun')} 아침</div>${m.b ? dish(splitDishes(m.b), hh) : '＋'}</button>
            <div class="meal school"><div class="mt">${I('school')} 학교 점심</div>${l ? dish(l, hs) : `<span class="muted">${dow === 0 || dow === 6 ? '주말' : '정보 없음'}</span>`}</div>
            <button class="meal home ${m.d ? '' : 'emptym'}" data-editmenu="${d}"><div class="mt">${I('moon')} 저녁</div>${m.d ? dish(splitDishes(m.d), hh) : '＋'}</button>
            ${hits.length ? `<div class="overlap-note">⚠️ ${hits.map(h => `${esc(h[0])} ↔ 급식 ${esc(h[1])}`).join(', ')}</div>` : ''}
          </div>
        </div>`;
      }).join('')}
      <p class="tiny" style="margin-top:10px">급식: 교육청 나이스 · ${SCHOOL ? esc(SCHOOL.name) : '학교 미설정'}. 김치·밥·우유처럼 매일 나오는 건 겹침에서 빼고 봐요.</p>
    </div>`;
  }

  // ── 독서 ──
  function viewRead() {
    const who = ui.readWho || (ui.viewer && ui.viewer !== 'all' ? ui.viewer : 'kid1');
    const pet = S.get(`pet:${who}`);
    const isMine = true;
    const pts = readPoints(who);
    const st = PETS.stageOf(pts);
    const k = pet ? PETS.KINDS[pet.kind] : null;
    const next = PETS.STAGES[st + 1];
    const logs = S.list('read:').map(([key, v]) => ({ id: key.slice(5), ...v })).filter(v => v.who === who).sort((a, b) => (b.at || 0) - (a.at || 0));
    const finished = logs.filter(l => l.finished).length;
    const unit = M[who].readUnit || '쪽';
    const picker = `<div class="pills" style="margin-bottom:12px">${MEMBERS.map(m => `<button class="pill ${who === m.id ? 'on' : ''}" data-readwho="${m.id}">${m.emoji} ${m.name}</button>`).join('')}</div>`;

    if (!pet) {
      return `${picker}<div class="card">
        <h2>🥚 ${M[who].name}의 독서 친구 고르기</h2>
        <p class="muted" style="margin-top:0">책을 읽고 기록할수록 알이 깨어나고, 7단계까지 자라요!</p>
        ${isMine ? `<div class="kinds">${Object.entries(PETS.KINDS).map(([id, kk]) => `<button class="kind" data-pickpet="${id}" data-who="${who}">${PETS.svg(id, 3, { anim: false })}<div>${kk.name}</div><div class="tiny">${kk.desc}</div></button>`).join('')}</div>`
          : '<div class="empty">아직 친구를 고르지 않았어요</div>'}
      </div>`;
    }

    const prog = next ? (pts - PETS.STAGES[st].min) / (next.min - PETS.STAGES[st].min) * 100 : 100;
    return `${picker}<div class="grid two">
      <div class="card" style="--pc:${k.color}">
        <div class="pet-stage"><div class="glow"></div>${PETS.svg(pet.kind, st)}</div>
        <div style="text-align:center">
          <div class="pet-name">${PETS.STAGES[st].name} ${esc(pet.name || k.name)}</div>
          <div class="pet-sub">${M[who].name}의 독서 친구 · 쌓인 점수 ${pts}점 · 다 읽은 책 ${finished}권</div>
        </div>
        <div style="margin:14px 0 4px" class="c-${who}"><div class="bar" style="height:14px"><i style="width:${prog}%;background:${k.color}"></i></div></div>
        <div class="tiny" style="text-align:center">${next ? `다음 진화(${next.name})까지 <b>${next.min - pts}점</b> ${unit === '권' ? `(책 ${Math.ceil((next.min - pts) / XP.perBook)}권)` : `(${next.min - pts}쪽)`}` : '최고 단계! 전설이 되었어요 👑'}</div>
        <div class="evo-track">${PETS.STAGES.map((s, i) => `<div class="st ${i <= st ? 'got' : ''} ${i === st ? 'cur' : ''}">${PETS.svg(pet.kind, i, { anim: false })}${s.name}</div>`).join('')}</div>
        ${isMine ? `<button class="btn block" data-addread="${who}" style="margin-top:10px">📖 읽은 만큼 기록하기</button>` : ''}
      </div>
      <div class="grid">
        <div class="card">
          <h2>👨‍👩‍👧‍👦 가족 독서 친구들</h2>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">
            ${MEMBERS.map(m => { const p = S.get(`pet:${m.id}`); const pp = readPoints(m.id); return `<button class="pet-mini" data-readwho="${m.id}">${p ? PETS.svg(p.kind, PETS.stageOf(pp), { anim: false }) : PETS.svg('star', 0, { anim: false })}${m.name}<span class="tiny">${pp}점</span></button>`; }).join('')}
          </div>
        </div>
        <div class="card">
          <h2>📒 읽은 기록</h2>
          ${logs.length ? logs.slice(0, 30).map(l => `<div class="log-row"><span class="tiny" style="width:38px">${fmtMD(l.date)}</span><div>${esc(l.book || '책')} ${l.finished ? '<span class="tag warn">완독!</span>' : ''}<div class="tiny">${l.amount}${l.unit}</div></div><span class="pts">+${l.points}</span>${isMine ? `<button class="del" data-delread="${l.id}" style="opacity:.35">✕</button>` : ''}</div>`).join('') : '<div class="empty">첫 기록을 남겨 보세요!</div>'}
        </div>
        ${isMine ? `<button class="add-btn" data-pickpet-reset="${who}">🔄 친구 이름 바꾸기</button>` : ''}
      </div>
    </div>`;
  }

  // ── 우체통·리그·보상 ──
  function viewUs() {
    const seg = `<div class="seg" style="margin-bottom:14px">
      ${[['mail', '💌 마음 편지'], ['league', '🏆 가족 리그'], ['shop', '🎁 보상']].map(([id, nm]) => `<button class="${ui.usTab === id ? 'on' : ''}" data-ustab="${id}">${nm}</button>`).join('')}
    </div>`;
    return seg + ({ mail: viewMail, league: viewLeague, shop: viewShop }[ui.usTab])();
  }

  const TYPES = { wish: '🙏 바라는 점', thanks: '💛 고마운 점', sorry: '🥺 미안한 점', cheer: '📣 응원해요' };
  function noteHTML(w, full) {
    const inb = true;
    const unread = isNew(w);
    return `<div class="note ${unread ? 'unread' : ''}" ${unread ? `data-readwish="${w.id}"` : ''}>
      <div class="nh">${M[w.from] ? av(w.from, 's') : '💌'} ${M[w.from]?.name || '가족'} → ${w.to === 'all' ? '가족 모두' : (M[w.to]?.name || '가족')} · ${TYPES[w.type] || ''}<span style="margin-left:auto">${fmtMD(ymd(new Date(w.at)))}</span></div>
      <div class="nb">${esc(w.text)}</div>
      ${(w.replies || []).map(r => `<div class="reply">↳ <b>${M[r.by]?.name}</b> ${esc(r.text)}</div>`).join('')}
      ${full && inb ? `<div class="acts"><button class="btn small ghost" data-replywish="${w.id}">💬 답장</button><button class="btn small ghost" data-heartwish="${w.id}">${(w.hearts || []).length ? '💖' : '🤍'} 마음 받았어요</button></div>` : (w.hearts?.length ? `<div class="tiny" style="margin-top:6px">💖 마음을 받았어요</div>` : '')}
    </div>`;
  }

  function viewMail() {
    const all = S.list('wish:').map(([k, v]) => ({ id: k.slice(5), ...v })).sort((a, b) => b.at - a.at);
    const f = ui.mailTo || 'all';
    const list = f === 'all' ? all : all.filter(w => w.to === f || w.to === 'all');
    return `<div class="card">
        <h2>${I('chat')} 가족 편지함 ${all.filter(isNew).length ? `<span class="tag">새 편지 ${all.filter(isNew).length}</span>` : ''}</h2>
        <div class="pills" style="margin-bottom:12px"><button class="pill ${f === 'all' ? 'on' : ''}" data-mailto="all">전체</button>
          ${MEMBERS.map(m => `<button class="pill ${f === m.id ? 'on' : ''}" data-mailto="${m.id}">${m.emoji} ${esc(m.name)}에게</button>`).join('')}</div>
        <button class="btn block blue" data-act="writewish" style="margin-bottom:12px">✉️ 마음 편지 쓰기</button>
        <div class="notes-grid">${list.length ? list.map(w => noteHTML(w, true)).join('') : '<div class="empty">아직 편지가 없어요. 엄마·아빠에게 바라는 점을 보내 보세요!</div>'}</div>
      </div>`;
  }

  function viewLeague() {
    const rows = MEMBERS.map(m => ({ m, s: stats(m.id) })).sort((a, b) => b.s.week - a.s.week);
    const medals = ['🥇', '🥈', '🥉', '4'];
    const mon = mondayOf(today());
    return `<div class="grid two">
      <div class="card">
        <h2>${I('trophy')} 이번 주 가족 리그 <span class="tag">${fmtMD(mon)}~${fmtMD(addDays(mon, 6))}</span></h2>
        ${rows.map((r, i) => `<div class="rank c-${r.m.id}"><span class="no">${medals[i]}</span>${av(r.m.id)}<span class="nm">${r.m.name}<div class="tiny">🔥 ${r.s.streak}일 연속</div></span><span class="xp">${r.s.week} XP</span></div>`).join('')}
        <p class="tiny">월요일마다 새로 시작해요.</p>
      </div>
      <div class="card">
        <h2>⚡ XP 얻는 법</h2>
        <div class="log-row">✅ 할 일 하나 완료 <span class="pts">+${XP.todo}</span></div>
        <div class="log-row">✏️ 오늘의 한 줄 쓰기 <span class="pts">+${XP.diary}</span></div>
        <div class="log-row">🎯 오늘 계획 세우기 <span class="pts">+${XP.plan}</span></div>
        <div class="log-row">📖 독서 기록 (하루 한 번) <span class="pts">+${XP.read}</span></div>
        <p class="tiny">하루 목표 XP를 채우면 링이 꽉 차요. 매일 조금씩 하면 🔥 연속 기록이 늘어나요. </p>
        <h2 style="margin-top:14px">💎 보석 받는 법</h2>
        <div class="log-row">⭐ 하루 목표 XP 채우기 <span class="pts">+${GEMS.goal}</span></div>
        <div class="log-row">🎉 오늘 할 일 모두 끝 <span class="pts">+${GEMS.allDone}</span></div>
        <div class="log-row">🔥 연속 기록 3일 · 7일 · 14일 <span class="pts">+3 · +5 · +10</span></div>
        <div class="log-row">🎁 보물길 상자 <span class="pts">+2~5</span></div>
        <p class="tiny">할 일 하나하나로는 보석이 생기지 않아요. 목표를 채운 날에만 하루 5~8개, 일주일이면 40개 안팎이 모여요. 모은 보석은 보상 가게에서 써요.</p>
        <div class="section-title" style="margin-top:6px">최근 7일</div>
        ${weekChart()}
      </div>
    </div>`;
  }
  function weekChart() {
    const days = [...Array(7)].map((_, i) => addDays(today(), i - 6));
    const all = MEMBERS.map(m => ({ m, map: stats(m.id).map }));
    const max = Math.max(10, ...days.map(d => Math.max(...all.map(a => a.map[d] || 0))));
    return `<div style="display:flex;gap:6px;align-items:flex-end;height:120px">${days.map(d => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;height:100%;justify-content:flex-end">
      <div style="display:flex;gap:1px;align-items:flex-end;height:100px">${all.map(a => `<i class="c-${a.m.id}" title="${a.m.name} ${a.map[d] || 0}" style="width:6px;border-radius:3px;background:var(--mc);height:${(a.map[d] || 0) / max * 100}%;min-height:2px;display:block"></i>`).join('')}</div>
      <span class="tiny">${DOW[parse(d).getDay()]}</span></div>`).join('')}</div>`;
  }

  function viewShop() {
    const rewards = S.list('reward:').map(([k, v]) => ({ id: k.slice(7), ...v })).sort((a, b) => a.cost - b.cost);
    const reqs = S.list('redeem:').map(([k, v]) => ({ id: k.slice(7), ...v })).sort((a, b) => b.at - a.at);
    return `<div class="grid two">
      <div class="card">
        <h2>🎁 보상 상점</h2>
        <div class="pills" style="margin-bottom:10px">${MEMBERS.map(m => `<span class="pill">${m.emoji} ${esc(m.name)} 💎 ${stats(m.id).gems}</span>`).join('')}</div>
        ${rewards.length ? rewards.map(r => `<div class="reward"><span class="re">${r.emoji || '🎁'}</span><div class="rt">${esc(r.title)}<small>💎 ${r.cost}</small></div>
          <button class="del" data-delreward="${r.id}" style="opacity:.4">✕</button>
          <button class="btn small" data-redeem="${r.id}">바꾸기</button></div>`).join('') : '<div class="empty">아이들이 좋아할 보상을 추가해 보세요</div>'}
        <button class="add-btn" data-act="addreward">＋ 보상 추가</button>
      </div>
      <div class="card">
        <h2>📮 교환 신청</h2>
        ${reqs.length ? reqs.map(r => `<div class="reward">${av(r.who)}<div class="rt">${esc(r.title)}<small>💎 ${r.cost} · ${fmtMD(ymd(new Date(r.at)))}</small></div>
          ${r.status === 'given' ? '<span class="tag">받았어요 ✓</span>' : `<button class="btn small blue" data-give="${r.id}">줬어요</button>`}</div>`).join('') : '<div class="empty">아직 신청이 없어요</div>'}
      </div>
    </div>`;
  }

  // ───────── 시트(입력창) ─────────
  function sheet(html, onMount) {
    closeSheet();
    const wrap = document.createElement('div');
    wrap.id = 'sheetWrap';
    wrap.innerHTML = `<div class="scrim" data-act="closeSheet"></div><div class="sheet"><div class="grab"></div>${html}</div>`;
    document.body.appendChild(wrap);
    onMount && onMount(wrap);
  }
  function closeSheet() { $('#sheetWrap')?.remove(); }
  const whoPick = (name, sel, multi) => `<div class="who-pick" data-whopick="${name}" data-multi="${multi ? 1 : 0}">${MEMBERS.map(m => `<button type="button" class="c-${m.id} ${sel.includes(m.id) ? 'on' : ''}" data-v="${m.id}">${av(m.id, 's')}${m.name}</button>`).join('')}</div>`;
  const picked = (root, name) => [...root.querySelectorAll(`[data-whopick="${name}"] button.on`)].map(b => b.dataset.v);

  function openAddTodo(who, id) {
    const t = id ? S.get(`todo:${id}`) : null;
    if (t) who = t.who;
    const groups = [...new Set(S.list('todo:').map(([, v]) => v.who === who && v.group).filter(Boolean))];
    const opt = (v, l) => `<option value="${v}" ${(t?.repeat || 'none') === v ? 'selected' : ''}>${l}</option>`;
    sheet(`<h3>✅ ${t ? '할 일 고치기' : '할 일 추가'}</h3>
      <div class="field"><label>누구 할 일?</label>${whoPick('who', [who], false)}</div>
      <div class="field"><label>할 일</label><input type="text" id="f_text" value="${esc(t?.text || '')}" placeholder="예) 수학 문제집 2쪽, 피아노 연습" maxlength="60"></div>
      <div class="field"><label>설명 (선택)</label><input type="text" id="f_note" value="${esc(t?.note || '')}" placeholder="예) 읽는 책 이름, 범위" maxlength="80"></div>
      <div class="field"><label>반복 · 시작일</label><div class="row">
        <select id="f_rep">${opt('none', '한 번만')}${opt('daily', '매일')}${opt('weekdays', '평일마다')}${opt('weekend', '주말마다')}${opt('weekly', '매주 같은 요일')}${opt('every2', '이틀마다')}</select>
        <input type="date" id="f_date" value="${t?.date || today()}"></div></div>
      <div class="field"><label>시간 · 묶음 (선택)</label><div class="row">
        <input type="time" id="f_time" value="${esc(t?.time || '')}">
        <input type="text" id="f_group" list="groupList" value="${esc(t?.group || '')}" placeholder="예) 모닝루틴" maxlength="16">
        <datalist id="groupList">${groups.map(g => `<option value="${esc(g)}">`).join('')}</datalist></div></div>
      <div class="row"><button class="btn block" data-act="saveTodo" data-id="${id || ''}">${t ? '고치기' : '추가하기'}</button>
      ${t ? `<button class="btn block red" data-deltodo="${id}">${t.repeat && t.repeat !== 'none' ? '그만하기' : '지우기'}</button>` : ''}</div>`, w => { if (!t) w.querySelector('#f_text').focus(); });
  }

  function openEvent(date, id) {
    const e = id ? S.get(`ev:${id}`) : null;
    sheet(`<h3>📅 ${e ? '일정 고치기' : '일정 추가'}</h3>
      <div class="field"><label>무슨 일정?</label><input type="text" id="f_title" value="${esc(e?.title || '')}" placeholder="예) 친구랑 도서관, 병원 가기" maxlength="40"></div>
      <div class="field"><label>누구 일정? (여러 명 고를 수 있어요)</label>${whoPick('who', e?.who || [], true)}</div>
      <div class="field"><label>날짜 · 시간</label><div class="row"><input type="date" id="f_date" value="${e?.date || date}"><input type="time" id="f_time" value="${e?.time || ''}"></div></div>
      <div class="field"><label>끝나는 날 (여러 날이면)</label><input type="date" id="f_end" value="${e?.end || ''}"></div>
      <div class="field"><label>메모</label><input type="text" id="f_note" value="${esc(e?.note || '')}" placeholder="장소, 준비물 등" maxlength="80"></div>
      <div class="row"><button class="btn block" data-act="saveEv" data-id="${id || ''}">${e ? '고치기' : '추가하기'}</button>
      ${e ? `<button class="btn block red" data-act="delEv" data-id="${id}">지우기</button>` : ''}</div>`);
  }

  function openMenu(date) {
    const m = S.get(`menu:${date}`) || {};
    const l = lunch(date) || [];
    sheet(`<h3>🍲 ${fmtLong(date)} 우리집 메뉴</h3>
      ${l.length ? `<div class="banner" style="background:#eef6ff;border-color:#cfe3fb">🏫 <div><b>이날 학교 점심</b><br>${l.map(esc).join(', ')}</div></div>` : ''}
      <div class="field"><label>🍳 아침 (쉼표나 줄바꿈으로 구분)</label><textarea id="f_b" placeholder="예) 토스트, 계란, 사과">${esc(m.b || '')}</textarea></div>
      <div class="field"><label>🍲 저녁</label><textarea id="f_d" placeholder="예) 카레라이스, 시금치무침">${esc(m.d || '')}</textarea></div>
      <div id="liveHit"></div>
      <button class="btn block" data-act="saveMenu" data-date="${date}">저장하기</button>`, w => {
      const check = () => {
        const home = [...splitDishes(w.querySelector('#f_b').value), ...splitDishes(w.querySelector('#f_d').value)];
        const hits = []; for (const h of home) for (const s of l) if (overlaps(h, s)) hits.push(`${h} ↔ ${s}`);
        w.querySelector('#liveHit').innerHTML = hits.length ? `<div class="overlap-note" style="margin-bottom:12px">⚠️ 점심이랑 겹쳐요: ${hits.map(esc).join(', ')}</div>` : '';
      };
      w.querySelectorAll('textarea').forEach(t => t.addEventListener('input', check)); check();
    });
  }

  function openRead(who) {
    const unit = M[who].readUnit || '쪽';
    const quick = unit === '권' ? [1, 2, 3] : [5, 10, 20, 30];
    const lastBook = S.list('read:').map(([, v]) => v).filter(v => v.who === who && !v.finished).sort((a, b) => b.at - a.at)[0]?.book || '';
    sheet(`<h3>📖 ${M[who].name} 독서 기록</h3>
      <div class="field"><label>책 제목</label><input type="text" id="f_book" value="${esc(lastBook)}" placeholder="어떤 책을 읽었나요?" maxlength="50"></div>
      <div class="field"><label>오늘 읽은 ${unit === '권' ? '책 수' : '쪽수'}</label>
        <div class="stepper"><button data-step="-1">−</button><input type="number" id="f_amt" value="${unit === '권' ? 1 : 10}" min="1" inputmode="numeric"><button data-step="1">＋</button><span style="flex:none;font-weight:800">${unit}</span></div>
        <div class="quick">${quick.map(q => `<button class="pill" data-quick="${q}">${q}${unit}</button>`).join('')}</div></div>
      <label style="display:flex;gap:8px;align-items:center;font-weight:700;margin-bottom:16px"><input type="checkbox" id="f_fin" style="width:22px;height:22px"> 이 책 다 읽었어요! 🎉</label>
      <button class="btn block" data-act="saveRead" data-who="${who}">기록하고 친구 키우기</button>`);
  }

  function openWish() {
    sheet(`<h3>✉️ 마음 편지</h3>
      <div class="field"><label>누가 쓰나요?</label>${whoPick('from', ui.viewer && ui.viewer !== 'all' ? [ui.viewer] : [], false)}</div>
      <div class="field"><label>누구에게?</label><div class="who-pick" data-whopick="to" data-multi="0">
        ${MEMBERS.map(m => `<button type="button" class="c-${m.id}" data-v="${m.id}">${av(m.id, 's')}${m.name}</button>`).join('')}
        <button type="button" data-v="all" style="--mc:var(--green)">👨‍👩‍👧‍👦 가족 모두</button></div></div>
      <div class="field"><label>어떤 마음?</label><select id="f_type"><option value="wish">🙏 바라는 점</option><option value="thanks">💛 고마운 점</option><option value="sorry">🥺 미안한 점</option><option value="cheer">📣 응원해요</option></select></div>
      <div class="field"><label>내용</label><textarea id="f_text" maxlength="300" placeholder="예) 엄마, 주말에 같이 자전거 타고 싶어요!"></textarea></div>
      <button class="btn block blue" data-act="sendWish">보내기 💌</button>`);
  }

  function openSched(dow, id) {
    const b = id ? S.get(`sched:${id}`) : null;
    const who = b?.who || (ui.schedWho && ui.schedWho !== 'all' ? ui.schedWho : null);
    const days = b?.dow || (dow !== undefined && dow !== null ? [Number(dow)] : []);
    const kind = b?.kind || 'school';
    sheet(`<h3>🏃 ${b ? '시간표 고치기' : '시간표 추가'}</h3>
      <div class="field"><label>누구?</label>${whoPick('who', who ? [who] : [], false)}</div>
      <div class="field"><label>어떤 일정?</label><div class="who-pick" data-whopick="kind" data-multi="0">
        ${Object.entries(TRACK.KINDS).map(([k, v]) => `<button type="button" class="${k === kind ? 'on' : ''}" data-v="${k}" style="--mc:${v.color};padding:6px 12px">${v.emoji} ${v.label}</button>`).join('')}</div></div>
      <div class="field"><label>장소 이름 (선택)</label><input type="text" id="f_place" value="${esc(b?.place || '')}" placeholder="예) 영어학원, 회사, 수영장" maxlength="20"></div>
      <div class="field"><label>시간</label><div class="row"><input type="time" id="f_start" value="${esc(b?.start || '09:00')}"><input type="time" id="f_end" value="${esc(b ? b.end : '10:00')}"></div></div>
      <div class="field"><label>요일 <button type="button" class="pill" data-weekdays="1" style="margin-left:6px;padding:2px 9px;font-size:12px">평일 모두</button></label>
        <div class="who-pick" data-whopick="dow" data-multi="1">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="${days.includes(d) ? 'on' : ''}" data-v="${d}" style="--mc:var(--blue);padding:6px 13px">${DOW[d]}</button>`).join('')}</div></div>
      <div class="row"><button class="btn block" data-act="saveSched" data-id="${id || ''}">${b ? '고치기' : '추가하기'}</button>
      ${b ? `<button class="btn block red" data-act="delSched" data-id="${id}">지우기</button>` : ''}</div>`);
  }

  // 출퇴근 한 번에: 집→회사 이동 / 회사 / 회사→집 이동. '들렀다 오는 날'은 회사→들를 곳→집으로 따로 저장
  const COMMUTE_KEYS = ['go', 'work', 'back', 'swork', 'sgo', 'sstop', 'sback'];
  const DAYPICK = (name, days) => `<div class="who-pick" data-whopick="${name}" data-multi="1">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="${days.includes(d) ? 'on' : ''}" data-v="${d}" style="--mc:var(--blue);padding:6px 13px">${DOW[d]}</button>`).join('')}</div>`;
  const addMin = (t, m) => { const x = TRACK.toMin(t) + m; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  function openCommute(who) {
    const g = k => S.get(`sched:${who}-commute-${k}`);
    const go = g('go'), work = g('work'), back = g('back'), swork = g('swork'), sgo = g('sgo'), sstop = g('sstop'), sback = g('sback');
    const place = work?.place || swork?.place || (S.get('cfg:places') || []).find(p => p.who === who)?.name || '회사';
    const days = go?.dow || [1, 2, 3, 4, 5];
    const sdays = swork?.dow || [];
    const v = (b, f, d) => esc(b?.[f] || d);
    sheet(`<h3>🚗 ${esc(M[who].name)} 출퇴근</h3>
      <div class="field"><label>회사 이름</label><input type="text" id="f_cplace" value="${esc(place)}" maxlength="20"></div>
      <div class="field"><label>회사 가는 요일 <button type="button" class="pill" data-weekdays="1" style="margin-left:6px;padding:2px 9px;font-size:12px">평일 모두</button></label>${DAYPICK('dow', days)}</div>
      <div class="field"><label>🌅 출근 (집에서 나가는 시간 → 회사 도착)</label><div class="row"><input type="time" id="f_go1" value="${v(go, 'start', '08:00')}"><input type="time" id="f_go2" value="${v(go, 'end', '09:00')}"></div></div>
      <div class="field"><label>🌙 보통 퇴근 (회사에서 나오는 시간 → 집 도착)</label><div class="row"><input type="time" id="f_bk1" value="${v(back, 'start', '18:00')}"><input type="time" id="f_bk2" value="${v(back, 'end', '19:00')}"></div></div>
      <div class="commute-stop">
        <div class="field"><label>📍 들렀다 오는 날 <span class="tiny">(예: 월요일 학원 픽업 · 없으면 비워 두기)</span></label>${DAYPICK('sdow', sdays)}</div>
        <div class="field"><label>들르는 곳</label><input type="text" id="f_splace" value="${esc(sstop?.place || '')}" placeholder="예) 수학학원 (다은 픽업)" maxlength="20"></div>
        <div class="field"><label>회사 출발 → 들르는 곳 도착 → 집 도착</label><div class="row"><input type="time" id="f_s1" value="${v(sgo, 'start', '20:00')}"><input type="time" id="f_s2" value="${v(sgo, 'end', '20:30')}"><input type="time" id="f_s3" value="${v(sback, 'end', '21:00')}"></div></div>
      </div>
      <p class="tiny" style="margin-top:0">재택이나 휴가처럼 다른 날은 '주간 시간표'에서 그 요일만 따로 고치면 돼요.</p>
      <div class="row"><button class="btn block" data-act="saveCommute" data-who="${who}">저장하기</button>
      ${go ? `<button class="btn block red" data-act="delCommute" data-who="${who}">지우기</button>` : ''}</div>`);
  }

  function openDiary(who) {
    const d = S.get(`diary:${who}:${today()}`) || {};
    const moods = ['😆', '😊', '😐', '😢', '😡', '😴'];
    sheet(`<h3>✏️ ${esc(M[who].name)}의 오늘 한 줄</h3>
      <div class="moods" id="moodPick">${moods.map(e => `<button type="button" class="${d.mood === e ? 'on' : ''}" data-pickmood="${e}">${e}</button>`).join('')}</div>
      <textarea id="diaryText" maxlength="200" placeholder="오늘 어땠어요? 짧게 한 줄!" style="margin:12px 0">${esc(d.text || '')}</textarea>
      <button class="btn block" data-act="saveDiary" data-who="${who}">저장하기</button>`, w => w.querySelector('#diaryText').focus());
  }

  function openRedeem(rid) {
    const r = S.get(`reward:${rid}`); if (!r) return;
    sheet(`<h3>${r.emoji || '🎁'} ${esc(r.title)}</h3><p class="muted" style="margin-top:0">💎 ${r.cost}개가 필요해요. 누가 바꿀까요?</p>
      <div class="whoami">${MEMBERS.map(m => { const g = stats(m.id).gems; return `<button class="c-${m.id}" data-redeemwho="${m.id}" data-rid="${rid}" ${g < r.cost ? 'disabled style="opacity:.4"' : ''}>${av(m.id, 'l')}${esc(m.name)}<span class="tiny">💎 ${g}</span></button>`; }).join('')}</div>`);
  }

  function openReward() {
    sheet(`<h3>🎁 보상 추가</h3>
      <div class="field"><label>보상</label><div class="row"><input type="text" id="f_emoji" value="🎁" maxlength="2" style="flex:0 0 64px;text-align:center"><input type="text" id="f_title" placeholder="예) 주말 영화 고르기" maxlength="30"></div></div>
      <div class="field"><label>필요한 보석</label><input type="number" id="f_cost" value="30" min="5" step="5" inputmode="numeric"></div>
      <p class="tiny">참고: 하루 목표를 채우면 보석 5개, 다 끝내면 +3. 일주일에 40개 안팎이 모여요. 일주일 모아 받는 보상이면 40개쯤이 알맞아요.</p>
      <button class="btn block" data-act="saveReward">추가하기</button>`);
  }

  function openWhoAmI_unused() {
    sheet(`<h3>누가 쓰고 있나요?</h3><div class="whoami">${MEMBERS.map(m => `<button class="c-${m.id}" data-pick-me="${m.id}">${av(m.id, 'l')}${m.name}</button>`).join('')}</div>`);
  }

  function openDiaryHistory() {
    const items = S.list('diary:').map(([k, v]) => { const [, who, date] = k.split(':'); return { who, date, ...v }; }).filter(d => d.text || d.mood).sort((a, b) => b.date.localeCompare(a.date) || a.who.localeCompare(b.who)).slice(0, 60);
    let last = '';
    sheet(`<h3>📖 우리 가족 일기장</h3>${items.length ? items.map(d => { const h = d.date !== last ? `<div class="section-title">${fmtLong(d.date)}</div>` : ''; last = d.date; return h + diaryItem(d.who, d.date, d); }).join('') : '<div class="empty">아직 일기가 없어요</div>'}`);
  }

  // ── 설정 잠금: 이 기기에서만, 엄마·아빠 비밀번호 4자리 (기기에 해시로만 저장) ──
  const LOCK = 'fam.lock.v1';
  let unlockedUntil = 0;
  const hashPin = async p => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fam-pin:' + p)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };
  function openSettings() {
    if (localStorage.getItem(LOCK) && Date.now() > unlockedUntil) {
      sheet(`<h3>🔒 엄마·아빠만 열 수 있어요</h3>
        <p class="muted" style="margin-top:0">설정 비밀번호 4자리를 넣어 주세요</p>
        <div class="field"><input type="password" id="f_pin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" style="font-size:22px;letter-spacing:8px;text-align:center"></div>
        <button class="btn block" data-act="unlockPin">열기</button>`);
      setTimeout(() => $('#f_pin')?.focus(), 120);
      return;
    }
    openSettings0();
  }
  function openSettings0() {
    const c = S.conn;
    const locked = !!localStorage.getItem(LOCK);
    sheet(`<h3>⚙️ 설정</h3>
      <div class="card" style="margin-bottom:12px">
        <h2>🔒 이 기기 설정 잠금</h2>
        ${locked ? `<p class="muted" style="margin:0 0 8px">잠겨 있어요. 설정을 열 때마다 비밀번호를 물어봐요. 연 뒤 5분 동안은 다시 묻지 않아요.</p>
          <button class="btn block small ghost" data-act="clearLock">잠금 풀기</button>`
        : `<p class="muted" style="margin:0 0 8px">아이 기기라면 잠가 두세요. 이 기기에서만 잠기고, 다른 가족 기기는 그대로예요.</p>
          <div class="row"><input type="password" id="f_newpin" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="숫자 4자리" autocomplete="off"><input type="password" id="f_newpin2" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="한 번 더" autocomplete="off"></div>
          <button class="btn block small" data-act="setLock" style="margin-top:8px">이 기기 잠그기</button>`}
      </div>
      <div class="card" style="margin-bottom:12px">
        <h2>🔗 가족 공용 저장소</h2>
        <p class="muted" style="margin-top:0">${c ? `연결됨 (${{ ok: '최신 상태', busy: '주고받는 중', err: '연결 오류 – 인터넷을 확인해 주세요', idle: '대기 중' }[S.status] || ''})` : '연결 안 됨 – 지금은 이 폰에만 저장돼요.'}</p>
        <div class="field"><label>저장소 주소 (구글 Apps Script 웹 앱 URL)</label><input type="url" id="f_url" value="${esc(c?.url || '')}" placeholder="https://script.google.com/macros/s/…/exec"></div>
        <div class="field"><label>가족 비밀 코드</label><input type="password" id="f_key" value="${esc(c?.key || '')}" placeholder="시트에 정한 코드"></div>
        <div class="row"><button class="btn block blue" data-act="connect">연결하기</button>${c ? `<button class="btn block ghost" data-act="disconnect">연결 끊기</button>` : ''}</div>
        ${c ? `<button class="btn block ghost" data-act="invite" style="margin-top:8px">📨 가족 초대 링크 복사</button><p class="tiny">이 링크를 가족 단톡방에 보내면, 누르기만 해도 같은 저장소에 연결돼요. 비밀 코드가 들어 있으니 가족끼리만 나눠 주세요.</p>` : ''}
      </div>
      <div class="card" style="margin-bottom:12px">
        <h2>📥 자료 파일 가져오기</h2>
        <p class="muted" style="margin:0 0 8px">${c ? '방학 시간표·일정·진도표 파일(.json)을 골라 주세요. 체크 기록은 그대로예요.' : '먼저 아래에서 가족 공용 저장소에 연결해 주세요.'}</p>
        ${c ? '<input type="file" id="f_import" accept=".json,application/json">' : ''}
      </div>
      <div class="card" style="margin-bottom:12px">
        <h2>🎯 하루 목표 XP</h2>
        ${MEMBERS.map(m => `<div class="row" style="align-items:center;margin-bottom:6px"><span style="flex:0 0 80px;font-weight:800">${m.emoji} ${m.name}</span><input type="number" data-goal="${m.id}" value="${S.get(`goal:${m.id}`)?.xp || m.goal}" min="10" step="5"></div>`).join('')}
        <button class="btn block small ghost" data-act="saveGoals">목표 저장</button>
      </div>
      <div class="card" style="margin-bottom:12px">
        <h2>🔄 할 일·보상 처음부터</h2>
        <p class="muted" style="margin:0 0 8px">가족 모두의 체크 기록, 오늘 계획, XP·보석·연속 기록을 0으로 돌려요. 이름, 매일 할 일 목록, 시간표, 일정, 일기, 독서 기록은 그대로예요.</p>
        <button class="btn block small ghost" data-act="resetRecords">할 일·보상 리셋</button>
      </div>
      <div class="card" style="margin-bottom:12px">
        <h2>📲 아이폰 홈 화면에 추가</h2>
        <p class="muted" style="margin:0">사파리에서 이 페이지를 열고 → 아래쪽 <b>공유 버튼(□↑)</b> → <b>홈 화면에 추가</b>를 누르면 앱처럼 쓸 수 있어요.</p>
      </div>
      <div class="card" style="margin-bottom:12px">
        <h2>👨‍👩‍👧‍👦 가족 정보</h2>
        <p class="tiny" style="margin-top:0">이름과 학교는 가족 공용 저장소에만 저장돼요(공개 코드에는 없어요).</p>
        <p class="tiny" style="margin:0 0 8px">얼굴을 누르면 사진을 고를 수 있어요. 사진은 작게 줄여서 우리 가족 시트에만 저장돼요.</p>
        ${MEMBERS.map(m => `<div class="row" style="align-items:center;margin-bottom:8px">
          <label class="ph-pick" title="사진 고르기">${av(m.id, 'l')}<input type="file" accept="image/*" data-fam-photo="${m.id}" hidden></label>
          ${photoOf(m.id) ? `<button class="linkish" data-delphoto="${m.id}" style="flex:0 0 auto;font-size:12px">사진 빼기</button>` : ''}
          <input type="text" data-fam-emoji="${m.id}" value="${esc(m.emoji)}" maxlength="4" style="flex:0 0 58px;text-align:center">
          <input type="text" data-fam-name="${m.id}" value="${esc(m.name)}" maxlength="8" placeholder="이름">
          ${m.role === 'kid' ? `<select data-fam-unit="${m.id}" style="flex:0 0 96px"><option value="쪽" ${m.readUnit !== '권' ? 'selected' : ''}>독서: 쪽</option><option value="권" ${m.readUnit === '권' ? 'selected' : ''}>독서: 권</option></select>` : ''}
        </div>`).join('')}
        <div class="field" style="margin-top:12px"><label>🏫 급식 불러올 학교</label>
          <div class="row"><input type="text" id="f_school" placeholder="학교 이름 (예: ○○초등학교)" value="${esc(SCHOOL?.name || '')}"><button class="btn small blue" data-act="findSchool" style="flex:0 0 auto">찾기</button></div>
          <div id="schoolResults" class="tiny" style="margin-top:6px">${SCHOOL ? `선택됨: <b>${esc(SCHOOL.name)}</b> (${esc(SCHOOL.addr || '')})` : '아직 정하지 않았어요'}</div>
          <label style="margin-top:8px">누구 학교?</label>
          <select id="f_schoolWho">${MEMBERS.filter(m => m.role === 'kid').map(m => `<option value="${m.id}" ${SCHOOL?.who === m.id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select>
        </div>
        <button class="btn block" data-act="saveFamily">가족 정보 저장</button>
      </div>
      <div class="card">
        <h2>🏫 나이스 인증키 (선택)</h2>
        <p class="tiny" style="margin-top:0">없어도 급식이 나와요. 넣으면 한 번에 더 많이 불러와요.</p>
        <input type="text" id="f_neis" value="${esc(localStorage.getItem('fam.neisKey') || '')}" placeholder="비워 두어도 괜찮아요">
        <button class="btn block small ghost" data-act="saveNeis" style="margin-top:8px">저장하고 급식 새로 불러오기</button>
      </div>`);
  }

  // ───────── 효과 ─────────
  function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2300); }
  function xpPop(el, n) {
    if (!el) return; const r = el.getBoundingClientRect();
    const p = document.createElement('div'); p.className = 'xp-pop'; p.textContent = `+${n} XP`;
    p.style.left = r.left + 'px'; p.style.top = (r.top - 10) + 'px'; document.body.appendChild(p); setTimeout(() => p.remove(), 1000);
  }
  function confetti(n = 70) {
    const box = document.createElement('div'); box.className = 'confetti';
    const cols = ['#4cc26a', '#ffc83d', '#4a9cf5', '#ff6b6b', '#8b5cf6', '#f472b6'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
      c.style.animationDuration = 1.6 + Math.random() * 1.6 + 's'; c.style.animationDelay = Math.random() * .4 + 's';
      box.appendChild(c);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3800);
  }
  function evolve(kind, stage, name) {
    const o = document.createElement('div'); o.className = 'evo-overlay';
    o.innerHTML = `<div>${PETS.svg(kind, stage)}<h2>✨ 진화했어요! ✨</h2><p style="font-weight:700;opacity:.85">${PETS.STAGES[stage].name} ${esc(name)}(으)로 자랐어요</p><button class="btn" style="margin-top:10px">야호!</button></div>`;
    o.addEventListener('click', () => o.remove());
    document.body.appendChild(o); confetti(110);
  }
  // ── 게임 보상: 콤보 · 하루 완료 축하 · 연속 기록 · 보물상자 ──
  const STREAK_MARKS = [3, 7, 14, 30, 50, 100, 200, 365];
  // 연속 체크: 서로 다른 할 일을 처음 체크할 때만 1씩 늘어요. 체크를 끄면 연속이 끊기고, 다시 켜도 늘지 않아요
  const cmb = { who: null, n: 0, at: 0, seen: new Set(), day: '' };
  function combo(who, id) {
    const now = Date.now();
    if (cmb.day !== today()) { const sv = JSON.parse(localStorage.getItem('fam.cmbseen') || '{}'); cmb.day = today(); cmb.seen = new Set(sv.day === cmb.day ? sv.keys : []); }
    const key = `${who}:${id}`;
    if (cmb.seen.has(key)) return; cmb.seen.add(key);
    localStorage.setItem('fam.cmbseen', JSON.stringify({ day: cmb.day, keys: [...cmb.seen] }));
    if (cmb.who === who && now - cmb.at < 5 * 60 * 1000) cmb.n++; else { cmb.who = who; cmb.n = 1; }
    cmb.at = now;
    let bar = $('#comboBar');
    if (cmb.n < 2) { bar?.remove(); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'comboBar'; document.body.appendChild(bar); }
    const bonus = cmb.n % 5 === 0;
    bar.className = 'combo-bar' + (bonus ? ' hot' : '');
    bar.innerHTML = `<b>${cmb.n}개 연속!</b><div class="cb"><i style="width:${(cmb.n % 5 || 5) * 20}%"></i></div><span>${bonus ? '대단해요! 🔥' : '좋아요, 계속!'}</span>`;
    clearTimeout(cmb.t); cmb.t = setTimeout(() => bar.remove(), 2800);
  }
  function checkDayComplete(who) {
    const t = today(), list = todosFor(who, t);
    if (!list.length || !list.every(x => x.done)) return;
    const key = `bonus:${who}:${t}:allDone`;
    const first = !S.get(key);
    if (first) S.put(key, { gems: GEMS.allDone, why: '오늘 할 일 모두 완료' }, ui.me);
    setTimeout(() => celebrate(who, list.length, first), 450);
  }
  function celebrate(who, n, first) {
    const s = stats(who), pet = S.get(`pet:${who}`);
    const mark = STREAK_MARKS.includes(s.streak) && !S.get(`bonus:${who}:streak${s.streak}`);
    if (mark) S.put(`bonus:${who}:streak${s.streak}`, { gems: GEMS.streak[s.streak] || 0, why: `${s.streak}일 연속` }, ui.me);
    confetti(140);
    sheet(`<div class="celebrate c-${who}">
      ${mark ? `<div class="big-flame">${FLAME}<b>${s.streak}</b><span>일 연속 기록!</span></div>`
        : `<div class="cel-pet">${pet ? PETS.svg(pet.kind, PETS.stageOf(readPoints(who)), { anim: true }) : PETS.svg('star', 1, { anim: true })}</div>`}
      <h2>${mark ? '불꽃이 활활 타올라요!' : '오늘 할 일 완료!'}</h2>
      <p class="muted">${esc(M[who].name)}, ${mark ? `${s.streak}일 동안 한 번도 안 쉬었어요. 정말 대단해요!` : '하나도 빠짐없이 해냈어요. 정말 자랑스러워요!'}</p>
      <div class="cel-stats">
        <div class="cs y"><small>오늘 XP</small><b>⚡ ${s.today}</b></div>
        <div class="cs o"><small>연속</small><b>🔥 ${s.streak}일</b></div>
        <div class="cs b"><small>받은 보석</small><b>💎 +${(s.today >= s.goal ? GEMS.goal : 0) + (first ? GEMS.allDone : 0) + (mark ? GEMS.streak[s.streak] || 0 : 0)}</b></div>
      </div>
      <div class="tiny">완료한 일 ${n}개</div>
      <button class="btn block cel-go" data-act="closeSheet">계속하기</button>
    </div>`);
  }
  // 이번 주 보물길: 하루 목표 XP를 채운 날마다 한 칸, 3칸·5칸·7칸에 보물상자
  const CHESTS = [3, 5, 7];
  function questPath(who) {
    const s = stats(who), mon = mondayOf(today());
    const days = [...Array(7)].map((_, i) => addDays(mon, i));
    const hit = days.filter(d => (s.map[d] || 0) >= s.goal).length;
    const nodes = [];
    days.forEach((d, i) => {
      const ok = (s.map[d] || 0) >= s.goal, isT = d === today();
      nodes.push(`<div class="qn ${ok ? 'ok' : ''} ${isT ? 'today' : ''}" style="--x:${[0, 34, 52, 34, 0, -34, -52][i]}px">
        <span class="qd">${ok ? '★' : isT ? '▶' : ''}</span><small>${'월화수목금토일'[i]}</small>${isT && !ok ? `<em>오늘 ${s.today}/${s.goal}</em>` : ''}</div>`);
      const ci = CHESTS.indexOf(i + 1);
      if (ci >= 0) {
        const k = `bonus:${who}:${mon}:chest${i + 1}`, opened = S.get(k), ready = hit >= i + 1;
        nodes.push(`<button class="chest ${opened ? 'open' : ready ? 'ready' : ''}" ${ready && !opened ? `data-openchest="${i + 1}" data-who="${who}"` : 'disabled'} style="--x:${[0, 34, 52, 34, 0, -34, -52][i] / 2}px">
          ${opened ? `🎁 <small>+${opened.gems}</small>` : ready ? '🎁 <small>열기!</small>' : `🔒 <small>${i + 1}칸</small>`}</button>`);
      }
    });
    return `<div class="card quest c-${who}"><h2>🗺️ 이번 주 보물길</h2>
      <div class="qpath">${nodes.join('')}</div>
      <div class="tiny" style="text-align:center">${hit}/7칸 · 💎 ${s.gems}</div>
      <div class="quest-help">하루 목표 <b>${s.goal} XP</b>를 채운 날은 ★ 금별이 돼요. 금별이 <b>3·5·7개</b>가 되면 🎁 보물상자를 열어 보석을 받아요. 보석은 보상 가게에서 써요. 월요일마다 새 길이 시작돼요.</div></div>`;
  }
  function openChest(who, n, el) {
    const mon = mondayOf(today()), k = `bonus:${who}:${mon}:chest${n}`;
    if (S.get(k)) return;
    const g = [2, 3, 4, 5][Math.floor(Math.random() * 4)] + (n === 7 ? 5 : 0);
    S.put(k, { gems: g, why: `보물상자 ${n}칸` }, ui.me);
    confetti(100);
    sheet(`<div class="celebrate"><div class="chest-big">🎁</div><h2>보물상자를 열었어요!</h2>
      <div class="cel-stats"><div class="cs b" style="grid-column:1/-1"><small>보석</small><b>💎 +${g}</b></div></div>
      <p class="muted">보석은 🎁 보상 가게에서 쓸 수 있어요</p>
      <button class="btn block cel-go" data-act="closeSheet">좋아요!</button></div>`);
  }

  // 준비해 둔 자료 파일 넣기: 시간표·일정·매일 할 일·진도표 목록만 받고, 체크·XP·보석 기록은 건드리지 않아요
  function importRows(input) {
    const file = input.files?.[0]; if (!file) return;
    file.text().then(txt => {
      const rows = JSON.parse(txt).filter(r => Array.isArray(r) && /^(cfg:vacation$|sched:|todo:|ev:|book:)/.test(r[0]) && typeof r[1] === 'object' && (r[1] || r[0].startsWith('ev:')));
      if (!rows.length) return toast('넣을 내용이 없는 파일이에요');
      if (!confirm(`${rows.length}개를 가족 시트에 넣을까요?`)) return;
      rows.forEach(([k, v]) => v ? S.put(k, v, ui.me) : S.get(k) && S.del(k, ui.me)); // 값이 null 인 일정은 지워요
      closeSheet(); toast(`${rows.length}개를 넣었어요 🎉`);
    }).catch(() => toast('파일을 읽지 못했어요'));
  }

  document.addEventListener('change', e => {
    if (e.target.id === 'f_import') return importRows(e.target);
    const pf = e.target.closest('[data-fam-photo]');
    if (pf && pf.files && pf.files[0]) { setPhoto(pf.dataset.famPhoto, pf.files[0], pf); return; }
    const r = e.target.closest('.prow'); if (!r) return;
    const id = r.dataset.pid; ui.draft[id] = ui.draft[id] || {};
    if (e.target.classList.contains('ptime')) ui.draft[id].time = e.target.value;
  });
  // 사진을 가운데 정사각형으로 잘라 160px JPEG로 줄여 저장 (시트 한 칸에 들어가는 크기)
  function setPhoto(who, file, input) {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const N = 160, c = document.createElement('canvas'); c.width = c.height = N;
      const side = Math.min(img.naturalWidth, img.naturalHeight), sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2.6;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.drawImage(img, sx, Math.max(0, sy), side, side, 0, 0, N, N);
      URL.revokeObjectURL(url);
      S.put(`photo:${who}`, { src: c.toDataURL('image/jpeg', 0.82), at: Date.now() }, ui.me);
      const lab = input.closest('.ph-pick'); if (lab) lab.firstElementChild.outerHTML = av(who, 'l');
      toast(`${M[who]?.name || ''} 사진 넣었어요`);
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast('이 사진은 열 수 없어요'); };
    img.src = url;
  }
  // ── 끌어다 놓기: 왼쪽 '매일 할 일'을 오른쪽 '오늘의 할 일'로 ──
  // 마우스는 바로 끌고, 아이패드는 살짝 길게 누른 뒤 끌어요.
  const drag = { el: null, id: null, who: null, x0: 0, y0: 0, on: false, ghost: null, timer: null, moved: false };
  function dragStart(e) {
    const r = e.target.closest('.rrow'); if (!r || e.button > 0) return;
    Object.assign(drag, { el: r, id: r.dataset.pickr, who: r.dataset.who, x0: e.clientX, y0: e.clientY, on: false, moved: false });
    if (e.pointerType !== 'mouse') drag.timer = setTimeout(() => beginDrag(e.clientX, e.clientY), 280);
  }
  function beginDrag(x, y) {
    if (!drag.el) return;
    drag.on = true;
    const g = drag.el.cloneNode(true); g.classList.add('drag-ghost'); g.style.width = drag.el.offsetWidth + 'px';
    document.body.appendChild(g); drag.ghost = g; drag.el.classList.add('dragging');
    $('.pcol.today')?.classList.add('drop-ready');
    moveGhost(x, y);
    navigator.vibrate?.(10);
  }
  function moveGhost(x, y) {
    drag.ghost.style.transform = `translate(${x - drag.ghost.offsetWidth / 2}px, ${y - 24}px) rotate(-2deg)`;
    const t = $('.pcol.today'); if (!t) return;
    const b = t.getBoundingClientRect();
    t.classList.toggle('drop-over', x > b.left && x < b.right && y > b.top && y < b.bottom);
  }
  function dragEnd(e) {
    clearTimeout(drag.timer);
    if (drag.on) {
      const over = $('.pcol.today')?.classList.contains('drop-over');
      drag.ghost?.remove(); drag.el?.classList.remove('dragging');
      $('.pcol.today')?.classList.remove('drop-ready', 'drop-over');
      drag.moved = true;
      if (over) { const p = planOf(drag.who); if (!(p.pick || []).includes(drag.id)) { p.pick = [...(p.pick || []), drag.id]; savePlan(drag.who, p); } }
      setTimeout(() => { drag.moved = false; }, 50);
    }
    drag.el = null; drag.on = false;
  }
  document.addEventListener('pointerdown', dragStart);
  document.addEventListener('pointermove', e => {
    if (!drag.el) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.on) {
      if (e.pointerType === 'mouse' && Math.hypot(dx, dy) > 8) beginDrag(e.clientX, e.clientY);
      else if (e.pointerType !== 'mouse' && Math.hypot(dx, dy) > 10) { clearTimeout(drag.timer); drag.el = null; } // 그냥 스크롤
      return;
    }
    moveGhost(e.clientX, e.clientY);
  });
  document.addEventListener('pointerup', dragEnd);
  document.addEventListener('pointercancel', dragEnd);
  document.addEventListener('touchmove', e => { if (drag.on) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => { if (e.target.closest('.rrow')) e.preventDefault(); });
  // 끌고 난 뒤 손을 뗄 때 '넣기' 클릭으로 또 들어가지 않게
  document.addEventListener('click', e => { if (drag.moved && e.target.closest('.rrow')) { e.stopPropagation(); e.preventDefault(); } }, true);

  // ───────── 이벤트 ─────────
  document.addEventListener('click', e => {
    const el = e.target.closest('button, [data-act], [data-editev], [data-readwish]');
    if (!el) return;
    const d = el.dataset;

    if (d.pickMe) { ui.viewer = d.pickMe; sessionStorage.setItem('fam.viewer', ui.viewer); ui.todoWho = d.pickMe; if (d.pickMe !== 'all') ui.readWho = d.pickMe; closeSheet(); ui.tab = 'home'; render(); scrollTo(0, 0); return; }
    if (d.pickt || d.tph || d.tpm || d.tpclear || d.tpdone) {
      const keep = () => { const y = scrollY; render(); scrollTo(0, y); };
      if (d.pickt) { ui.tpick = ui.tpick === d.pickt ? null : d.pickt; return keep(); }
      if (d.tpdone) { ui.tpick = null; return keep(); }
      const id = d.id || d.tpclear, p = planOf(d.who); p.times = { ...(p.times || {}) };
      const cur = p.times[id] ?? S.get(`todo:${id}`)?.time ?? '';
      let [h, m] = cur ? cur.split(':').map(Number) : [null, 0];
      if (d.tpclear) { p.times[id] = ''; ui.tpick = null; }
      else {
        if (d.tph) h = +d.tph; if (d.tpm) { m = +d.tpm; if (h == null) h = 9; }
        p.times[id] = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        if (d.tpm) ui.tpick = null;
      }
      const y = scrollY; savePlan(d.who, p); render(); scrollTo(0, y); return;
    }
    if (d.pickr) { const p = planOf(d.who); const set = new Set(p.pick || []); set.has(d.pickr) ? set.delete(d.pickr) : set.add(d.pickr); p.pick = [...set]; return savePlan(d.who, p); }
    if (d.pickall) { const p = planOf(d.pickall); const ids = S.list('todo:').filter(([, t]) => t.who === d.pickall && t.repeat && t.repeat !== 'none' && occurs(t, today())).map(([k]) => k.slice(5)); const cur = p.pick || []; const allIn = ids.length && ids.every(id => cur.includes(id)); p.pick = allIn ? cur.filter(id => !ids.includes(id)) : [...new Set([...cur, ...ids])]; return savePlan(d.pickall, p); }
    if (d.unpick) {
      const t = S.get(`todo:${d.unpick}`);
      if (t && (!t.repeat || t.repeat === 'none')) { if (t.group === '오늘의 계획' || confirm(`"${t.text}" 오늘 할 일에서 지울까요?`)) S.del(`todo:${d.unpick}`, ui.me); return; }
      if (S.get(`done:${d.unpick}:${today()}`)) S.del(`done:${d.unpick}:${today()}`, ui.me);
      const p = planOf(d.who); p.pick = (p.pick || []).filter(x => x !== d.unpick); return savePlan(d.who, p);
    }
    if (d.skipdraft) { const r = el.closest('.prow'), x = (ui.draft[d.skipdraft] = ui.draft[d.skipdraft] || {}); x.off = !x.off; r.classList.toggle('off', x.off); el.textContent = x.off ? '쉬기 취소' : '오늘 쉬기'; return; }
    if (d.openchest) return openChest(d.who, +d.openchest, el);
    if (d.plansug) return addPlan(d.who, d.plansug);
    if (d.writediary) return openDiary(d.writediary);
    if (d.cheerq) { $('#f_cheer').value = d.cheerq; return; }
    if (d.delcheer) { S.del(`cheer:${d.delcheer}`, ui.me); render(); return openCheer(); }
    if (d.bkunit) return checkBook(d.bkunit);
    if (d.bookopen) { ui.bookOpen = ui.bookOpen === d.bookopen ? null : d.bookopen; render(); return; }
    if (d.mymode) { ui.myMode = d.mymode; render(); return; }
    if (d.schedwho) { ui.schedWho = d.schedwho; render(); return; }
    if (d.schedweek !== undefined) { ui.schedWeek = +d.schedweek ? (ui.schedWeek || 0) + +d.schedweek : 0; render(); return; }
    if (d.daywho) { ui.dayWho = d.daywho; render(); return; }
    if (d.commute) return openCommute(d.commute);
    if (d.delphoto) { if (confirm(`${M[d.delphoto]?.name || ''} 사진을 뺄까요?`)) { S.del(`photo:${d.delphoto}`, ui.me); const l = document.querySelector(`[data-fam-photo="${d.delphoto}"]`)?.closest('.ph-pick'); if (l) l.firstElementChild.outerHTML = av(d.delphoto, 'l'); el.remove(); } return; }
    if (d.addsched !== undefined) return openSched(d.addsched);
    if (d.editsched) return openSched(null, d.editsched);
    if (d.weekdays) { document.querySelectorAll('[data-whopick="dow"] button').forEach(b => b.classList.toggle('on', ['1', '2', '3', '4', '5'].includes(b.dataset.v))); return; }
    if (d.pickmood) { el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el && !el.classList.contains('on'))); return; }
    if (d.mailto) { ui.mailTo = d.mailto; render(); return; }
    if (d.redeemwho) {
      const r = S.get(`reward:${d.rid}`); if (!r) return;
      if (stats(d.redeemwho).gems < r.cost) return toast('보석이 조금 모자라요!');
      S.put(`redeem:${uid()}`, { who: d.redeemwho, rid: d.rid, title: r.title, cost: r.cost, status: 'requested', at: Date.now() }, ui.me);
      closeSheet(); confetti(50); toast(`${M[d.redeemwho].name} 신청 완료!`); return;
    }
    if (d.tdset) { ui.todoDate = d.tdset === today() ? null : d.tdset; render(); return; }
    if (d.tdnav !== undefined) { ui.todoDate = d.tdnav === '0' ? null : addDays(ui.todoDate || today(), Number(d.tdnav)); if (ui.todoDate === today()) ui.todoDate = null; render(); return; }
    if (d.calmode) { ui.calMode = d.calmode; ui.tab = 'cal'; localStorage.setItem('fam.tab', 'cal'); render(); window.scrollTo(0, 0); return; }
    if (d.tab) { ui.tab = d.tab; localStorage.setItem('fam.tab', ui.tab); render(); window.scrollTo(0, 0); return; }
    if (d.todoview) { ui.todoView = d.todoview; render(); return; }
    if (d.toggle) {
      const k = `done:${d.toggle}:${d.date}`;
      if (S.get(k)) { S.del(k, ui.me); if (cmb.who === d.who) { cmb.n = 0; $('#comboBar')?.remove(); } }
      else { S.put(k, { who: d.who, date: d.date, by: ui.me, at: Date.now() }, ui.me); xpPop(el, XP.todo); combo(d.who, d.toggle); checkDayComplete(d.who); }
      return;
    }
    if (d.deltodo) {
      const t = S.get(`todo:${d.deltodo}`);
      if (!t) return;
      if (t.repeat && t.repeat !== 'none') {
        if (confirm('반복 할 일이에요. 오늘부터 그만할까요? (지난 기록은 남아요)')) { S.put(`todo:${d.deltodo}`, { ...t, until: addDays(today(), -1) }, ui.me); closeSheet(); }
      } else if (confirm(`"${t.text}" 지울까요?`)) { S.del(`todo:${d.deltodo}`, ui.me); closeSheet(); }
      return;
    }
    if (d.addtodo) return openAddTodo(d.addtodo);
    if (d.edittodo) return openAddTodo(null, d.edittodo);
    if (d.opentodo) { ui.closed.has(d.opentodo) ? ui.closed.delete(d.opentodo) : ui.closed.add(d.opentodo); render(); return; }
    if (d.todowho) { ui.todoWho = d.todowho; render(); return; }
    if (d.addev) return openEvent(d.addev);
    if (d.editev) return openEvent(null, d.editev);
    if (d.calnav) { const [y, m] = ui.calMonth.split('-').map(Number); const nd = new Date(y, m - 1 + Number(d.calnav), 1); ui.calMonth = ymd(nd).slice(0, 7); ui.calSel = ui.calMonth === today().slice(0, 7) ? today() : ymd(nd); loadMonthMeals(); render(); return; }
    if (d.calsel) { if (ui.tab !== 'cal') { ui.tab = 'cal'; localStorage.setItem('fam.tab', 'cal'); window.scrollTo(0, 0); } ui.calSel = d.calsel; if (d.calsel.slice(0, 7) !== ui.calMonth) ui.calMonth = d.calsel.slice(0, 7); loadWeekMeals(mondayOf(d.calsel)); render();
      const box = $('#daySel'); if (box) { box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash'); const r = box.getBoundingClientRect(); if (r.top > innerHeight - 120 || r.top < 0) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      return; }
    if (d.weeknav) { ui.week = addDays(ui.week, Number(d.weeknav)); render(); return; }
    if (d.editmenu) return openMenu(d.editmenu);
    if (d.pickschool) { pendingSchool = JSON.parse(d.pickschool); $('#f_school').value = pendingSchool.name; $('#schoolResults').innerHTML = `선택됨: <b>${esc(pendingSchool.name)}</b> (${esc(pendingSchool.addr)}) — 아래 저장을 눌러 주세요`; return; }
    if (d.shop) { const it = S.get(`shop:${d.shop}`); if (it) S.put(`shop:${d.shop}`, { ...it, done: !it.done }, ui.me); return; }
    if (d.delshop) { S.del(`shop:${d.delshop}`, ui.me); return; }
    if (d.quickAs) return quickAdd(d.quickAs);
    if (d.readwho) { ui.readWho = d.readwho; render(); return; }
    if (d.pickpet) {
      const kind = d.pickpet; const nm = prompt('친구 이름을 지어 주세요!', PETS.KINDS[kind].name);
      if (nm === null) return;
      S.put(`pet:${d.who}`, { kind, name: (nm || PETS.KINDS[kind].name).slice(0, 10) }, ui.me); confetti(40); return;
    }
    if (d.pickpetReset) { const p = S.get(`pet:${d.pickpetReset}`); const nm = prompt('새 이름', p?.name || ''); if (nm) S.put(`pet:${d.pickpetReset}`, { ...p, name: nm.slice(0, 10) }, ui.me); return; }
    if (d.addread) return openRead(d.addread);
    if (d.delread) { if (confirm('이 기록을 지울까요?')) S.del(`read:${d.delread}`, ui.me); return; }
    if (d.step) { const i = $('#f_amt'); i.value = Math.max(1, (Number(i.value) || 0) + Number(d.step)); return; }
    if (d.quick) { $('#f_amt').value = d.quick; return; }
    if (d.react) {
      const [who, date, em] = d.react.split('|'); const k = `diary:${who}:${date}`; const cur = S.get(k); if (!cur) return;
      const r = { ...(cur.react || {}) }; r[em] = (Array.isArray(r[em]) ? r[em].length : (r[em] || 0)) + 1;
      S.put(k, { ...cur, react: r }, ui.me); return;
    }
    if (d.ustab) { ui.usTab = d.ustab; render(); return; }
    if (d.replywish) { const w = S.get(`wish:${d.replywish}`); const t = prompt(`${M[w.from]?.name}에게 답장`); if (t) S.put(`wish:${d.replywish}`, { ...w, replies: [...(w.replies || []), { by: w.to === 'all' ? 'family' : w.to, text: t.slice(0, 200), at: Date.now() }] }, ui.me); return; }
    if (d.heartwish) { const w = S.get(`wish:${d.heartwish}`); S.put(`wish:${d.heartwish}`, { ...w, hearts: (w.hearts || []).length ? [] : [w.to] }, ui.me); return; }
    if (d.redeem) return openRedeem(d.redeem);
    if (d.give) { const r = S.get(`redeem:${d.give}`); S.put(`redeem:${d.give}`, { ...r, status: 'given', givenBy: ui.me }, ui.me); return; }
    if (d.delreward) { if (confirm('이 보상을 지울까요?')) S.del(`reward:${d.delreward}`, ui.me); return; }
    if (el.closest('[data-whopick]') && el.dataset.v) {
      const g = el.closest('[data-whopick]');
      if (g.dataset.multi === '1') el.classList.toggle('on');
      else { g.querySelectorAll('button').forEach(b => b.classList.remove('on')); el.classList.add('on'); }
      return;
    }

    switch (d.act) {
      case 'closeSheet': return closeSheet();
      case 'addShop': return addShop();
      case 'addPlan': return addPlan(d.who, $('#planIn').value);
      case 'replan': { const p = planOf(d.who); p.final = false; return savePlan(d.who, p); }
      case 'planDone': {
        ui.tpick = null; document.activeElement?.blur();
        const p = planOf(d.who); p.final = true; savePlan(d.who, p);
        xpPop(el, XP.plan); confetti(80); toast('오늘 계획 완료! +10 XP 🎯'); return;
      }
      case 'clearShop': S.list('shop:').filter(([, v]) => v.done).forEach(([k]) => S.del(k, ui.me)); return;
      case 'whoami': ui.viewer = null; ui.tab = 'home'; scrollTo(0, 0); sessionStorage.removeItem('fam.viewer'); render(); return;
      case 'settings': return openSettings();
      case 'diaryHistory': return openDiaryHistory();
      case 'writewish': return openWish();
      case 'addreward': return openReward();
      case 'saveDiary': {
        const who = d.who; const k = `diary:${who}:${today()}`; const cur = S.get(k) || {}; const text = $('#diaryText').value.trim();
        const mood = $('#moodPick button.on')?.dataset.pickmood || '';
        const first = !cur.text && text; S.put(k, { ...cur, text, mood, at: Date.now() }, ui.me);
        closeSheet(); if (first) confetti(30); toast(`${M[who].name}의 한 줄 저장! ✏️`); return;
      }
      case 'cheer': return openCheer();
      case 'sendCheer': {
        const text = $('#f_cheer').value.trim(), from = ui.viewer !== 'all' ? ui.viewer : picked($('#sheetWrap'), 'from')[0];
        if (!text) return toast('응원 한마디를 적어 주세요');
        S.put(`cheer:${Date.now()}`, { text, from, date: today() }, ui.me); closeSheet(); toast('전광판에 올렸어요 💛'); render(); return;
      }
      case 'saveTodo': {
        const root = $('#sheetWrap'); const text = $('#f_text').value.trim(); if (!text) return $('#f_text').focus();
        const who = picked(root, 'who')[0]; if (!who) return toast('누구 할 일인지 골라 주세요'); const date = $('#f_date').value || today(); const repeat = $('#f_rep').value;
        const prev = d.id ? S.get(`todo:${d.id}`) : null;
        const v = { ...(prev || { by: ui.me, created: Date.now() }), who, text, date, repeat, dow: repeat === 'weekly' ? [parse(date).getDay()] : [],
          time: $('#f_time').value, group: $('#f_group').value.trim(), note: $('#f_note').value.trim() };
        S.put(`todo:${d.id || uid()}`, v, ui.me);
        closeSheet(); toast(prev ? '고쳤어요!' : '할 일 추가!'); return;
      }
      case 'saveEv': {
        const root = $('#sheetWrap'); const title = $('#f_title').value.trim(); if (!title) return $('#f_title').focus();
        const date = $('#f_date').value || today(); let end = $('#f_end').value; if (end && end <= date) end = '';
        const v = { title, who: picked(root, 'who'), date, end, time: $('#f_time').value, note: $('#f_note').value.trim(), by: ui.me };
        S.put(`ev:${d.id || uid()}`, v, ui.me); ui.calSel = date; closeSheet(); toast('일정 저장!'); return;
      }
      case 'saveSched': {
        const root = $('#sheetWrap'); const who = picked(root, 'who')[0]; if (!who) return toast('누구 시간표인지 골라 주세요');
        const dow = picked(root, 'dow').map(Number); if (!dow.length) return toast('요일을 골라 주세요');
        const start = $('#f_start').value, end = $('#f_end').value; if (!start || (end && end <= start)) return toast('끝나는 시간이 시작보다 늦어야 해요');
        const prev = d.id ? S.get(`sched:${d.id}`) : null;
        S.put(`sched:${d.id || uid()}`, { ...(prev || (inVac(who, today()) ? { vac: true } : {})), who, dow, start, end, kind: picked(root, 'kind')[0] || 'etc', place: $('#f_place').value.trim() }, ui.me);
        closeSheet(); toast('시간표 저장!'); return;
      }
      case 'saveCommute': {
        const root = $('#sheetWrap'), who = d.who;
        const dow = picked(root, 'dow').map(Number); if (!dow.length) return toast('회사 가는 요일을 골라 주세요');
        const sdow = picked(root, 'sdow').map(Number).filter(x => dow.includes(x));
        const [g1, g2, b1, b2, s1, s2, s3] = ['#f_go1', '#f_go2', '#f_bk1', '#f_bk2', '#f_s1', '#f_s2', '#f_s3'].map(x => $(x).value);
        const ndow = dow.filter(x => !sdow.includes(x));
        if (!g1 || !g2 || !(g1 < g2)) return toast('출근 시간을 확인해 주세요 (나감 → 도착)');
        if (ndow.length && !(b1 && b2 && g2 < b1 && b1 < b2)) return toast('보통 퇴근 시간을 확인해 주세요 (도착 → 퇴근 → 집 도착)');
        const splace = $('#f_splace').value.trim();
        if (sdow.length && !splace) return toast('들르는 곳 이름을 적어 주세요');
        if (sdow.length && !(s1 && s2 && s3 && g2 < s1 && s1 < s2 && s2 < s3)) return toast('들렀다 오는 날 시간을 확인해 주세요 (회사 출발 → 들르는 곳 → 집)');
        const place = $('#f_cplace').value.trim() || '회사';
        const k = x => `sched:${who}-commute-${x}`;
        COMMUTE_KEYS.forEach(x => { if (S.get(k(x))) S.del(k(x), ui.me); });
        S.put(k('go'), { who, dow, start: g1, end: g2, kind: 'move', place: '출근길' }, ui.me);
        if (ndow.length) {
          S.put(k('work'), { who, dow: ndow, start: g2, end: b1, kind: 'work', place }, ui.me);
          S.put(k('back'), { who, dow: ndow, start: b1, end: b2, kind: 'move', place: '퇴근길' }, ui.me);
        }
        if (sdow.length) {
          // 들르는 곳에 잠깐(최대 5분) 머물렀다가 집으로 — 집 도착 시간은 적은 그대로
          const stay = addMin(s2, Math.min(5, Math.max(1, TRACK.toMin(s3) - TRACK.toMin(s2) - 1)));
          S.put(k('swork'), { who, dow: sdow, start: g2, end: s1, kind: 'work', place }, ui.me);
          S.put(k('sgo'), { who, dow: sdow, start: s1, end: s2, kind: 'move', place: `${splace} 가는 길` }, ui.me);
          S.put(k('sstop'), { who, dow: sdow, start: s2, end: stay, kind: 'etc', place: splace }, ui.me);
          S.put(k('sback'), { who, dow: sdow, start: stay, end: s3, kind: 'move', place: '집으로' }, ui.me);
        }
        ui.dayWho = who; closeSheet(); toast('출퇴근 저장!'); return;
      }
      case 'delCommute': if (confirm('출퇴근 시간을 지울까요?')) { COMMUTE_KEYS.forEach(x => { if (S.get(`sched:${d.who}-commute-${x}`)) S.del(`sched:${d.who}-commute-${x}`, ui.me); }); closeSheet(); } return;
      case 'delSched': if (confirm('이 시간표를 지울까요?')) { S.del(`sched:${d.id}`, ui.me); closeSheet(); } return;
      case 'delEv': if (confirm('이 일정을 지울까요?')) { S.del(`ev:${d.id}`, ui.me); closeSheet(); } return;
      case 'saveMenu': S.put(`menu:${d.date}`, { b: $('#f_b').value.trim(), d: $('#f_d').value.trim(), by: ui.me }, ui.me); closeSheet(); toast('메뉴 저장!'); return;
      case 'saveRead': {
        const who = d.who; const amount = Math.max(1, Number($('#f_amt').value) || 0); const unit = M[who].readUnit || '쪽';
        const points = unit === '권' ? amount * XP.perBook : amount * XP.perPage;
        const before = PETS.stageOf(readPoints(who));
        S.put(`read:${uid()}`, { who, date: today(), amount, unit, points, book: $('#f_book').value.trim(), finished: $('#f_fin').checked, at: Date.now(), by: ui.me }, ui.me);
        closeSheet();
        const after = PETS.stageOf(readPoints(who)); const pet = S.get(`pet:${who}`);
        if (after > before && pet) setTimeout(() => evolve(pet.kind, after, pet.name), 250);
        else { toast(`+${points}점! 친구가 쑥쑥 자라요 🌱`); if ($('#f_fin')?.checked) confetti(); }
        return;
      }
      case 'sendWish': {
        const root = $('#sheetWrap'); const to = picked(root, 'to')[0]; const text = $('#f_text').value.trim();
        if (!to) return toast('받는 사람을 골라 주세요'); if (!text) return $('#f_text').focus();
        const from = picked(root, 'from')[0]; if (!from) return toast('누가 쓰는지 골라 주세요');
        S.put(`wish:${uid()}`, { from, to, type: $('#f_type').value, text, at: Date.now(), readBy: [] }, ui.me);
        closeSheet(); toast('마음 편지를 보냈어요 💌'); return;
      }
      case 'saveReward': {
        const title = $('#f_title').value.trim(); if (!title) return $('#f_title').focus();
        S.put(`reward:${uid()}`, { title, emoji: $('#f_emoji').value || '🎁', cost: Math.max(5, Number($('#f_cost').value) || 30) }, ui.me); closeSheet(); return;
      }
      case 'connect': {
        const url = $('#f_url').value.trim(); if (!/^https:\/\/script\.google\.com\//.test(url)) return toast('script.google.com 으로 시작하는 주소를 넣어 주세요');
        el.textContent = '연결 중…';
        S.connect(url, $('#f_key').value).then(ok => { toast(ok ? '가족 저장소에 연결됐어요! 🎉' : '연결이 안 돼요. 주소와 코드를 확인해 주세요'); openSettings(); });
        return;
      }
      case 'disconnect': if (confirm('연결을 끊으면 이 폰에만 저장돼요. 끊을까요?')) { S.connect(null); openSettings(); } return;
      case 'invite': {
        const c = { ...S.conn, fam: S.get('cfg:family') || null }; const link = `${location.origin}${location.pathname}#join=${encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(c)))))}`;
        (navigator.clipboard?.writeText(link) || Promise.reject()).then(() => toast('초대 링크를 복사했어요'), () => prompt('이 링크를 복사하세요', link));
        return;
      }
      case 'findSchool': {
        const q = $('#f_school').value.trim(); if (!q) return $('#f_school').focus();
        const box = $('#schoolResults'); box.textContent = '찾는 중…';
        fetch(`https://open.neis.go.kr/hub/schoolInfo?Type=json&pSize=5&SCHUL_NM=${encodeURIComponent(q)}`).then(r => r.json()).then(j => {
          const rows = j.schoolInfo?.[1]?.row || [];
          if (!rows.length) { box.textContent = '학교를 못 찾았어요. 정확한 이름으로 다시 찾아 주세요.'; return; }
          box.innerHTML = rows.map(r => `<button class="pill" style="margin:3px 4px 0 0" data-pickschool="${esc(JSON.stringify({ office: r.ATPT_OFCDC_SC_CODE, code: r.SD_SCHUL_CODE, name: r.SCHUL_NM, addr: (r.ORG_RDNMA || '').split(' ').slice(0, 3).join(' ') }))}">${esc(r.SCHUL_NM)} · ${esc((r.ORG_RDNMA || '').split(' ').slice(0, 2).join(' '))}</button>`).join('');
        }).catch(() => { box.textContent = '인터넷 연결을 확인해 주세요.'; });
        return;
      }
      case 'saveFamily': {
        const members = {};
        MEMBERS.forEach(m => {
          const v = { name: ($(`[data-fam-name="${m.id}"]`).value.trim() || m.name).slice(0, 8), emoji: $(`[data-fam-emoji="${m.id}"]`).value.trim() || m.emoji };
          const u = $(`[data-fam-unit="${m.id}"]`); if (u) v.readUnit = u.value === '권' ? '권' : '';
          members[m.id] = v;
        });
        const cur = S.get('cfg:family') || {};
        let school = pendingSchool || cur.school || null;
        if (school) school = { ...school, who: $('#f_schoolWho').value };
        if (school && cur.school?.code !== school.code) for (const k in mealCache) delete mealCache[k];
        S.put('cfg:family', { members, school }, ui.me); pendingSchool = null;
        closeSheet(); toast('가족 정보 저장!'); return;
      }
      case 'resetRecords': {
        if (S.status === 'local' || S.status === 'err') { alert('가족 시트와 연결된 기기에서만 리셋할 수 있어요. 먼저 연결을 확인해 주세요.'); return; }
        if (!confirm('가족 모두의 체크 기록과 XP·보석·연속 기록을 0으로 돌릴까요? 되돌릴 수 없어요.')) return;
        const ks = ['done:', 'plan:', 'bonus:', 'redeem:'].flatMap(p => S.list(p).map(([k]) => k));
        ks.forEach(k => S.del(k, ui.me)); S.flush(); closeSheet(); render(); toast(`리셋 완료! (${ks.length}개 정리)`); return;
      }
      case 'unlockPin': {
        const v = $('#f_pin')?.value || '';
        hashPin(v).then(h => { if (h === localStorage.getItem(LOCK)) { unlockedUntil = Date.now() + 5 * 60 * 1000; openSettings0(); } else { toast('비밀번호가 달라요'); const i = $('#f_pin'); if (i) { i.value = ''; i.focus(); } } });
        return;
      }
      case 'setLock': {
        const a = $('#f_newpin').value, b = $('#f_newpin2').value;
        if (!/^\d{4}$/.test(a)) { toast('숫자 4자리로 정해 주세요'); return; }
        if (a !== b) { toast('두 번 넣은 숫자가 달라요'); return; }
        hashPin(a).then(h => { localStorage.setItem(LOCK, h); unlockedUntil = Date.now() + 5 * 60 * 1000; toast('이 기기 설정을 잠갔어요 🔒'); openSettings0(); });
        return;
      }
      case 'clearLock': if (confirm('이 기기의 설정 잠금을 풀까요?')) { localStorage.removeItem(LOCK); toast('잠금을 풀었어요'); openSettings0(); } return;
      case 'saveGoals': document.querySelectorAll('[data-goal]').forEach(i => S.put(`goal:${i.dataset.goal}`, { xp: Math.max(10, Number(i.value) || 30) }, ui.me)); toast('목표 저장!'); return;
      case 'saveNeis': {
        const v = $('#f_neis').value.trim(); v ? localStorage.setItem('fam.neisKey', v) : localStorage.removeItem('fam.neisKey');
        for (const k in mealCache) if (k.startsWith('w:')) delete mealCache[k];
        closeSheet(); loadWeekMeals(mondayOf(today())); toast('급식을 다시 불러와요'); return;
      }
    }
  });

  function addPlan(who, text) {
    const v = (text || '').trim(); if (!v) return $('#planIn')?.focus();
    const i = $('#planIn'); if (i) { i.value = ''; i.blur(); }
    S.put(`todo:${uid()}`, { who, text: v.slice(0, 40), date: today(), repeat: 'none', group: '오늘의 계획', order: -100 + Date.now() % 100000 / 1e6, by: who, created: Date.now() }, ui.me);
  }
  function addShop() {
    const i = $('#shopIn'); const v = i?.value.trim(); if (!v) return i?.focus();
    i.value = ''; i.blur();
    splitDishes(v).forEach((t, n) => S.put(`shop:${uid()}${n}`, { text: t.slice(0, 40), done: false, at: Date.now() + n, by: ui.me }, ui.me));
    setTimeout(() => $('#shopIn')?.focus(), 30);
  }
  function quickAdd(as) {
    const i = $('#quickIn'); const v = i?.value.trim();
    if (!v) { toast('먼저 내용을 적어 주세요'); return i?.focus(); }
    i.value = ''; i.blur();
    if (as === 'todo') { openAddTodo(ui.viewer !== 'all' ? ui.viewer : (ui.todoWho === 'all' ? null : ui.todoWho)); $('#f_text').value = v; }
    else if (as === 'shop') { splitDishes(v).forEach((t, n) => S.put(`shop:${uid()}${n}`, { text: t, done: false, at: Date.now() + n, by: ui.me }, ui.me)); toast('장보기 목록에 추가했어요'); }
    else { openEvent(today()); $('#f_title').value = v; }
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    if (e.target.id === 'quickIn') { e.preventDefault(); quickAdd('todo'); }
    if (e.target.id === 'shopIn') { e.preventDefault(); addShop(); }
    if (e.target.id === 'planIn') { e.preventDefault(); addPlan(ui.viewer, e.target.value); }
  });
  // 설정 비밀번호: 4자리를 다 넣으면 바로 열어요
  document.addEventListener('input', e => { if (e.target.id === 'f_pin' && e.target.value.length === 4) $('[data-act="unlockPin"]')?.click(); });

  let pendingSchool = null;
  function loadMonthMeals() {
    const [y, m] = ui.calMonth.split('-').map(Number);
    let w = mondayOf(ymd(new Date(y, m - 1, 1)));
    const end = ymd(new Date(y, m, 0));
    let i = 0;
    const next = () => { if (w > end || i++ > 6) return; loadWeekMeals(w); w = addDays(w, 7); setTimeout(next, 250); };
    next();
  }

  // 입력 중에는 다시 그리지 않아요
  let deferred = false;
  S.onChange(() => {
    const a = document.activeElement;
    if (a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT') && !$('#sheetWrap')) { deferred = true; return; }
    if ($('#sheetWrap') && a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { deferred = true; return; }
    const y = window.scrollY; render(); window.scrollTo(0, y);
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (deferred && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { deferred = false; const y = window.scrollY; render(); window.scrollTo(0, y); } }, 50));

  // 초대 링크로 들어온 경우
  const m = location.hash.match(/join=([^&]+)/);
  if (m) {
    try {
      const c = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1])))));
      if (c.url) {
        S.connect(c.url, c.key).then(() => { if (c.fam && !S.get('cfg:family')) S.put('cfg:family', c.fam); render(); });
        setTimeout(() => toast('가족 저장소에 연결했어요 🎉'), 400);
      } else if (c.fam) S.put('cfg:family', c.fam);
    } catch (e) { console.warn(e); }
    history.replaceState(null, '', location.pathname);
  }

  // 이 컴퓨터에서 미리 볼 때: 비공개 우리집 기본값(private/seed.json)을 한 번 채워요.
  // private 폴더는 인터넷에 올리지 않으니, 공개 주소에서는 아무 일도 없어요.
  const SEED_V = 'fam.seeded.v5';
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !localStorage.getItem(SEED_V)) {
    fetch('private/seed.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : []).then(rows => {
      rows.forEach(([k, v]) => { if (!S.get(k)) S.put(k, v, 'seed'); });
      if (rows.length) localStorage.setItem(SEED_V, '1');
      render();
    }).catch(() => {});
  }
  render();
  // 1분마다 트랙의 '지금' 위치를 옮겨요 (입력 중일 땐 쉬어요)
  setInterval(() => { if (ui.tab === 'home' && !$('#sheetWrap') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) { const y = scrollY; render(); scrollTo(0, y); } }, 60000);
  if (ui.tab === 'cal') loadMonthMeals();
  S.startPolling();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
