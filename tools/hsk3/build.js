/* 블록퍼즐 · 천하통일 중국어의 단어를 HSK 3.0 단어로 만들기:  node tools/hsk3/build.js <게임 폴더들이 있는 곳>
   단어·병음·뜻은 덩어리 숲(jindam_forest_student_hsk3.0/data/hsk1~5.js)에서 그대로 가져옴. 덩어리 숲을 고친 뒤 다시 실행하면 같이 바뀜
   (테트리스·진담점프·덩어리 숲속의 모험·HSK4 한자톡·오목은 이미 같은 3.0 단어장을 씀) */
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = process.argv[2] || path.resolve(__dirname, '../../..'), P = (...a) => path.join(ROOT, ...a);
const read = (n) => { const c = {}; c.window = c; vm.runInNewContext(fs.readFileSync(P('jindam_forest_student_hsk3.0/data', `hsk${n}.js`), 'utf8'), c); return JSON.parse(JSON.stringify(c.HSK_DATA)); };
const L = {}; for (const n of [1, 2, 3, 4, 5]) L[n] = read(n);
let seed = 20261225; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const stems = (t) => new Set((t.replace(/\(.*?\)/g, ' ').match(/[가-힣]+/g) || []).map((x) => x.slice(0, 2)));
const near = (a, b) => { const A = stems(a); return [...stems(b)].some((x) => A.has(x)); };
const verb = (t) => /다$/.test(t.replace(/\(.*?\)/g, '').split(/[;,]/)[0].trim());
const hanziOnly = (w) => w.hanzi.replace(/[0-9]/g, '').trim();

/* ---------- 블록퍼즐: 뜻 고르기, 보기 3개 ---------- */
function quiz(list) {
  const seen = new Set(), W = list.filter((w) => { const k = hanziOnly(w) + w.meaning; if (seen.has(k)) return false; seen.add(k); return true; });
  return W.map((w) => {
    const a = w.meaning.trim(), opts = [a];
    // 같은 급수 · 같은 품사 느낌(~다) · 비슷한 길이에서, 뜻이 겹치지 않는 것만
    const pool = shuffle(W).filter((x) => x !== w && hanziOnly(x) !== hanziOnly(w)).sort((x, y) => (verb(y.meaning) === verb(a)) - (verb(x.meaning) === verb(a)) || (Math.abs(x.meaning.length - a.length) > 5) - (Math.abs(y.meaning.length - a.length) > 5));
    for (const x of pool) { if (opts.length === 3) break; if (opts.every((o) => !near(o, x.meaning))) opts.push(x.meaning.trim()); }
    return { q: hanziOnly(w), pinyin: w.pinyin, a, options: shuffle(opts) };
  });
}
const LV = { hsk12: [...L[1], ...L[2]], hsk3: L[3], hsk4: L[4], hsk5: L[5] };
const f = P('jindam_block_puzzle/data.js'), old = fs.readFileSync(f, 'utf8'), at = old.indexOf('// ★ 중국 문화 및 상식 보너스 퀴즈 데이터 (전체');
if (at < 0) throw new Error('보너스 퀴즈 자리를 못 찾음');
let out = '/* © 2026 진담중국어 (Jindam Chinese). All rights reserved. */\n// HSK 3.0 단어 (1·2급 500 / 3급 500 / 4급 1000 / 5급 1600). 오락실 저장소 tools/hsk3/build.js 로 만듦. 직접 고치지 마세요\nwindow.QUIZ_DATA = {\n';
for (const k in LV) { const q = quiz(LV[k]); out += `  ${k}: [\n` + q.map((x) => '    ' + JSON.stringify(x) + ',').join('\n') + '\n  ],\n'; console.log('블록퍼즐', k, q.length, '보기 부족', q.filter((x) => new Set(x.options).size !== 3).length); }
fs.writeFileSync(f, out + '};\n\n// ==========================================\n' + old.slice(at));

/* ---------- 천하통일: 1~5급 (게임에서 급수마다 20개 = 1과) ---------- */
const g = P('threekingdom_new_demo/data.js'), t = fs.readFileSync(g, 'utf8'), end = t.indexOf('\n];', t.indexOf('const wordData = [')) + 3;
const seen = new Set(), rows = [];
for (const n of [1, 2, 3, 4, 5]) for (const w of L[n]) { const h = hanziOnly(w); if (seen.has(h)) continue; seen.add(h); rows.push(`  { id: ${rows.length + 1}, lv: ${n}, hanzi: ${JSON.stringify(h)}, pinyin: ${JSON.stringify(w.pinyin)}, meaning: ${JSON.stringify(w.meaning.trim())} },`); }
fs.writeFileSync(g, `// HSK 3.0 단어 1~5급 ${rows.length}개. 오락실 저장소 tools/hsk3/build.js 로 만듦 (lv: 급수)\nconst wordData = [\n` + rows.join('\n') + '\n];' + t.slice(end));
console.log('천하통일', rows.length);
