#!/usr/bin/env python3
"""이모지 → 선 아이콘 (Tabler Icons, MIT) · 꾸밈용 이모지는 삭제
  python3 tools/icons/apply.py <저장소들 폴더> <Tabler dist 폴더(npm @tabler/icons-webfont)>
- 버튼·상태처럼 뜻이 있는 이모지는 아이콘 글꼴 'JI' 글자(PUA)로, 문장·제목 꾸밈 이모지는 지움
- 글꼴은 필요한 아이콘만 담아 CSS 안에 넣고, 모든 font-family 앞에 JI 를 붙임(unicode-range 라 다른 글자에는 영향 없음)
"""
import base64, json, os, re, subprocess, sys, tempfile
from fontTools.ttLib import TTFont
M = {  # 이모지: 아이콘
 '🔊':'volume','🔈':'volume','🔇':'volume-off','🔒':'lock','🔓':'lock-open','🔐':'lock','⚙':'settings','💡':'bulb','📖':'book','📚':'books','💬':'message-circle','📞':'phone','📢':'speakerphone','📯':'speakerphone','📺':'device-tv','🎬':'video','🎥':'video','🎙':'microphone','🎤':'microphone','🎧':'headphones','🎵':'music','⏱':'clock','⏰':'clock','🔁':'refresh','🔄':'refresh','🔀':'arrows-shuffle','🔗':'link','🌐':'world','👀':'eye','👁':'eye','🙈':'eye-off','✏':'pencil','✍':'pencil','📝':'pencil','🗺':'map','🔍':'search','🏆':'trophy','🏅':'medal','🎯':'target','⭐':'star-filled','💧':'droplet-filled','💦':'droplets','🪙':'coin','🐾':'paw','🎨':'palette','🔧':'tool','🧰':'tool','💊':'pill','🌱':'seeding','🫘':'egg','🌰':'acorn','🌿':'leaf','🍃':'leaf','🌳':'tree','🌲':'tree','🔥':'flame','👑':'crown','👓':'eyeglass','🧣':'tie','🎀':'chef-hat','☀':'sun','🌙':'moon','🌈':'rainbow','❄':'snowflake','☁':'cloud','🏯':'building-pavilion','🏮':'lamp','🎋':'plant','🏖':'beach','🌅':'sunset-2','🌌':'stars','💎':'diamond','🦋':'butterfly','🪽':'feather','🏞':'photo','🌸':'flower','🌷':'flower','🌹':'flower','🌺':'flower','🌼':'flower','🍄':'mushroom','🪴':'plant-2','🍀':'clover','☘':'clover','🍓':'cherry','🌵':'cactus','🔶':'diamond','🟠':'circle','🐯':'cat','🧢':'chef-hat','🧙':'wand','🧧':'award','🦸':'shirt','✨':'sparkles','🌗':'arrows-split','❓':'question-mark','❔':'question-mark','🎈':'balloon','📦':'package','🛂':'id-badge-2','🛡':'shield-filled','🪪':'id','🎫':'ticket','🎒':'backpack','🚲':'bike','🃏':'cards','🚇':'train','🚄':'train','🚆':'train','🚉':'train','🔦':'bulb','🔋':'battery-3','👊':'hand-click','🏹':'bow','📒':'folder','📁':'folder','🗂':'folder','📮':'mail','✉':'mail','🪜':'ladder','🗒':'note','📋':'clipboard','🔢':'grid-dots','🧩':'puzzle','✅':'circle-check','❌':'x','✘':'x','⭕':'circle','🚨':'urgent','🚔':'urgent','⏸':'player-pause','💩':'poo','🕶':'sunglasses','🙂':'mood-smile','⚠':'alert-triangle','🛑':'player-stop','⬅':'arrow-left','🧑‍🌾':'user','🥟':'bowl-chopsticks','🌫':'mist','🗡':'sword','⚡':'bolt','❤':'heart-filled','🗣':'message-circle','📌':'pin','👆':'hand-finger','🚫':'x','🕵':'search','🐼':'paw','🦔':'paw','🐿':'paw','💛':'heart-filled',
}
DROP = set('🌱 🌟 🎉 ✨ 💪 👏 😅 😎 😊 🥳 💚 💛 👋 👍 🤝 ⚡ 🌸 🎯 📅 🌐 🐢 🐇 🎥 📘 📚 📢 🐾 📱 🎨 🧰 💊 🌿 🌳 🎬 🏆 👇 👆 👩‍🏫 😵 🕳 🏚 🪨 🎮 🏃 🐞 📌 🔥 🐼 🦔 🐿 ✍ ✏ 🕵 🏅 🐰 🐥 📝 ⭐ ✋ 📖 🎬 ⚠ 🗣 ☘ 🚫 🏯'.split())
CITY_KEEP = set('📖 🗺 🏅 🏆 ⚡ 📢 🏃 🗣 ⭐'.split())
EM = '[\U0001F000-\U0001FAFF\u231A\u231B\u23E9-\u23FA\u2600-\u2712\u2716-\u27BF\u2B05-\u2B07\u2B1B\u2B1C\u2B50\u2B55\u3030\u303D\u203C\u2049]'
ONE = re.compile(r'(?:%s[\uFE0F]?(?:\u200D%s\uFE0F?)*|[\u2714\u2715])' % (EM, EM))
KEEP = set('✓✕✗✔✖✦✧★☆♪♫♥♡☰▶◀➜➔❯❮✎✚✛❀✿〰♨➳✘') - set('✘')
G = {
 'jindam_forest_student_hsk3.0': ['index.html', 'scripts.js', 'style.css'],
 'hsk3.0wordgame_jindam': ['index.html', 'scripts.js', 'style.css'],
 'idiom_book_57d6d9-': ['index.html', 'script.js', 'style.css'],
 'jodongsa_book_h5_4394ff': ['index.html', 'script.js', 'style.css'],
 'speakinghabits_book_ff9800': ['index.html', 'script.js', 'style.css'],
 'jindam_chinese_101': ['index.html'],
 'jindam_city_runner_v1': ['css/style.css', 'js/game.js', 'js/mini.js', 'js/story.js', 'js/check1.js', 'js/check2.js'],
 'jindam_detective_student': ['app.js', 'data.js', 'style.css'],
 'jindam_gogeup': ['src/app.html', 'index.html'],
 'jindam_sucheng_tuk': ['src/app.html', 'index.html'],
 'jindam_hanzi_study_for-students': ['index.html', 'js/app.js', 'js/games.js', 'js/write.js', 'css/*'],
 'threekingdom_new_demo': ['index.html', 'scripts.js', 'bonus.js', 'style.css'],
 'jindam_tetris_new': ['script.js'],
}
def codes(dist):
    return dict(re.findall(r'\.ti-([\w-]+):before\s*{\s*content:\s*"\\([0-9a-f]+)"', open(dist + '/tabler-icons.css').read()))
