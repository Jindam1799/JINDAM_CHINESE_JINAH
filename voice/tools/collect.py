# 진담 게임들에서 소리로 읽을 중국어를 모아 voice/texts.json 을 만듦
#   python3 voice/tools/collect.py <게임 저장소들이 모여 있는 폴더>
# 규칙: 코드·자료 속 따옴표 글 가운데 한자로만 된 것(한글 섞인 화면 문구는 뺌)
import json, os, re, sys, unicodedata
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# (저장소, 볼 파일들) — 순서 = 음성 만드는 순서
GAMES = [
  ('kids', 'jindam_chinese_adventure', ['data/kids.js', 'js/story.js', 'js/content.js', 'js/twist.js', 'js/game.js']),
  ('blockgh', 'jindam_block_puzzle', ['grandhills/data.js']),
  ('jumpgh', 'jindam_jump', ['granhills/data_granhills.js']),
  ('detective', 'jindam_detective_student', ['*.js']),
  ('hanzi', 'jindam_hanzi_study_for-students', ['data/*.js']),
  ('adventure', 'jindam_chinese_adventure', ['data/hsk4.js', 'data/hsk5.js']),
  ('jump', 'jindam_jump', ['*.js']),
  ('tetris', 'jindam_tetris_new', ['*.js', 'index.html']),
  ('block', 'jindam_block_puzzle', ['*.js']),
  ('hanzitalk', 'jindam_hanzitalk', ['*.js']),
  ('hanzitalk4', 'jindam_hanzitalk_hsk4', ['*.js']),
  ('forest', 'jindam_forest_student_hsk3.0', ['*.js', 'data/*']),
  ('threek', 'threekingdom_new_demo', ['data.js', 'scripts.js', 'scenes.js', 'history.js', 'bonus.js']),
  ('city', 'jindam_city_runner_v1', ['js/*.js']),
  ('sucheng', 'jindam_sucheng_tuk', ['index.html']),
  ('gogeup', 'jindam_gogeup', ['index.html']),
  ('idiom', 'idiom_book_57d6d9-', ['data.js', 'script.js']),
  ('jodongsa', 'jodongsa_book_h5_4394ff', ['data.js', 'script.js']),
  ('habit', 'speakinghabits_book_ff9800', ['data.js', 'script.js']),
  ('s101', 'jindam_chinese_101', ['index.html']),
  ('dapei4', 'jindam_hsk3.0_dapei_H4', ['data.js']),
  ('omok', 'jindam_omok', ['data.js']),   # 덩이 오목: 4급 문제는 위 단어장과 같음
  # 덩이의 숲 구하기(save_chunkforest_jindam)의 짝꿍어휘는 덩어리 숲 단어장에서 뽑아서 따로 모으지 않음
]
# 문장을 조각으로 나눠 둔 게임
JOIN = {'idiom', 'jodongsa', 'habit', 'city', 'sucheng', 'gogeup', 's101', 'detective', 'hanzi', 'kids'}
HAN = re.compile(r'[\u3400-\u9fff]')
BAD = re.compile(r'[\uac00-\ud7a3\u3131-\u318e<>{}$=\\/_|#@&*+\[\]a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]')
LIT = re.compile(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`|>([^<>{}\n]+)<")

def norm(t):
    """jindam-voice.js 의 norm 과 같은 규칙: 한자·숫자·영문만, 물음표로 끝나면 '?'"""
    t = unicodedata.normalize('NFC', t)
    q = '?' if re.search(r'[?？]\s*[”’」』"\']*\s*$', t) else ''
    k = re.sub(r'[^0-9A-Za-z\u3400-\u9fff]', '', t)
    return k + q if k else ''

def sapi(p):
    d = unicodedata.normalize('NFD', p); tone = 5; out = ''
    for c in d:
        if c in '\u0304\u0301\u030c\u0300': tone = '\u0304\u0301\u030c\u0300'.index(c) + 1
        elif c == '\u0308': out = out[:-1] + 'v'
        else: out += c
    return f'{out} {tone}' if re.fullmatch(r'[b-df-hj-np-tw-z]{0,2}[aeiouv]+(n|ng|r)?', out) else None

def main():
    import glob
    base = sys.argv[1]
    out, seen = [], {}
    for name, repo, pats in GAMES:
        n = 0
        for pat in pats:
            for f in sorted(glob.glob(os.path.join(base, repo, pat))):
                if not os.path.isfile(f) or re.search(r'hanzi-writer|\.min\.|scripts22', f): continue
                s = open(f, encoding='utf8', errors='ignore').read()
                s = re.sub(r'(^|\s)//[^\n]*', r'\1', s)
                cand = []
                for m in LIT.finditer(s):
                    t = next((g for g in m.groups() if g is not None), '')
                    t = t.replace("\\'", "'").replace('\\n', '\n')
                    # 「중국어|병음|뜻;…」 처럼 한 줄에 묶은 자료는 나눠서 봄. 我/就/去 는 이어 붙인 것도
                    for x in re.split(r'[|;=\n]', t):
                        if '/' in x:
                            cand += x.split('/'); x = x.replace('/', '')
                        cand.append(x)
                # ['要','坚持'] 처럼 조각으로 나눈 문장은 이어 붙인 것도
                for m in re.finditer(r"\[((?:\s*(?:'[^'\n]*'|\"[^\"\n]*\")\s*,?)+)\s*\]", s):
                    ps = [x or y for x, y in re.findall(r"'([^'\n]*)'|\"([^\"\n]*)\"", m.group(1))]
                    if name in JOIN and 2 <= len(ps) <= 14 and all(HAN.search(x) or not x.strip('，。！？、') for x in ps): cand.append(''.join(ps))
                for t in cand:
                    t = t.strip()
                    if not HAN.search(t) or BAD.search(t) or '＿' in t or len(t) > 90: continue
                    k = norm(t)
                    if not k or not HAN.search(k) or k in seen: continue
                    seen[k] = name; out.append([k, t]); n += 1
        print(name, n)
    json.dump([t for _, t in out], open(os.path.join(HERE, 'texts.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    # 한 글자짜리(还·得·长 …)는 자료의 병음을 붙여 정확히 읽게 함. 자료마다 병음이 다르면 붙이지 않음
    pins = {}
    for f in {f for _, r, ps in GAMES for q in ps for f in glob.glob(os.path.join(base, r, q)) if os.path.isfile(f)}:
        s = open(f, encoding='utf8', errors='ignore').read()
        for h, p in re.findall(r'''["']([\u3400-\u9fff])["']\s*,\s*(?:["']?\w+["']?\s*:\s*)?["']([a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]{1,6})["']''', s):
            v = sapi(p)
            if v: pins.setdefault(h, set()).add(v)
    texts = {t for _, t in out}
    pins = {h: next(iter(v)) for h, v in pins.items() if len(v) == 1 and h in texts}
    json.dump(pins, open(os.path.join(HERE, 'pins.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0, sort_keys=True)
    print('병음 붙인 글자', len(pins))
    print('모두', len(out), '개', sum(len(t) for _, t in out), '자')
if __name__ == '__main__': main()
