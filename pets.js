// 독서 친구(오리지널 캐릭터) — 읽은 분량이 쌓이면 7단계로 자라요.
window.PETS = (() => {
  const KINDS = {
    star:  { name: '반짝이', color: '#FFC53D', dark: '#E09A00', desc: '별에서 온 친구' },
    drop:  { name: '퐁당이', color: '#4FB3FF', dark: '#1E86D6', desc: '물방울 친구' },
    leaf:  { name: '새록이', color: '#5CD07A', dark: '#2F9E4E', desc: '숲속 새싹 친구' },
    flame: { name: '화르르', color: '#FF7A6B', dark: '#D94B3B', desc: '따뜻한 불꽃 친구' },
  };
  const STAGES = [
    { min: 0,    name: '알' },
    { min: 20,   name: '톡톡 알' },
    { min: 80,   name: '아기' },
    { min: 250,  name: '꼬마' },
    { min: 600,  name: '씩씩이' },
    { min: 1200, name: '날개 단' },
    { min: 2500, name: '전설의' },
  ];
  function stageOf(points) {
    let s = 0;
    STAGES.forEach((st, i) => { if (points >= st.min) s = i; });
    return s;
  }

  function accessory(kind, x, y, sc, c, d) {
    const t = `translate(${x} ${y}) scale(${sc})`;
    if (kind === 'star') return `<g transform="${t}"><line x1="0" y1="0" x2="0" y2="-18" stroke="${d}" stroke-width="3" stroke-linecap="round"/><path d="M0 -34 L4.5 -24 L15 -23 L7 -16 L9.5 -6 L0 -11.5 L-9.5 -6 L-7 -16 L-15 -23 L-4.5 -24Z" fill="#FFE066" stroke="${d}" stroke-width="2" stroke-linejoin="round"/></g>`;
    if (kind === 'drop') return `<g transform="${t}"><path d="M0 -30 C 8 -18 12 -12 12 -6 A12 12 0 0 1 -12 -6 C -12 -12 -8 -18 0 -30Z" fill="#BDE6FF" stroke="${d}" stroke-width="2.5"/><circle cx="-4" cy="-9" r="2.5" fill="#fff"/></g>`;
    if (kind === 'leaf') return `<g transform="${t}"><path d="M0 0 C0 -10 0 -14 0 -16" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M0 -14 C -16 -30 -26 -14 -24 -8 C -14 -6 -4 -8 0 -14Z" fill="#8BE39F" stroke="${d}" stroke-width="2"/><path d="M0 -14 C 14 -32 26 -18 24 -10 C 14 -8 4 -10 0 -14Z" fill="#8BE39F" stroke="${d}" stroke-width="2"/></g>`;
    return `<g transform="${t}"><path d="M0 -32 C 10 -20 14 -14 10 -4 C 8 2 -8 2 -10 -4 C -14 -14 -6 -18 -4 -24 C -2 -18 2 -18 0 -32Z" fill="#FFB36B" stroke="${d}" stroke-width="2.5" stroke-linejoin="round"/><path d="M0 -16 C 4 -10 5 -6 3 -3 C 1 -1 -2 -1 -3 -3 C -4 -7 -1 -10 0 -16Z" fill="#FFE29A"/></g>`;
  }

  function face(cx, cy, s, happy) {
    const e = 6 * s, gap = 15 * s;
    return `
      <circle cx="${cx - gap}" cy="${cy}" r="${e}" fill="#2B2A33"/><circle cx="${cx + gap}" cy="${cy}" r="${e}" fill="#2B2A33"/>
      <circle cx="${cx - gap + 2 * s}" cy="${cy - 2.4 * s}" r="${2.2 * s}" fill="#fff"/><circle cx="${cx + gap + 2 * s}" cy="${cy - 2.4 * s}" r="${2.2 * s}" fill="#fff"/>
      <ellipse cx="${cx - gap - 6 * s}" cy="${cy + 10 * s}" rx="${6 * s}" ry="${3.5 * s}" fill="#FF8FA3" opacity=".55"/>
      <ellipse cx="${cx + gap + 6 * s}" cy="${cy + 10 * s}" rx="${6 * s}" ry="${3.5 * s}" fill="#FF8FA3" opacity=".55"/>
      ${happy
        ? `<path d="M${cx - 7 * s} ${cy + 8 * s} Q ${cx} ${cy + 17 * s} ${cx + 7 * s} ${cy + 8 * s}" fill="#2B2A33"/>`
        : `<path d="M${cx - 5 * s} ${cy + 9 * s} Q ${cx} ${cy + 13 * s} ${cx + 5 * s} ${cy + 9 * s}" stroke="#2B2A33" stroke-width="${2.5 * s}" fill="none" stroke-linecap="round"/>`}`;
  }

  function svg(kind, stage, opts = {}) {
    const k = KINDS[kind] || KINDS.star;
    const c = k.color, d = k.dark;
    const anim = opts.anim === false ? '' : (stage <= 1 ? 'wiggle' : 'bob');
    let g = '';
    const shadow = `<ellipse cx="100" cy="182" rx="${stage < 2 ? 38 : 30 + stage * 4}" ry="8" fill="#000" opacity=".08"/>`;

    if (stage <= 1) {
      g += `<ellipse cx="100" cy="115" rx="50" ry="64" fill="#FFF8EA" stroke="#E8DCC6" stroke-width="4"/>
        <circle cx="80" cy="95" r="9" fill="${c}" opacity=".75"/><circle cx="118" cy="128" r="12" fill="${c}" opacity=".75"/>
        <circle cx="112" cy="82" r="6" fill="${c}" opacity=".75"/><circle cx="84" cy="145" r="7" fill="${c}" opacity=".75"/>`;
      if (stage === 1) g += `<path d="M58 112 L72 102 L82 116 L96 100 L108 116 L122 102 L134 114 L144 108" stroke="#C9B48F" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>
        <circle cx="88" cy="124" r="4" fill="#2B2A33"/><circle cx="112" cy="124" r="4" fill="#2B2A33"/>`;
    } else {
      const r = [0, 0, 36, 44, 50, 54, 58][stage];
      const cy = 182 - r - 6;
      // 날개
      if (stage >= 5) {
        g += `<path d="M${100 - r + 6} ${cy - 4} C ${100 - r - 30} ${cy - 44} ${100 - r - 40} ${cy + 6} ${100 - r - 10} ${cy + 18}Z" fill="#fff" stroke="${d}" stroke-width="3" stroke-linejoin="round"/>
          <path d="M${100 + r - 6} ${cy - 4} C ${100 + r + 30} ${cy - 44} ${100 + r + 40} ${cy + 6} ${100 + r + 10} ${cy + 18}Z" fill="#fff" stroke="${d}" stroke-width="3" stroke-linejoin="round"/>`;
      }
      // 발
      if (stage >= 3) g += `<ellipse cx="${100 - r * .45}" cy="${cy + r - 2}" rx="${r * .26}" ry="${r * .16}" fill="${d}"/><ellipse cx="${100 + r * .45}" cy="${cy + r - 2}" rx="${r * .26}" ry="${r * .16}" fill="${d}"/>`;
      // 몸
      g += `<ellipse cx="100" cy="${cy}" rx="${r}" ry="${r * .94}" fill="${c}" stroke="${d}" stroke-width="3.5"/>
        <ellipse cx="100" cy="${cy + r * .32}" rx="${r * .58}" ry="${r * .48}" fill="#fff" opacity=".45"/>
        <ellipse cx="${100 - r * .42}" cy="${cy - r * .5}" rx="${r * .18}" ry="${r * .1}" fill="#fff" opacity=".6" transform="rotate(-30 ${100 - r * .42} ${cy - r * .5})"/>`;
      // 팔
      if (stage >= 4) g += `<ellipse cx="${100 - r + 2}" cy="${cy + 8}" rx="9" ry="14" fill="${c}" stroke="${d}" stroke-width="3" transform="rotate(25 ${100 - r + 2} ${cy + 8})"/>
        <ellipse cx="${100 + r - 2}" cy="${cy + 8}" rx="9" ry="14" fill="${c}" stroke="${d}" stroke-width="3" transform="rotate(-25 ${100 + r - 2} ${cy + 8})"/>`;
      // 아기: 알껍데기
      if (stage === 2) g += `<path d="M58 160 L66 150 L76 160 L86 148 L96 160 L106 148 L116 160 L126 148 L136 158 L142 152 L142 172 Q 100 196 58 172Z" fill="#FFF8EA" stroke="#E8DCC6" stroke-width="3.5" stroke-linejoin="round"/>`;
      // 장식
      if (stage >= 3) g += accessory(kind, 100, cy - r * .9, stage >= 5 ? 1.3 : 1, c, d);
      g += face(100, cy - r * .12, r / 44, stage >= 4);
      // 왕관
      if (stage >= 6) g += `<g transform="translate(${-r * .62} 16) rotate(-24 100 ${cy - r - 14})"><path d="M78 ${cy - r - 4} L82 ${cy - r - 26} L92 ${cy - r - 12} L100 ${cy - r - 30} L108 ${cy - r - 12} L118 ${cy - r - 26} L122 ${cy - r - 4}Z" fill="#FFD43B" stroke="#E09A00" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="100" cy="${cy - r - 14}" r="3.5" fill="#FF6B6B"/></g>
        <path d="M30 60 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#FFE066"/><path d="M166 44 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z" fill="#FFE066"/>
        <path d="M172 120 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFE066"/>`;
    }
    return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${shadow}<g class="${anim}">${g}</g></svg>`;
  }

  return { KINDS, STAGES, stageOf, svg };
})();