def conv(s, repo, C, left):
    city = 'city' in repo
    out, i = [], 0
    for m in ONE.finditer(s):
        e = m[0]; k = e.replace('\uFE0F', '')
        if k in KEEP: continue
        a, b = m.start(), m.end()
        pre, post = s[max(0, a - 1):a], s[b:b + 1]
        alone = pre in '\'"`>' and post in '\'"`<' and pre and post
        out.append(s[i:a]); i = b
        drop = k in DROP and not (city and k in CITY_KEEP)
        if re.match(r'(?:를|을|로|가 |이 |버튼)', s[b:b + 3]) or (k == '📖' and '_tuk' in repo + ('_tuk' if 'gogeup' in repo else '')): drop = False  # 글에서 가리키는 아이콘
        if k in M and (alone or not drop): out.append(chr(int(C[M[k]], 16)))
        elif alone: left.append((repo, k)); out.append('')
        else:  # 꾸밈: 옆의 빈칸 하나도 함께
            if post == ' ' and (pre in '\'"`> \n' or not pre): i = b + 1
            elif out[-1].endswith(' ') and post in '\'"`<\\!.,)·’': out[-1] = out[-1][:-1]
    out.append(s[i:]); return ''.join(out)
def stacks(s):
    s = re.sub(r'(font-family:\s*)(?!JI\b|inherit|initial|unset|JindamIcon)(?=[^;}]*[;}"])', r'\1JI,', s)
    s = re.sub(r'(\bfont:\s*[^;{}"\']*?(?:\d(?:px|rem|em|vw|vmin|vh)|\))(?:/[\d.]+(?:px|em)?)?\s+)(?!JI\b|/)(?=["\'A-Za-z-])', r'\1JI,', s)
    return s
def main():
    root, dist = sys.argv[1], sys.argv[2]
    T = codes(dist)
    # 우리 번호(U+E100~)는 codes.json 에 적어 두고 새 아이콘은 뒤에만 붙임 (Tabler 번호 일부가 아랍 글자 자리라 그대로 못 씀)
    cj = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'codes.json')
    N = json.load(open(cj)) if os.path.exists(cj) else {}
    for k in sorted(set(M.values())):
        if k not in N: N[k] = '%x' % (0xE100 + len(N))
    json.dump(N, open(cj, 'w'), indent=0)
    C = N
    d = tempfile.mkdtemp(); t = d + '/ji.woff2'
    subprocess.run(['pyftsubset', dist + '/fonts/tabler-icons.ttf', '--unicodes=' + ','.join(T[k] for k in N), '--output-file=' + d + '/a.ttf', '--no-hinting', '--name-IDs='], check=True)
    f = TTFont(d + '/a.ttf'); cm = f.getBestCmap(); new = {int(N[k], 16): cm[int(T[k], 16)] for k in N}
    for x in f['cmap'].tables: x.cmap = dict(new)
    f.flavor = 'woff2'; f.save(t)
    data = open(t, 'rb').read(); print('글꼴', len(data), '바이트 · 아이콘', len(C))
    face = "/* 선 아이콘 글꼴: Tabler Icons (MIT) 에서 쓰는 것만. 이모지는 쓰지 않음 */\n@font-face{font-family:JI;src:url(data:font/woff2;base64," + base64.b64encode(data).decode() + ") format('woff2');font-display:block;unicode-range:U+E100-E3FF}\n"
    import glob
    left = []
    for repo, fs in G.items():
        files = [x for f in fs for x in sorted(glob.glob(os.path.join(root, repo, f)))]
        done = False
        for p in files:
            s = open(p, encoding='utf8').read(); o = s
            s = conv(s, repo, C, left)
            if repo != 'jindam_tetris_new' and not p.endswith('.css'): s = stacks(s)
            if repo != 'jindam_tetris_new':
                if p.endswith('.css') or p.endswith('.html'):
                    if '@font-face{font-family:JI;' not in s:
                        if p.endswith('.css'):
                            h = re.match(r'(?:\s*(?:/\*.*?\*/|@(?:charset|import)[^;]*;))*', s, re.S).end()
                            s = stacks(s); s = s[:h] + '\n' + face + s[h:] if h else face + s
                        elif not any(x.endswith('.css') for x in files):
                            s = s.replace('<style>', '<style>\n' + face, 1)
            if s != o: open(p, 'w', encoding='utf8').write(s)
    print('아이콘 없이 지운 것', set(left))
main()
