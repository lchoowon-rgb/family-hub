// 우리 동네 — 지금 이 시각, 가족이 각자 어느 건물에 있는지 보여주는 아늑한 숲속 마을 그림.
// (특정 게임 그림을 따라 그리지 않고, 동글동글하고 포근한 분위기로 직접 그렸어요)
window.TRACK = (() => {
  const KINDS = {
    school:  { label: '학교', emoji: '🏫', color: '#ffa94d' },
    academy: { label: '학원', emoji: '🎒', color: '#b197fc' },
    work:    { label: '회사', emoji: '💼', color: '#74a9ff' },
    move:    { label: '이동', emoji: '🚌', color: '#ffd43b' },
    sport:   { label: '운동', emoji: '🥋', color: '#8ce99a' },
    home:    { label: '집', emoji: '🏠', color: '#f783ac' },
    etc:     { label: '기타', emoji: '📍', color: '#f9a8d4' },
  };
  const toMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0); };
  const OL = '#7a5c45';                       // 따뜻한 갈색 테두리
  const ln = (w = 3) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

  function sky(n) {
    const h = n / 60;
    if (h < 6 || h >= 20) return { top: '#2f3577', bot: '#6c68b8', moon: true, dark: true };
    if (h < 8) return { top: '#ffd3b0', bot: '#d9f0ff' };
    if (h >= 17.5) return { top: '#ff9f80', bot: '#ffe3b3' };
    return { top: '#8fd3ff', bot: '#e6f7ff' };
  }

  // ── 건물 ──
  const shingles = (x, y, w, h, c) => { // 지붕 비늘 무늬
    let s = ''; for (let r = 0; r < h; r += 7) for (let i = 0; i < w; i += 12) s += `<path d="M${x + i + (r / 7 % 2) * 6} ${y + r + 7} q6 -7 12 0" fill="none" stroke="${c}" stroke-width="2" opacity=".55"/>`;
    return s;
  };
  function building(kind, look, night) {
    const c = look === 'math' ? '#ff922b' : (KINDS[kind] || KINDS.etc).color, win = night ? '#ffe08a' : '#c5ebff';
    if (look === 'twin') { // 높이가 다른 유리 건물 두 동 + 연결 다리 + 옥상 정원
      const glass = night ? '#3d5a8a' : '#7fb8ec', glass2 = night ? '#4a6c9e' : '#a5d2f7';
      const grid = (x, y, w, h) => { let g = ''; for (let i = x + 8; i < x + w; i += 10) g += `<line x1="${i}" y1="${y + 6}" x2="${i}" y2="${y + h - 4}" stroke="#fff" stroke-width="1.2" opacity=".5"/>`; for (let j = y + 10; j < y + h; j += 9) g += `<line x1="${x + 4}" y1="${j}" x2="${x + w - 4}" y2="${j}" stroke="#fff" stroke-width="1" opacity=".35"/>`; return g; };
      return `<svg viewBox="0 0 130 110" class="bsvg wide">
        <rect x="8" y="30" width="54" height="76" rx="8" fill="${glass}" ${ln()}/>${grid(8, 30, 54, 76)}
        <rect x="70" y="14" width="52" height="92" rx="8" fill="${glass2}" ${ln()}/>${grid(70, 14, 52, 92)}
        <rect x="58" y="58" width="16" height="10" rx="3" fill="#e9f4ff" ${ln(2.5)}/>
        <ellipse cx="22" cy="30" rx="10" ry="6" fill="#7bc96f" ${ln(2)}/><ellipse cx="44" cy="29" rx="8" ry="5" fill="#93d47f" ${ln(2)}/>
        <ellipse cx="86" cy="14" rx="9" ry="5" fill="#7bc96f" ${ln(2)}/><ellipse cx="106" cy="14" rx="9" ry="5" fill="#93d47f" ${ln(2)}/>
        <rect x="26" y="90" width="16" height="16" rx="4" fill="#ffe066" ${ln(2.5)}/>
        <path d="M10 44 L58 40" stroke="#fff" stroke-width="3" opacity=".6"/><path d="M72 28 L118 24" stroke="#fff" stroke-width="3" opacity=".6"/></svg>`;
    }
    if (look === 'tower') { // 높고 날씬한 은빛 유리 타워 + 초록 옆 건물 + 옥상 정원 저층부
      const silver = night ? '#5b6478' : '#cfd8e3', green = night ? '#3f6b4f' : '#8fd19e';
      let g = ''; for (let j = 12; j < 104; j += 6) g += `<line x1="44" y1="${j}" x2="84" y2="${j}" stroke="#fff" stroke-width="1" opacity=".55"/>`;
      for (let i = 50; i < 84; i += 7) g += `<line x1="${i}" y1="8" x2="${i}" y2="104" stroke="#9aa8b8" stroke-width="1" opacity=".5"/>`;
      return `<svg viewBox="0 0 130 116" class="bsvg wide">
        <rect x="90" y="36" width="30" height="76" rx="7" fill="${green}" ${ln()}/>
        ${[0, 1, 2, 3, 4, 5, 6].map(r => `<line x1="94" y1="${46 + r * 9}" x2="116" y2="${46 + r * 9}" stroke="#fff" stroke-width="1.2" opacity=".5"/>`).join('')}
        <rect x="40" y="4" width="48" height="108" rx="8" fill="${silver}" ${ln()}/>${g}
        <path d="M46 10 L82 10" stroke="#fff" stroke-width="3" opacity=".7"/>
        <rect x="6" y="82" width="40" height="30" rx="7" fill="#eef1f5" ${ln()}/>
        <path d="M8 84 q18 -10 36 0" fill="#8ad07a" ${ln(2)}/>
        <rect x="14" y="94" width="10" height="8" rx="2" fill="${win}" ${ln(2)}/><rect x="28" y="94" width="10" height="8" rx="2" fill="${win}" ${ln(2)}/>
        <rect x="56" y="96" width="16" height="16" rx="4" fill="#9aa8b8" ${ln(2.5)}/></svg>`;
    }
    if (kind === 'school') return `<svg viewBox="0 0 120 104" class="bsvg wide">
      <rect x="12" y="46" width="96" height="54" rx="10" fill="#fff6e6" ${ln()}/>
      <path d="M4 50 Q60 4 116 50 Z" fill="${c}" ${ln()}/>${shingles(22, 26, 76, 20, '#fff')}
      <circle cx="60" cy="36" r="9" fill="#fff" ${ln(2.5)}/><path d="M60 31v5l3.5 2.5" stroke="${OL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <line x1="60" y1="2" x2="60" y2="16" ${ln(2.5)}/><path d="M60 3h14l-4 4 4 4H60" fill="#ff8787" ${ln(2)}/>
      <rect x="22" y="60" width="16" height="14" rx="4" fill="${win}" ${ln(2.5)}/><rect x="82" y="60" width="16" height="14" rx="4" fill="${win}" ${ln(2.5)}/>
      <path d="M50 100 v-20 a10 10 0 0 1 20 0 v20 Z" fill="${c}" ${ln(2.5)}/></svg>`;
    const home = kind === 'home';
    const wall = home ? '#fff1e0' : '#fffaf0';
    const deco = home
      ? `<path d="M48 52c-3-4-9-1-6 4l6 5 6-5c3-5-3-8-6-4z" fill="#ff8fab"/><rect x="78" y="74" width="8" height="18" rx="2" fill="#c08457" ${ln(2)}/><rect x="74" y="66" width="16" height="10" rx="3" fill="#ff8787" ${ln(2)}/>`
      : `<circle cx="48" cy="52" r="8" fill="#fff" ${ln(2.5)}/><text x="48" y="56" font-size="10" text-anchor="middle">${look === 'math' ? '➗' : (KINDS[kind] || KINDS.etc).emoji}</text>`;
    return `<svg viewBox="0 0 96 100" class="bsvg">
      ${home ? `<rect x="62" y="10" width="11" height="20" rx="3" fill="#c98b6b" ${ln(2.5)}/>` : ''}
      <rect x="14" y="44" width="68" height="52" rx="12" fill="${wall}" ${ln()}/>
      <path d="M4 50 Q48 4 92 50 Q48 38 4 50 Z" fill="${c}" ${ln()}/>${shingles(20, 24, 56, 16, '#fff')}
      ${deco}
      <rect x="20" y="64" width="15" height="13" rx="4" fill="${win}" ${ln(2.5)}/>
      <path d="M44 96 v-16 a8 8 0 0 1 16 0 v16 Z" fill="${c}" ${ln(2.5)}/><circle cx="56" cy="86" r="1.6" fill="${OL}"/></svg>`;
  }

  // ── 동네 친구(가족) 캐릭터: 큰 머리, 점 눈, 볼터치 ──
  const HAIR = { dad: 'short', mom: 'long', kid1: 'pig', kid2: 'bowl' };
  function villager(id, color, walking) {
    const hc = { dad: '#5b4636', mom: '#7a4a2e', kid1: '#4a3428', kid2: '#8a5a36' }[id] || '#5b4636';
    const st = HAIR[id] || 'short';
    const hairBack = st === 'long' ? `<path d="M9 22 q-2 18 6 22 h26 q8 -4 6 -22 Z" fill="${hc}" ${ln(2)}/>`
      : st === 'pig' ? `<circle cx="9" cy="26" r="6" fill="${hc}" ${ln(2)}/><circle cx="47" cy="26" r="6" fill="${hc}" ${ln(2)}/>` : '';
    const hairTop = st === 'bowl' ? `<path d="M10 24 q0 -16 18 -16 q18 0 18 16 q-6 -5 -18 -5 q-12 0 -18 5z" fill="${hc}" ${ln(2)}/>`
      : st === 'short' ? `<path d="M11 22 q2 -14 17 -14 q15 0 17 14 q-8 -7 -17 -4 q-8 -3 -17 4z" fill="${hc}" ${ln(2)}/>`
      : `<path d="M10 26 q0 -18 18 -18 q18 0 18 18 q-4 -9 -14 -10 q-4 6 -22 10z" fill="${hc}" ${ln(2)}/>`;
    return `<svg viewBox="0 0 56 66" class="vil ${walking ? 'walking' : ''}">
      <ellipse cx="28" cy="63" rx="13" ry="3" fill="#000" opacity=".12"/>
      <g class="legs"><rect x="19" y="52" width="7" height="10" rx="3.5" fill="#8a6a55" ${ln(2)}/><rect x="30" y="52" width="7" height="10" rx="3.5" fill="#8a6a55" ${ln(2)}/></g>
      <path d="M15 56 q0 -16 13 -16 q13 0 13 16 z" fill="${color}" ${ln(2.5)}/>
      ${hairBack}
      <circle cx="28" cy="26" r="17" fill="#ffe3c8" ${ln(2.5)}/>
      ${hairTop}
      <circle cx="22" cy="29" r="2.2" fill="#3b2a20"/><circle cx="34" cy="29" r="2.2" fill="#3b2a20"/>
      <ellipse cx="18" cy="34" rx="3" ry="2" fill="#ff9aa2" opacity=".7"/><ellipse cx="38" cy="34" rx="3" ry="2" fill="#ff9aa2" opacity=".7"/>
      <path d="M25 35 q3 2.5 6 0" stroke="#3b2a20" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;
  }

  const tree = (x, s, night) => `<svg class="tree" style="left:${x}%;--s:${s}" viewBox="0 0 50 66"><rect x="21" y="40" width="8" height="22" rx="4" fill="#b07a55" ${ln(2.5)}/><circle cx="25" cy="26" r="20" fill="${night ? '#4c8a58' : '#6cc46a'}" ${ln(2.5)}/><circle cx="17" cy="19" r="6" fill="${night ? '#5f9e6a' : '#8fdb83'}"/><circle cx="33" cy="32" r="3.4" fill="#ff8a80" ${ln(1.5)}/><circle cx="18" cy="35" r="3.2" fill="#ff8a80" ${ln(1.5)}/><circle cx="29" cy="18" r="3" fill="#ff8a80" ${ln(1.5)}/></svg>`;
  const flowers = night => [6, 17, 31, 44, 58, 71, 83, 95].map((x, i) => `<i class="flw" style="left:${x}%;bottom:${10 + (i % 3) * 9}px;--fc:${['#ff8fab', '#ffd43b', '#ffffff', '#b197fc'][i % 4]}${night ? ';opacity:.5' : ''}"></i>`).join('');

  // ── 비스듬히 내려다본 마을 지도 ──
  // 자리(%, 건물 바닥 가운데 기준): 우리집은 가운데, 학교·학원은 가까이, 회사는 바깥쪽
  const HOME = [50, 64];
  const NEAR = [[33, 40], [67, 40], [20, 84], [80, 84]];
  const FAR = [[12, 42], [88, 42]];
  function tint(n) {
    const h = n / 60;
    if (h < 6 || h >= 20) return { cls: 'night', moon: true };
    if (h < 8) return { cls: 'dawn' };
    if (h >= 17.5) return { cls: 'dusk' };
    return { cls: 'day' };
  }
  // rows: [{id,name,color,prev,cur,next}] / places: [{name, look, kind}] 늘 보이는 건물
  function town(rows, nowMin, places = []) {
    const tt = tint(nowMin), night = tt.cls === 'night';
    // 수학 수업(수학·수학학원·수학 특강…)은 모두 수학공부방 건물로 가요
    const MATH = '수학공부방';
    const fix = b => b && /^수학/.test(b.place || '') ? { ...b, place: MATH } : b;
    rows = rows.map(r => ({ ...r, prev: fix(r.prev), cur: fix(r.cur), next: fix(r.next) }));
    if (places.length) places = [...places, { name: MATH, kind: 'academy' }];
    const lookOf = name => name === MATH ? 'math' : places.find(p => p.name === name)?.look;
    const keyOf = b => !b || b.kind === 'home' ? 'home' : `${b.kind}:${b.place || ''}`;
    const spots = [{ key: 'home', kind: 'home', label: '우리집', pos: HOME }];
    const near = NEAR.slice(), far = FAR.slice();
    const add = b => {
      if (!b || b.kind === 'move' || b.kind === 'home') return;
      const k = keyOf(b); if (spots.some(x => x.key === k)) return;
      const isFar = b.kind === 'work';
      const pos = (isFar ? far.shift() : near.shift()) || (isFar ? near.shift() : far.shift());
      if (pos) spots.push({ key: k, kind: b.kind, label: b.place || (KINDS[b.kind] || KINDS.etc).label, look: lookOf(b.place), pos });
    };
    places.forEach(p => add({ kind: p.kind || 'work', place: p.name }));
    rows.forEach(r => add(r.cur));
    rows.forEach(r => add(r.next));
    const spotOf = b => spots.find(x => x.key === keyOf(b)) || spots[0];

    // 길: 우리집에서 각 건물로
    const P = ([x, y]) => [x * 4, y * 3];
    const paths = spots.slice(1).map(sp => { const [x1, y1] = P(HOME), [x2, y2] = P(sp.pos); const mx = (x1 + x2) / 2 + (y2 - y1) * .15, my = (y1 + y2) / 2 - (x2 - x1) * .08;
      return `<path d="M${x1} ${y1 + 4} Q${mx} ${my} ${x2} ${y2 + 4}" class="path-o"/><path d="M${x1} ${y1 + 4} Q${mx} ${my} ${x2} ${y2 + 4}" class="path-i"/>`; }).join('');
    const bg = `<svg class="map-bg" viewBox="0 0 400 300" preserveAspectRatio="none">
      <defs><pattern id="gr" width="40" height="30" patternUnits="userSpaceOnUse"><rect width="40" height="30" fill="#9edb7e"/><rect width="20" height="15" fill="#97d677"/><rect x="20" y="15" width="20" height="15" fill="#97d677"/></pattern></defs>
      <rect width="400" height="300" fill="url(#gr)"/>
      <path d="M0 0 H400 V18 Q300 30 200 20 Q100 10 0 24 Z" fill="#7cc261" opacity=".5"/>
      <ellipse cx="200" cy="278" rx="34" ry="13" fill="#8fd3f5" stroke="#7a5c45" stroke-width="2.5"/><ellipse cx="192" cy="274" rx="11" ry="3" fill="#fff" opacity=".6"/>
      ${paths}
    </svg>`;
    const deco = [[24, 14, .8], [50, 12, .9], [76, 14, .8], [5, 97, .9], [96, 97, .9], [37, 92, .7], [63, 92, .7]]
      .map(([x, y, s]) => `<div class="m-tree" style="left:${x}%;top:${y}%;--s:${s}">${tree(0, 1, night)}</div>`).join('')
      + [[30, 56], [70, 70], [12, 74], [88, 26], [42, 92], [58, 34], [26, 26], [74, 92]].map(([x, y], i) => `<i class="flw" style="left:${x}%;top:${y}%;--fc:${['#ff8fab', '#ffd43b', '#ffffff', '#b197fc'][i % 4]}"></i>`).join('');
    const blds = spots.map(sp => `<div class="m-bld ${sp.look && sp.look !== 'math' ? 'big' : ''} ${sp.kind}" style="left:${sp.pos[0]}%;top:${sp.pos[1]}%">
        ${building(sp.kind, sp.look, night)}<div class="plank"><span>${sp.label}</span></div></div>`).join('');

    // 사람: 건물 앞에 나란히, 이동 중이면 길 위에
    const talk = r => r.cur ? (r.cur.kind === 'move' ? `${r.next ? (r.next.place || KINDS[r.next.kind]?.label) + '로' : '집으로'} 가는 중` : `${r.cur.place || KINDS[r.cur.kind]?.label}${r.cur.noEnd ? '' : ` ~${r.cur.end}`}`)
      : r.next ? `${r.next.start}에 ${r.next.place || KINDS[r.next.kind]?.label}` : '쉬는 중';
    const groups = {}, counts = {};
    rows.forEach(r => { if (r.cur?.kind !== 'move') { const k = spotOf(r.cur).key; counts[k] = (counts[k] || 0) + 1; } });
    const people = rows.map(r => {
      let x, y, walking = false;
      if (r.cur?.kind === 'move') {
        const a = spotOf(r.prev).pos, b = spotOf(r.next).pos;
        const f = Math.max(0, Math.min(1, (nowMin - toMin(r.cur.start)) / Math.max(1, toMin(r.cur.end) - toMin(r.cur.start))));
        x = a[0] + (b[0] - a[0]) * f; y = a[1] + (b[1] - a[1]) * f + 6; walking = true;
      } else {
        const sp = spotOf(r.cur); const g = (groups[sp.key] = (groups[sp.key] || 0) + 1) - 1;
        const n = counts[sp.key] || 1, gap = 14; // 같은 곳 사람들을 가운데 기준으로 고르게 펼치기
        x = Math.max(8, Math.min(92, sp.pos[0] + (g - (n - 1) / 2) * gap)); y = Math.min(97, sp.pos[1] + 18 + (g % 2) * 2);
      }
      return `<div class="m-fig" style="left:${x}%;top:${y}%;z-index:${Math.round(y)}"><div class="talk"><span class="tag" style="--mc:${r.color}">${r.name}</span>${talk(r)}</div>${villager(r.id, r.color, walking)}</div>`;
    }).join('');
    const body = tt.moon
      ? '<svg class="sun" viewBox="0 0 40 40"><circle cx="20" cy="20" r="13" fill="#fff6c7"/><circle cx="26" cy="15" r="11" fill="#33366e"/></svg>'
      : '<svg class="sun" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#ffe28a" opacity=".35"/><circle cx="20" cy="20" r="12" fill="#ffd25e"/></svg>';
    return `<div class="tmap ${tt.cls}">${bg}${deco}${blds}${people}<div class="m-tint"></div>${body}</div>`;
  }

  return { KINDS, town, toMin, villager };
})();
