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
<path d="M-10 308H0Q130 280 300 314T600 306Q710 302 800 308H810V430H-10Z" fill="${C.hill}" ${st}/>
<path d="M-10 370H0Q180 344 420 376Q640 398 800 370H810V430H-10Z" fill="${C.front}" ${st}/>
${bamboo(236, 372, 180, C.bam, C.leaf)}${bamboo(262, 376, 128, C.bam, C.leaf2)}${bamboo(566, 366, 200, C.bam, C.leaf2)}${bamboo(594, 368, 140, C.bam, C.leaf)}
${sp(330, 392, 1)}${sp(430, 398, 1.25)}${sp(520, 388, .9)}${sp(120, 384, 1.1)}${sp(690, 384, 1.1)}
</svg>`;
}
const BG = {
  tetris: { ink: '#2B2A4C', sw: 4, far: '#A9DCF7', farO: .75, mid: '#7CC9C0', hl: '#CFF3EC', hill: '#8FD694', front: '#5FC27A', wall: '#FFF6DF', door: '#7A4A3A', roof: '#FF6B6B', gold: '#FFD23F', bam: '#8EDB7C', leaf: '#4DBE72', leaf2: '#7ED957' },
  puzzle: { far: '#DCD5F7', farO: .7, mid: '#CFE3F5', hl: '#FFFFFF', hill: '#D3EFD9', front: '#BCE6C8', wall: '#FFF9EF', door: '#E8B79A', roof: '#FFB0BC', gold: '#FFD98A', bam: '#B5E0B0', node: '#9ACF9A', leaf: '#A5DDAA', leaf2: '#C2E9AE' },
  jump: { far: '#CBD9FA', farO: .8, mid: '#BFE0F4', hl: '#FFFFFF', hill: '#CDEEDB', front: '#AEE3C6', wall: '#FFFFFF', door: '#F0A9C0', roof: '#FFA9C6', gold: '#FFE08A', bam: '#A9DFB4', node: '#8CCF9C', leaf: '#96DBA6', leaf2: '#B9E89C' },
};
Object.assign(BG, {
  rose: { far: '#E93A5F', farO: .8, mid: '#D01740', hl: '#F2708C', hill: '#B80F36', front: '#A00C2E', wall: '#FFE7DC', door: '#C75A5A', roof: '#8E0B2A', gold: '#FFCF5C', bam: '#F0637F', node: '#D93A5C', leaf: '#F58299', leaf2: '#FF9FB1' },
  jade: { far: '#0F8A66', farO: .8, mid: '#056A4D', hl: '#4DB893', hill: '#045A41', front: '#034A36', wall: '#F3FBEF', door: '#5FA98A', roof: '#033D2C', gold: '#FFCF5C', bam: '#2FA47D', node: '#147A59', leaf: '#59C39C', leaf2: '#7FDDB8' },
  forest: { far: '#D5DEC0', farO: .85, mid: '#BFD0A8', hl: '#EEF3DD', hill: '#B3C795', front: '#9DB581', wall: '#FBF5E2', door: '#B98A62', roof: '#C98873', gold: '#E8C978', bam: '#94AD73', node: '#7D985F', leaf: '#8CA96B', leaf2: '#A9C186' },
  red: { far: '#D5483C', farO: .8, mid: '#B92E25', hl: '#EB7A6A', hill: '#A3241D', front: '#8F1C17', wall: '#FFF1DE', door: '#C96A4E', roof: '#7A1511', gold: '#FFD66B', bam: '#E0685A', node: '#C2453A', leaf: '#EE8A78', leaf2: '#F9A894' },
});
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

// 그 밖의 게임: 덩이 그림 파일 하나씩
const art = (g, f, vb, o) => fs.writeFileSync(G(g, f), svg(vb, deongi({ style: 'flat', ...o }).replace(/\n/g, '')));
art('jindam_hanzitalk', 'icons/deongi.svg', '22 76 140 140', { hat: 'scholar', prop: 'brush', limbs: 'wave', mood: 'happy', ink: '#4A1420' });
art('jindam_hanzitalk_hsk4', 'icons/deongi.svg', '22 76 140 140', { hat: 'scholar', prop: 'brush', limbs: 'wave', mood: 'happy', ink: '#0B3B2C' });
art('jindam_hanzi_study_for-students', 'assets/deongi.svg', '22 76 140 140', { hat: 'scholar', prop: 'brush', limbs: 'wave', mood: 'happy', ink: '#4A1712' });
art('threekingdom_new_demo', 'icons/deongi.svg', '34 62 146 154', { hat: 'general', prop: 'flag', limbs: 'wave', ink: '#2A1D16' });
for (const g of ['jindam_forest_student_hsk3.0', 'hsk3.0wordgame_jindam']) {
  art(g, 'assets/deongi.svg', '30 84 120 130', { hat: 'tiger', limbs: 'wave', mood: 'happy', ink: '#5E4630', sw: 2.6, body: '#D9B07C', light: '#F1D3A5', dark: '#BE9160', red: '#D3695B', gold: '#EBC568' });
  art(g, 'assets/deongi-head.svg', '46 88 88 112', { hat: 'tiger', ink: '#5E4630', sw: 2.6, body: '#D9B07C', light: '#F1D3A5', dark: '#BE9160', red: '#D3695B', gold: '#EBC568' });
  fs.writeFileSync(G(g, 'assets/deongi-bg.svg'), scene(BG.forest));
  fs.writeFileSync(G(g, 'assets/deongi-lantern.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 190" fill="none"><path d="M40 0V46M40 126V146" stroke="#8a6a4a" stroke-width="2.500"/><ellipse cx="40" cy="86" rx="34" ry="34" fill="#D3695B" stroke="#7c4a3c" stroke-width="2.500"/><path d="M40 52C22 62 22 110 40 120C58 110 58 62 40 52M40 52V120" stroke="#a94f45" stroke-width="2"/><rect x="24" y="46" width="32" height="9" rx="3" fill="#EBC568" stroke="#7c4a3c" stroke-width="2"/><rect x="24" y="117" width="32" height="9" rx="3" fill="#EBC568" stroke="#7c4a3c" stroke-width="2"/><path d="M32 146V178M40 146V184M48 146V178" stroke="#D3695B" stroke-width="3" stroke-linecap="round"/><path d="M14 76Q18 64 26 60" stroke="#f0b3a4" stroke-width="4" stroke-linecap="round"/></svg>`);
}
fs.writeFileSync(G('jindam_hanzitalk', 'icons/deongi-bg.svg'), scene(BG.rose));
fs.writeFileSync(G('jindam_hanzitalk_hsk4', 'icons/deongi-bg.svg'), scene(BG.jade));
fs.writeFileSync(G('jindam_hanzi_study_for-students', 'assets/deongi-bg.svg'), scene(BG.red));
put(G('jindam_detective_student', 'index.html'), sym('mascot', '36 88 124 124', { style: 'flat', hat: 'detective', prop: 'lens', limbs: 'wave', ink: '#3B3355' }));
for (const [g, ink] of [['jindam_gogeup', '#2A2740'], ['jindam_sucheng_tuk', '#2A2740']]) for (const f of ['src/app.html', 'index.html']) put(G(g, f), `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${sym('deongi', '36 90 108 124', { style: 'flat', hat: 'band', limbs: 'up', mood: 'happy', ink })}</svg>`);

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
  const talk = (ch, c, ink) => (r) => wrap(...(c === 'rose' ? ['#F2446A', '#D3163F'] : c === 'jade' ? ['#12936C', '#04694C'] : ['#DC4B3E', '#B52B22']), inlineBG(c) + `<path d="M74 60H236Q270 60 270 94V178Q270 212 236 212H176L132 250V212H74Q40 212 40 178V94Q40 60 74 60Z" fill="#fff"/><text x="155" y="180" text-anchor="middle" font-family="Noto Sans CJK SC,Noto Sans SC,PingFang SC,sans-serif" font-weight="700" font-size="124" fill="${c === 'rose' ? '#D3163F' : c === 'jade' ? '#04694C' : '#B52B22'}">${ch}</text>` + `<svg x="150" y="150" width="350" height="350" viewBox="22 76 140 140">${deongi({ style: 'flat', hat: 'scholar', prop: 'brush', limbs: 'wave', mood: 'happy', ink })}</svg>`, r);
  const tuk = (a, b2, ink) => (r) => wrap(a, b2, inlineBG('puzzle') + `<svg x="56" y="70" width="400" height="430" viewBox="36 90 108 124">${deongi({ style: 'flat', hat: 'band', limbs: 'up', mood: 'happy', ink })}</svg>`, r);
  Object.assign(ICON, { hanzitalk: talk('字', 'rose', '#4A1420'), hanzitalk4: talk('词', 'jade', '#0B3B2C'), hanzistudy: talk('學', 'red', '#4A1712'), gogeup: tuk('#CFC2FF', '#EDE7FF', '#2A2740'), sucheng: tuk('#FFC3CF', '#FFE9EC', '#2A2740'), detective: (r) => wrap('#FFE2B8', '#FFC98B', inlineBG('puzzle') + `<svg x="48" y="60" width="430" height="430" viewBox="36 88 124 124">${deongi({ style: 'flat', hat: 'detective', prop: 'lens', limbs: 'wave', ink: '#3B3355' })}</svg>`, r) });
  for (const [k, g, f] of [['hanzitalk', 'jindam_hanzitalk', { 'icons/icon-192.png': 192, 'icons/icon-512.png': 512, 'icons/favicon.png': 0 }], ['hanzitalk4', 'jindam_hanzitalk_hsk4', { 'icons/icon-192.png': 192, 'icons/icon-512.png': 512, 'icons/favicon.png': 0 }], ['hanzistudy', 'jindam_hanzi_study_for-students', { 'assets/icon-192.png': 192, 'assets/icon-512.png': 512, 'assets/favicon.png': 0 }], ['gogeup', 'jindam_gogeup', { 'icons/icon-192.png': 192, 'icons/icon-512.png': 512, 'icons/favicon-64.png': 64 }], ['sucheng', 'jindam_sucheng_tuk', { 'icons/icon-192.png': 192, 'icons/icon-512.png': 512, 'icons/favicon-64.png': 64 }], ['detective', 'jindam_detective_student', { 'icons/icon-192.png': 192, 'icons/icon-512.png': 512 }]]) {
    for (const n in f) if (fs.existsSync(G(g, n))) await shot(ICON[k](), f[n] || fs.readFileSync(G(g, n)).readUInt32BE(16), G(g, n));
    for (const n of ['icons/apple-touch-icon.png', 'assets/icon-180.png', 'icons/icon-180.png']) if (fs.existsSync(G(g, n))) await shot(ICON[k](0), 180, G(g, n), false);
    for (const n of ['icons/icon-maskable-512.png', 'assets/icon-maskable-512.png']) if (fs.existsSync(G(g, n))) await shot(ICON[k](0).replace('viewBox="0 0 512 512"', 'viewBox="-46 -46 604 604"').replace(/<g clip-path[^>]*>/, '<rect x="-46" y="-46" width="604" height="604" fill="url(#bg)"/><g>'), 512, G(g, n), false);
    await shot(ICON[k](), 192, path.resolve(__dirname, '../../icons', k + '.png'));
  }
  // 덩어리 숲 2판: 숲 산수 앞의 호랑이 모자 덩이 + 큰 새싹 잎 (체험판은 아래에 이름표)
  const leaf2 = `<g stroke="#2F5A3C" stroke-width="7" stroke-linejoin="round"><path d="M256 500C180 500 92 470 58 386C150 366 236 410 256 500Z" fill="#9BCB66"/><path d="M256 500C332 500 420 470 454 386C362 366 276 410 256 500Z" fill="#7FB653"/></g><path d="M244 482Q190 424 108 402M268 482Q322 424 404 402" stroke="#2F5A3C" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>`;
  const forest = (free) => (r) => wrap('#F6EFC9', '#CFE0AE', inlineBG('forest') + `<text x="256" y="92" text-anchor="middle" font-family="Noto Sans CJK KR,Noto Sans KR,sans-serif" font-weight="900" font-size="74" letter-spacing="-2" fill="#2F5A3C" stroke="#FFFBEA" stroke-width="14" paint-order="stroke" stroke-linejoin="round">진담중국어</text>` + `<svg x="96" y="104" width="320" height="347" viewBox="30 84 120 130">${deongi({ style: 'flat', hat: 'tiger', limbs: 'up', mood: 'happy', ink: '#4A3423', sw: 3, body: '#DDAF75', light: '#F6D9A9', dark: '#BE9160', red: '#DC5B4E', gold: '#F2C14E' })}</svg>` + leaf2 + (free ? `<rect x="156" y="418" width="200" height="76" rx="38" fill="#E8733C" stroke="#FFFBEA" stroke-width="8"/><text x="256" y="473" text-anchor="middle" font-family="Noto Sans CJK KR,Noto Sans KR,sans-serif" font-weight="700" font-size="48" fill="#fff">체험판</text>` : ''), r);
  for (const [g, free] of [['jindam_forest_student_hsk3.0', 0], ['hsk3.0wordgame_jindam', 1]]) {
    const F = forest(free);
    await shot(F(), 192, G(g, 'assets/app-icon-192.png')); await shot(F(), 512, G(g, 'assets/app-icon-512.png')); await shot(F(0), 180, G(g, 'assets/apple-touch-icon.png'), false);
    await shot(F(0).replace('viewBox="0 0 512 512"', 'viewBox="-64 -64 640 640"').replace(/<g clip-path[^>]*>/, '<rect x="-64" y="-64" width="640" height="640" fill="url(#bg)"/><rect x="-64" y="440" width="640" height="140" fill="#9DB581"/><g>'), 512, G(g, 'assets/app-icon-maskable.png'), false);
    if (!free) await shot(F(), 192, path.resolve(__dirname, '../../icons/forest.png'));
  }
  const J = [['tetris', 'jindam_tetris_new', { 'icon/icon-192.png': 192, 'icon/icon-512.png': 512 }], ['puzzle', 'jindam_block_puzzle', { 'icons/icon-192.png': 192, 'icons/icon-512.png': 512, 'icons/favicon-32.png': 32 }], ['jump', 'jindam_jump', { 'icon-192.png': 192, 'icon-512.png': 512 }]];
  for (const [k, g, f] of J) { for (const n in f) await shot(ICON[k](), f[n], G(g, n)); await shot(ICON[k](k === 'jump' ? 112 : 112), 192, path.resolve(__dirname, '../../icons', k + '.png')); }
  await shot(ICON.puzzle(0), 180, G('jindam_block_puzzle', 'icons/apple-touch-icon.png'), false); await shot(ICON.jump(0), 180, G('jindam_jump', 'apple-touch-icon.png'), false);
  await shot(`<div style="width:512px;height:512px;background:#FFE7E2">${ICON.puzzle(0).replace('width="512" height="512"', 'width="410" height="410" style="width:410px;height:410px;position:absolute;left:51px;top:51px"')}</div>`, 512, G('jindam_block_puzzle', 'icons/icon-maskable-512.png'), false);
  await b.close(); // 덩어리훈련 3편: 고래·병아리·여우 옆의 작은 덩이 (운동 머리띠). mascot.js 안의 구역을 바꿈
for (const g of ['idiom_book_57d6d9-', 'jodongsa_book_h5_4394ff', 'speakinghabits_book_ff9800']) {
  const p = G(g, 'mascot.js'), D = {};
  for (const [k, mood, limbs] of [['idle', 'normal', 'wave'], ['happy', 'happy', 'up'], ['sad', 'sad', 'down']]) D[k] = deongi({ style: 'flat', hat: 'band', mood, limbs, ink: '#3b2a2a', sw: 3.4 });
  const s = fs.readFileSync(p, 'utf8'), n = s.replace(/\/\* 덩이 시작 \*\/[\s\S]*?\/\* 덩이 끝 \*\//, () => `/* 덩이 시작 */ ${JSON.stringify(D)} /* 덩이 끝 */`);
  fs.writeFileSync(p, n);
}
console.log('덩이 디자인을 넣었어요');
})();
