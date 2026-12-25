/* 덩이(콧수염 씨앗)를 게임 그림체에 맞춰 그리는 도구 (진담 테트리스 · 블록퍼즐 · 진담점프)
   얼굴·콧수염·호랑이 모자는 오목(jindam_omok/art/art.js)의 덩이와 같은 모양이고, 테두리와 색만 게임마다 다름
   deongi({ink, sw, body, light, dark, hat:'block'|'tiger'|'sprout', mood, limbs}) → SVG 조각 (좌표 45 88 90 116, 가운데 x=90) */
'use strict';
const STYLES = {
  tetris: { ink: '#2B2A4C', sw: 4.2, body: '#D9A066', light: '#F2C791', dark: '#B67B43', stache: '#5A3425', cheek: '#FF9EB5', hat: 'block' },          // 굵은 남색 테두리 스티커
  puzzle: { ink: '#3A3352', sw: 2.8, body: '#EFC08C', light: '#FFE0B8', dark: '#DDA268', stache: '#6B4636', cheek: '#FF9FB6', hat: 'tiger', red: '#FF7D8A', gold: '#FFD36B', cream: '#FFF8E8' }, // 말랑한 파스텔
  jump: { ink: '#7A5233', sw: 3, body: '#F0C48E', light: '#FFE3BD', dark: '#DDA268', stache: '#6B4636', cheek: '#FF9FBF', hat: 'sprout' },                  // 폴짝 뛰는 새싹
  flat: { ink: '#4A2A2A', sw: 3, body: '#E9B982', light: '#FFDFB4', dark: '#CF9560', stache: '#5C3A2C', cheek: '#FF9A9A', red: '#E0524E', gold: '#F6C64B', cream: '#FFF8E8' }, // 그 밖의 게임 기본
};
function deongi(o) {
  const S = o.style ? { ...STYLES[o.style], ...o } : o, { ink, sw } = S, st = `stroke="${ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
  const seed = 'M90 104C71 112 54 134 54 158C54 183 70 196 90 196C110 196 126 183 126 158C126 134 109 112 90 104Z';
  const id = 'c' + Math.random().toString(36).slice(2, 7);
  let s = S.prop === 'barbell' ? PROPS.barbell(S, st) : '';
  if (S.limbs) {
    const up = S.limbs === 'up', L = `stroke="${ink}" stroke-linecap="round" fill="none"`, a = up ? 'M58 158L42 140M122 158L138 140' : S.limbs === 'wave' ? 'M58 162L45 174M122 158L139 139' : 'M58 162L45 174M122 162L135 174';
    const f = up ? 'M76 192L68 206M104 192L113 205' : 'M76 192L75 206M104 192L105 206';
    s += `<path d="${a}${f}" ${L} stroke-width="${sw * 2 + 6}"/><path d="${a}${f}" ${L} style="stroke:${S.dark}" stroke-width="7"/>`;
    s += up ? `<ellipse cx="65" cy="208" rx="8" ry="5" fill="${S.dark}" ${st}/><ellipse cx="116" cy="207" rx="8" ry="5" fill="${S.dark}" ${st}/>` : `<ellipse cx="72" cy="207" rx="9" ry="5" fill="${S.dark}" ${st}/><ellipse cx="108" cy="207" rx="9" ry="5" fill="${S.dark}" ${st}/>`;
  }
  if (S.hat === 'sprout') s += sprout(S, st);
  s += `<path d="${seed}" fill="${S.body}" ${st}/>`;
  s += `<path d="M112 128Q124 146 121 164Q117 188 92 193Q108 176 112 156Q115 142 112 128Z" fill="${S.dark}" opacity=".45"/><path d="M80 116C67 126 60 142 61 157Q66 134 86 119Z" fill="${S.light}"/>`;
  s += face(S);
  if (S.hat === 'tiger') s += tiger(S, st);
  if (S.hat === 'block') s += `<g transform="rotate(-8 90 104)"><rect x="75" y="86" width="30" height="25" rx="6" fill="#FFD23F" ${st}/><rect x="80" y="91" width="11" height="5" rx="2.5" fill="#fff" opacity=".85"/></g>`;
  if (HATS[S.hat]) s += HATS[S.hat](S, st);
  if (S.prop && S.prop !== 'barbell') s += PROPS[S.prop](S, st);
  return s;
}
const HATS = {
  // 선비 모자(한자 쓰는 덩이)
  scholar: (S, st) => `<path d="M58 131Q40 121 28 126Q31 137 60 138ZM122 131Q140 121 152 126Q149 137 120 138Z" fill="#3B3550" ${st}/><path d="M64 118Q62 92 90 90Q118 92 116 118Z" fill="#3B3550" ${st}/><path d="M56 137Q56 114 90 113Q124 114 124 137Q90 126 56 137Z" fill="#4B4468" ${st}/><ellipse cx="90" cy="120" rx="6.5" ry="5" fill="#8FD6B4" ${st}/>`,
  // 탐정 모자
  detective: (S, st) => `<path d="M62 126Q58 98 90 95Q122 98 118 126Z" fill="#B8763F" ${st}/><path d="M90 95V121M74 99Q70 110 71 122M106 99Q110 110 109 122" stroke="#8E5528" stroke-width="2.4" fill="none"/><path d="M62 117Q90 108 118 117V127Q90 119 62 127Z" fill="#8E3B3B" ${st}/><path d="M46 134Q62 121 90 120Q118 121 134 134Q90 128 46 134Z" fill="#A5652F" ${st}/><path d="M84 95Q90 87 96 95Z" fill="${S.red}" ${st}/>`,
  // 머리띠
  band: (S, st) => `<path d="M118 132L136 124L133 135L140 142L121 140Z" fill="${S.red}" ${st}/><path d="M59 133Q90 124 121 133V142Q90 133 59 142Z" fill="${S.red}" ${st}/><circle cx="90" cy="133.500" r="5" fill="${S.cream}" ${st}/>`,
  // 장군 투구
  general: (S, st) => `<path d="M87 104Q78 84 96 72Q94 84 112 82Q100 92 94 104Z" fill="${S.red}" ${st}/><path d="M56 142Q54 104 90 100Q126 104 124 142L114 136Q90 126 66 136Z" fill="#9AA3B2" ${st}/><path d="M56 142Q52 158 58 168L66 160V136ZM124 142Q128 158 122 168L114 160V136Z" fill="#7E8798" ${st}/><path d="M62 128Q90 112 118 128V137Q90 122 62 137Z" fill="${S.gold}" ${st}/><path d="M90 113L98 122L90 131L82 122Z" fill="${S.red}" ${st}/>`,
};
const PROPS = {
  brush: (S, st) => `<g transform="translate(146 134) rotate(20)"><rect x="-4" y="-44" width="8" height="42" rx="3" fill="#C98A4B" ${st}/><rect x="-6" y="-6" width="12" height="8" rx="2" fill="${S.gold}" ${st}/><path d="M-6 2Q-8 14 0 24Q8 14 6 2Z" fill="#3B3550" ${st}/></g>`,
  lens: (S, st) => `<g transform="translate(144 132)"><path d="M-6 10L-16 26" stroke="${S.ink}" stroke-width="10" stroke-linecap="round"/><path d="M-6 10L-16 26" stroke="#C98A4B" stroke-width="5" stroke-linecap="round"/><circle cx="2" cy="-4" r="15" fill="#CDEBFA" fill-opacity=".9" ${st}/><path d="M-6 -8Q-3 -14 3 -14" stroke="#fff" stroke-width="3.500" fill="none" stroke-linecap="round"/></g>`,
  barbell: (S, st) => `<path d="M22 138H158" stroke="${S.ink}" stroke-width="9" stroke-linecap="round"/><path d="M22 138H158" stroke="#B9C0C9" stroke-width="4" stroke-linecap="round"/>` + [[30, 1], [150, 1]].map(([x]) => `<rect x="${x - 11}" y="116" width="22" height="44" rx="7" fill="#315E48" ${st}/>`).join('') + `<circle cx="43" cy="139" r="6" fill="${S.dark}" ${st}/><circle cx="137" cy="139" r="6" fill="${S.dark}" ${st}/>`,
  flag: (S, st) => `<path d="M140 156V84" stroke="${S.ink}" stroke-width="7" stroke-linecap="round"/><path d="M140 156V84" stroke="#C98A4B" stroke-width="3" stroke-linecap="round"/><path d="M142 86H172L164 98L172 110H142Z" fill="${S.red}" ${st}/>`,
};
function sprout(S, st) {
  return `<path d="M90 108Q89 98 91 90" fill="none" ${st}/><path d="M91 94C80 95 73 88 72 78C84 77 91 83 91 94Z" fill="#8ED77F" ${st}/><path d="M91 92C101 93 109 87 111 77C99 75 91 81 91 92Z" fill="#6CC46A" ${st}/>`;
}
function face(S) {
  const E = S.ink === '#7A5233' ? '#4A3040' : S.ink, m = S.mood || 'normal';
  const stache = `<g transform="translate(13.5 25.5) scale(.85)"><path d="M90 156C84 152 75 152 68 156C63.5 159 59 159 56.6 154C54.3 160 59 166 68 165C76 164 84 162 90 161ZM90 156C96 152 105 152 112 156C116.5 159 121 159 123.4 154C125.7 160 121 166 112 165C104 164 96 162 90 161Z" fill="${S.stache}" stroke="${S.stache}" stroke-width="2" stroke-linejoin="round"/></g>`;
  const cheeks = `<ellipse cx="67" cy="169" rx="5.5" ry="3.6" fill="${S.cheek}" opacity=".9"/><ellipse cx="113" cy="169" rx="5.500" ry="3.600" fill="${S.cheek}" opacity=".9"/>`;
  const dots = '<circle cx="78" cy="149" r="4.6" fill="E"/><circle cx="102" cy="149" r="4.6" fill="E"/><circle cx="79.6" cy="147.4" r="1.6" fill="#fff"/><circle cx="103.600" cy="147.400" r="1.600" fill="#fff"/>'.replace(/"E"/g, `"${E}"`);
  const F = {
    normal: dots + cheeks + `<path d="M84 170Q90 176 96 170" stroke="${E}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` + stache,
    happy: `<path d="M72 151q6-9 12 0M96 151q6-9 12 0" fill="none" stroke="${E}" stroke-width="3.2" stroke-linecap="round"/>` + cheeks + `<path d="M81 166q9 3 18 0q-1 15-9 15t-9-15" fill="#C8505A" stroke="${E}" stroke-width="2" stroke-linejoin="round"/><path d="M85.500 176q4.500-4.500 9 0q-2 4-4.500 4t-4.500-4" fill="#FFB0B0"/>` + stache,
    sad: `<path d="M73 144l8 4-8 4M107 144l-8 4 8 4" stroke="${E}" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + stache + `<path d="M84 177q6-6 12 0" stroke="${E}" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M113 158q6 8 0 11q-6-3 0-11" fill="#7FC8FF"/>`,
  };
  return F[m];
}
function tiger(S, st) {
  const r = S.red, g = S.gold, k = S.ink, q = (w) => `stroke="${k}" stroke-width="${w}" stroke-linecap="round" fill="none"`;
  return `<g transform="translate(-9.500 -26) scale(1.1)"><path d="M65 128C58 110 74 104 81 116ZM116 128C123 110 107 104 100 116Z" fill="${r}" ${st}/><path d="M69 123C66 115 73 112 77 117ZM112 123C115 115 108 112 104 117Z" fill="${g}"/>
<path d="M58 148C56 122 74 111 90.500 111C107 111 125 122 123 148C110 141 71 141 58 148Z" fill="${r}" ${st}/>
<path d="M85.500 117h10M86.500 121h8M85 125h11M90.500 117v8" ${q(2)}/>
<ellipse cx="75" cy="129.500" rx="6.500" ry="6" fill="#fff"/><ellipse cx="106" cy="129.500" rx="6.500" ry="6" fill="#fff"/><circle cx="76" cy="130" r="3.300" fill="${k}"/><circle cx="105" cy="130" r="3.300" fill="${k}"/><circle cx="77" cy="128.800" r="1.100" fill="#fff"/><circle cx="106" cy="128.800" r="1.100" fill="#fff"/>
<path d="M86.500 130h8l-4 4.500z" fill="${g}"/><path d="M90.500 134.500Q87 138 84 135.500M90.500 134.500Q94 138 97 135.500" ${q(1.6)}/>
${fur(S)}</g>`;
}
// 모자 아래 하얀 털
function fur(S) {
  const c = [...Array(9)].map((_, i) => [57 + i * 8.375, 148.5 - Math.sin((i / 8) * Math.PI) * 4.5]), ring = (r, f) => c.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${f}"/>`).join('');
  return ring(6 + S.sw * .8, S.ink) + ring(6, S.cream);
}
const box = { tetris: '45 82 90 120', puzzle: '40 88 100 112', jump: '34 72 112 144' };
const svg = (vb, b, w) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}"${w ? ` width="${w}"` : ''}>${b}</svg>`;
module.exports = { deongi, svg, box, STYLES };
