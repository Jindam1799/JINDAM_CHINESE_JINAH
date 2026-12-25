/* 덩이 디자인을 세 게임에 넣기:  node tools/deongi/build.js <게임 폴더들이 있는 곳>   (playwright 필요)
   - 테트리스 · 블록퍼즐: index.html 의 <!-- 덩이 시작 --> ~ <!-- 덩이 끝 --> 사이 그림을 새로 씀
   - 배경 산수(deongi-bg.svg)와 앱 아이콘, 오락실 카드 아이콘(icons/)도 함께 만듦
   진담점프의 달리는 덩이는 scripts.js 의 drawDeongi (캔버스)라 여기서 만들지 않음 */
const fs = require('fs'), path = require('path');
const { deongi, svg } = require('./deongi.js');
const ROOT = process.argv[2] || path.resolve(__dirname, '../../..'), G = (g, f) => path.join(ROOT, g, f);

/* ---------- 배경: 구이린 산, 탑, 대나무, 새싹 ---------- */
function scene(C) {
  const st = C.ink ? `stroke="${C.ink}" stroke-width="${C.sw}" stroke-linejoin="round" stroke-linecap="round"` : '';
  const peak = (x, y, w, h, f, hl) => `<path d="M${x - w / 2} ${y}C${x - w * .42} ${y - h * .55} ${x - w * .3} ${y - h} ${x} ${y - h}C${x + w * .28} ${y - h} ${x + w * .4} ${y - h * .5} ${x + w / 2} ${y}Z" fill="${f}" ${st}/>` + (hl ? `<path d="M${x - w * .2} ${y - h * .78}q${w * .07} ${-h * .12} ${w * .17} ${-h * .13}" stroke="${hl}" stroke-width="7" stroke-linecap="round" fill="none"/>` : '');
  const pagoda = (x, y, k) => { let s = ''; for (let i = 0; i < 3; i++) { const w = 62 - i * 14, yy = y - i * 34; s += `<rect x="${x - w * .32}" y="${yy - 22}" width="${w * .64}" height="22" fill="${C.wall}" ${st}/><rect x="${x - 4}" y="${yy - 16}" width="8" height="16" rx="4" fill="${C.door}"/><path d="M${x - w / 2 - 6} ${yy - 20}q10 -3 ${w * .3} -14h${w * .4 + 12 - 12}q${w * .1} 11 ${w * .3 + 0} 14z" fill="${C.roof}" ${st}/>`; } return `<g transform="translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})">${s}<path d="M${x} ${y - 102}v-16" ${st || `stroke="${C.roof}" stroke-width="5"`}/><circle cx="${x}" cy="${y - 120}" r="5" fill="${C.gold}" ${st}/></g>`; };
  const bamboo = (x, y, h, f, lf) => { let s = `<path d="M${x} ${y}V${y - h}" stroke="${C.ink || f}" stroke-width="${C.ink ? 14 : 10}" stroke-linecap="round"/><path d="M${x} ${y}V${y - h}" stroke="${f}" stroke-width="${C.ink ? 8 : 10}" stroke-linecap="round"/>`; for (let i = 1; i * 34 < h; i++) s += `<path d="M${x - 5} ${y - i * 34}h10" stroke="${C.ink || C.node}" stroke-width="2.500"/>`; [[.95, 1], [.8, -1], [.62, 1], [.45, -1]].forEach(([k, d]) => { s += `<path d="M${x} ${y - h * k}q${d * 18} -16 ${d * 40} -6q${d * -16} 14 ${d * -40} 6z" fill="${lf}" ${st}/>`; }); return s; };
  const sp = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0V-16" ${st || `stroke="${C.leaf2}" stroke-width="4" stroke-linecap="round"`}/><path d="M0 -12C-13 -11 -20 -19 -21 -30C-8 -31 0 -24 0 -12Z" fill="${C.leaf}" ${st}/><path d="M0 -14C12 -13 20 -20 22 -32C9 -33 0 -26 0 -14Z" fill="${C.leaf2}" ${st}/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" fill="none">
<g opacity="${C.farO}">${peak(110, 330, 170, 200, C.far)}${peak(270, 330, 140, 250, C.far)}${peak(520, 330, 150, 230, C.far)}${peak(690, 330, 190, 270, C.far)}</g>
${peak(190, 350, 170, 170, C.mid, C.hl)}${peak(385, 350, 150, 130, C.mid, C.hl)}${peak(610, 350, 180, 190, C.mid, C.hl)}
${pagoda(480, 318, 1)}
<path d="M-10 310Q130 280 300 314T600 306T810 310V430H-10Z" fill="${C.hill}" ${st}/>
<path d="M-10 372Q180 344 420 376T810 372V430H-10Z" fill="${C.front}" ${st}/>
${bamboo(236, 372, 180, C.bam, C.leaf)}${bamboo(262, 376, 128, C.bam, C.leaf2)}${bamboo(566, 366, 200, C.bam, C.leaf2)}${bamboo(594, 368, 140, C.bam, C.leaf)}
${sp(330, 392, 1)}${sp(430, 398, 1.25)}${sp(520, 388, .9)}${sp(120, 384, 1.1)}${sp(690, 384, 1.1)}
</svg>`;
}
const BG = {
  tetris: { ink: '#2B2A4C', sw: 4, far: '#A9DCF7', farO: .75, mid: '#7CC9C0', hl: '#CFF3EC', hill: '#8FD694', front: '#5FC27A', wall: '#FFF6DF', door: '#7A4A3A', roof: '#FF6B6B', gold: '#FFD23F', bam: '#8EDB7C', leaf: '#4DBE72', leaf2: '#7ED957' },
  puzzle: { far: '#DCD5F7', farO: .7, mid: '#CFE3F5', hl: '#FFFFFF', hill: '#D3EFD9', front: '#BCE6C8', wall: '#FFF9EF', door: '#E8B79A', roof: '#FFB0BC', gold: '#FFD98A', bam: '#B5E0B0', node: '#9ACF9A', leaf: '#A5DDAA', leaf2: '#C2E9AE' },
  jump: { far: '#CBD9FA', farO: .8, mid: '#BFE0F4', hl: '#FFFFFF', hill: '#CDEEDB', front: '#AEE3C6', wall: '#FFFFFF', door: '#F0A9C0', roof: '#FFA9C6', gold: '#FFE08A', bam: '#A9DFB4', node: '#8CCF9C', leaf: '#96DBA6', leaf2: '#B9E89C' },
};
const inlineBG = (k) => scene(BG[k]).replace('<svg ', '<svg x="0" y="0" width="512" height="512" ').replace('viewBox="0 0 800 420"', 'viewBox="200 0 400 420"');

/* ---------- 화면 속 그림 바꾸기 ---------- */
function put(file, html) {
  let s = fs.readFileSync(file, 'utf8');
  const re = /<!-- 덩이 시작[^>]*-->[\s\S]*?<!-- 덩이 끝 -->/;
  if (!re.test(s)) throw new Error('덩이 자리가 없어요: ' + file);
  fs.writeFileSync(file, s.replace(re, `<!-- 덩이 시작 (오락실 저장소 tools/deongi/build.js 로 만듦) -->\n        ${html}\n        <!-- 덩이 끝 -->`));
}
const sym = (id, vb, o) => `<symbol id="${id}" viewBox="${vb}">${deongi(o).replace(/\n/g, '')}</symbol>`;
put(G('jindam_tetris_new', 'index.html'), [sym('deongi', '30 82 120 120', { style: 'tetris' }), sym('deongi-full', '30 80 120 136', { style: 'tetris', limbs: 'wave' }), sym('deongi-cheer', '30 80 120 136', { style: 'tetris', limbs: 'up', mood: 'happy' })].join('\n        '));
put(G('jindam_block_puzzle', 'index.html'), [sym('m-deongi', '34 90 112 110', { style: 'puzzle' }), sym('m-deongi-happy', '34 90 112 110', { style: 'puzzle', mood: 'happy' }), sym('m-deongi-sad', '34 90 112 110', { style: 'puzzle', mood: 'sad' }), sym('m-deongi-cheer', '30 86 120 130', { style: 'puzzle', mood: 'happy', limbs: 'up' })].join('\n        '));
fs.writeFileSync(G('jindam_tetris_new', 'deongi-bg.svg'), scene(BG.tetris));
fs.writeFileSync(G('jindam_block_puzzle', 'deongi-bg.svg'), scene(BG.puzzle));
fs.writeFileSync(G('jindam_jump', 'deongi-bg.svg'), scene(BG.jump));

/* ---------- 아이콘 ---------- */
const at = (x, y, w, o) => `<svg x="${x}" y="${y}" width="${w}" height="${w * 144 / 112}" viewBox="34 72 112 144">${deongi(o)}</svg>`;
const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity=".92"><rect y="20" width="120" height="36" rx="18"/><circle cx="40" cy="22" r="26"/><circle cx="78" cy="26" r="20"/></g>`;
const blk = (x, y, s, f, ink, sw) => `<g transform="translate(${x} ${y})"><rect width="${s}" height="${s}" rx="${s * .22}" fill="${f}"${ink ? ` stroke="${ink}" stroke-width="${sw}"` : ''}/><rect x="${s * .18}" y="${s * .15}" width="${s * .34}" height="${s * .15}" rx="${s * .07}" fill="#fff" opacity=".75"/></g>`;
const label = fs.readFileSync(G('jindam_jump', 'icon.svg'), 'utf8').match(/<!-- 진담중국어 이름표 -->\s*<rect[^>]*>\s*<path[^>]*>/)[0];
const wrap = (a, b, inner, r = 112) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><clipPath id="r"><rect width="512" height="512" rx="${r}"/></clipPath></defs><g clip-path="url(#r)"><rect width="512" height="512" fill="url(#bg)"/>${inner}</g></svg>`;
const I = '#2B2A4C';
const ICON = {
  tetris: (r) => wrap('#6cc4ff', '#c9edff', cloud(20, 50, .8) + cloud(390, 110, .7) + inlineBG('tetris') + [[40, 410, '#FF6B81'], [126, 410, '#FF6B81'], [126, 324, '#FF6B81'], [300, 410, '#3DDC97'], [386, 410, '#9B7BFF'], [386, 324, '#9B7BFF'], [212, 410, '#FFD23F']].map(([x, y, f]) => blk(x, y, 84, f, I, 9)).join('') + at(108, 20, 296, { style: 'tetris', limbs: 'up', mood: 'happy' }), r),
  puzzle: (r) => wrap('#FFF1D8', '#FFDCE8', inlineBG('puzzle') + [[36, 372, '#FF9FB6'], [148, 372, '#FFD36B'], [260, 372, '#8FD6F5'], [372, 372, '#B9A5F7'], [36, 260, '#8EDFB4'], [372, 260, '#FFB98A']].map(([x, y, f]) => blk(x, y, 104, f)).join('') + at(112, 24, 288, { style: 'puzzle', limbs: 'down', mood: 'happy' }), r),
  jump: (r) => wrap('#c9e9ff', '#ffd9ea', cloud(40, 70, .9) + cloud(380, 40, .75) + inlineBG('jump') + `<rect x="126" y="372" width="260" height="38" rx="19" fill="#ff9fc0" stroke="#e5749c" stroke-width="8"/><rect x="146" y="379" width="110" height="9" rx="4.500" fill="#fff" opacity=".6"/>` + at(134, 22, 244, { style: 'jump', limbs: 'up', mood: 'happy' }) + `<circle cx="418" cy="250" r="42" fill="#ffe08a" stroke="#f0b94a" stroke-width="8"/><path d="M403 266v-31l28-8v31" stroke="#7a5b1f" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="399" cy="268" r="8.500" fill="#7a5b1f"/><circle cx="427" cy="260" r="8.500" fill="#7a5b1f"/>` + label, r),
};
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(process.env.PW || '/home/claude/.npm-global/lib/node_modules/playwright')); }
  const b = await chromium.launch(), p = await b.newPage();
  const shot = async (html, size, file, alpha = true) => { await p.setViewportSize({ width: size, height: size }); await p.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}svg svg{width:auto;height:auto}</style>` + html); await p.screenshot({ path: file, omitBackground: alpha }); };
  fs.writeFileSync(G('jindam_tetris_new', 'icon/icon.svg'), ICON.tetris());
  fs.writeFileSync(G('jindam_jump', 'icon.svg'), ICON.jump());
  const J = [['tetris', 'jindam_tetris_new', { 'icon/icon-192.png': 192, 'icon/icon-512.png': 512 }], ['puzzle', 'jindam_block_puzzle', { 'icons/icon-192.png': 192, 'icons/icon-512.png': 512, 'icons/favicon-32.png': 32 }], ['jump', 'jindam_jump', { 'icon-192.png': 192, 'icon-512.png': 512 }]];
  for (const [k, g, f] of J) { for (const n in f) await shot(ICON[k](), f[n], G(g, n)); await shot(ICON[k](k === 'jump' ? 112 : 112), 192, path.resolve(__dirname, '../../icons', k + '.png')); }
  await shot(ICON.puzzle(0), 180, G('jindam_block_puzzle', 'icons/apple-touch-icon.png'), false); await shot(ICON.jump(0), 180, G('jindam_jump', 'apple-touch-icon.png'), false);
  await shot(`<div style="width:512px;height:512px;background:#FFE7E2">${ICON.puzzle(0).replace('width="512" height="512"', 'width="410" height="410" style="width:410px;height:410px;position:absolute;left:51px;top:51px"')}</div>`, 512, G('jindam_block_puzzle', 'icons/icon-maskable-512.png'), false);
  await b.close(); console.log('덩이 디자인을 넣었어요');
})();
