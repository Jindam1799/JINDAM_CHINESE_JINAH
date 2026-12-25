#!/usr/bin/env python3
"""진담 게임 공용 중국어 음성 만들기 (Azure). 맥에서는 mac.py 가 불러 씀.
환경변수 AZURE_KEY, AZURE_REGION / 선택: VOICES(쉼표로 고른 목소리), MINUTES(일할 시간)
  --left  남은 개수만 표시
결과: voice/v2/<목소리>/<묶음번호>.bin (mp3 12개를 이어 붙인 것) + index.json. 묶음은 한 번 만들면 바뀌지 않음.
요금: Azure는 SSML 꾸밈 태그도 글자로 셈 → 속도·쉼 태그를 쓰지 않고, 속도는 게임에서 조절함."""
import json, os, re, sys, time, threading, unicodedata, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from xml.sax.saxutils import escape
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, 'v2')
PACK = 12
B36 = '0123456789abcdefghijklmnopqrstuvwxyz'
# 혼자 있으면 잘못 읽기 쉬운 글자만 병음을 붙임 (태그도 요금에 들어가서 꼭 필요한 것만)
POLY = set('得还长行了的为地着便觉都好和看空累难强数弹重只种转中少教假间量差当倒调发干更挂观会几角结卷落没切曲散舍盛省似乐相兴应与载涨朝')

def norm(t):
    t = unicodedata.normalize('NFC', t)
    q = '?' if re.search(r'[?？]\s*[”’」』"\']*\s*$', t) else ''
    k = re.sub(r'[^0-9A-Za-z\u3400-\u9fff]', '', t)
    return k + q if k else ''
def hash_(k):
    M = 0xFFFFFFFF; a, b = 0xdeadbeef, 0x41c6ce57
    for ch in k:
        c = ord(ch); a = ((a ^ c) * 2654435761) & M; b = ((b ^ c) * 1597334677) & M
    a = (((a ^ (a >> 16)) * 2246822507) & M) ^ (((b ^ (b >> 13)) * 3266489909) & M)
    b = (((b ^ (b >> 16)) * 2246822507) & M) ^ (((a ^ (a >> 13)) * 3266489909) & M)
    return '%08x%02x' % (a, b & 255)
def b36(n):
    s = ''
    for _ in range(4): s = B36[n % 36] + s; n //= 36
    return s

def trim(mp3):
    """mp3 끝의 조용한 부분을 잘라 냄 (24kHz 모노: 한 조각 = 0.024초). 0.1초쯤은 남김"""
    i = 0
    if mp3[:3] == b'ID3': i = 10 + ((mp3[6] & 127) << 21 | (mp3[7] & 127) << 14 | (mp3[8] & 127) << 7 | mp3[9] & 127)
    fr = []
    while i + 13 <= len(mp3):
        if mp3[i] != 0xFF or mp3[i + 1] & 0xE0 != 0xE0: return mp3
        lsf = mp3[i + 1] & 8 == 0
        rate = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160][mp3[i + 2] >> 4] if lsf and mp3[i + 2] >> 4 < 15 else 0
        hz = [22050, 24000, 16000, 0][(mp3[i + 2] >> 2) & 3]
        if not rate or not hz: return mp3
        n = 72000 * rate // hz + ((mp3[i + 2] >> 1) & 1)
        side = int.from_bytes(mp3[i + 4 + (0 if mp3[i + 1] & 1 else 2):][:9], 'big')
        big = (side >> (72 - 9 - 12 - 9)) & 511          # big_values: 소리 정보의 양
        fr.append((i, n, big)); i += n
    last = max((k for k, f in enumerate(fr) if f[2] > 2), default=-1)
    if last < 0 or last + 5 >= len(fr): return mp3
    return mp3[fr[0][0]:fr[last + 4][0] + fr[last + 4][1]]

def read_index(vid):
    try: j = json.load(open(os.path.join(OUT, vid, 'index.json')))
    except FileNotFoundError: return {'ids': '', 'lens': '', 'packs': []}
    return j
def save_index(vid, j):
    f = os.path.join(OUT, vid, 'index.json')
    json.dump(j, open(f + '.tmp', 'w'), separators=(',', ':')); os.replace(f + '.tmp', f)

class Stop(Exception): pass

def main():
    texts = json.load(open(os.path.join(HERE, 'texts.json'), encoding='utf8'))
    pins = json.load(open(os.path.join(HERE, 'pins.json'), encoding='utf8'))
    voices = json.load(open(os.path.join(HERE, 'voices.json'), encoding='utf8'))
    want = [v for v in (os.environ.get('VOICES') or '').split(',') if v] or [v[0] for v in voices]
    items, seen = [], {}
    for t in texts:
        k = norm(t); h = hash_(k)
        if seen.setdefault(h, k) != k: sys.exit(f'번호가 겹침: {k} / {seen[h]}')
        items.append((t, h))
    plan = []
    for vid, azure, name, _ in voices:
        if vid not in want: continue
        j = read_index(vid); have = {j['ids'][i:i + 10] for i in range(0, len(j['ids']), 10)}
        plan.append((vid, azure, name, j, [x for x in items if x[1] not in have]))
    total = sum(len(p[4]) for p in plan)
    if '--left' in sys.argv: return print(total)
    key, region = os.environ.get('AZURE_KEY', '').strip(), os.environ.get('AZURE_REGION', '').strip().lower().replace(' ', '')
    if total and not (key and region): sys.exit('AZURE_KEY 와 AZURE_REGION 이 필요해요.')
    url = os.environ.get('JV_TTS_URL') or f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1'
    end = time.time() + 60 * float(os.environ.get('MINUTES') or 300)
    gate = {'gap': 0.0, 'at': 0.0}; lock = threading.Lock(); stop = []; n = [0]

    def synth(azure, t):
        say = escape(t); pin = pins.get(t) if t in POLY else None
        for attempt in range(12):
            if stop or time.time() > end: raise Stop
            with lock:   # 무료 등급(1분 20개)이면 자동으로 천천히
                at = max(time.time(), gate['at']); gate['at'] = at + gate['gap']
            time.sleep(max(0, at - time.time()))
            body = f"<phoneme alphabet='sapi' ph='{pin}'>{say}</phoneme>" if pin else say
            s = f"<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='zh-CN'><voice name='{azure}'>{body}</voice></speak>"
            try:
                r = urllib.request.Request(url, data=s.encode(), method='POST', headers={'Ocp-Apim-Subscription-Key': key,
                    'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'jindam-voice'})
                with urllib.request.urlopen(r, timeout=40) as f: mp3 = f.read()
                if len(mp3) < 600: raise OSError('빈 소리')
                return trim(mp3)
            except urllib.error.HTTPError as e:
                if e.code in (401, 403):
                    stop.append(f'Azure가 멈췄어요({e.code}). 이번 달 무료 한도를 다 썼거나 키가 바뀌었을 수 있어요.'); raise Stop
                if e.code == 400 and pin: pin = None; continue
                if e.code == 400: print('건너뜀(400):', t, flush=True); return None
                if e.code == 429:
                    with lock: gate['gap'] = 3.1 if attempt >= 2 else max(gate['gap'], 0.15)
                time.sleep(2 + attempt * 2)
            except OSError: time.sleep(2 + attempt * 2)
        return None

    def pack(vid, azure, name, j, group, all_n):
        try: got = [(h, synth(azure, t)) for t, h in group]
        except Stop: return
        got = [(h, b) for h, b in got if b]
        if not got: return
        with lock:
            no = len(j['packs']); j['packs'].append(len(got))
            open(os.path.join(OUT, vid, f'{no}.bin'), 'wb').write(b''.join(b for _, b in got))
            j['ids'] += ''.join(h for h, _ in got); j['lens'] += ''.join(b36(len(b)) for _, b in got)
            save_index(vid, j); n[0] += len(got)
            if n[0] // 240 != (n[0] - len(got)) // 240: print(f'  {name} {len(j["ids"]) // 10}/{all_n}', flush=True)

    for vid, azure, name, j, todo in plan:
        if not todo or stop or time.time() > end: continue
        os.makedirs(os.path.join(OUT, vid), exist_ok=True)
        print(f'[{name}] 남은 것 {len(todo)}개', flush=True)
        with ThreadPoolExecutor(8) as ex:
            list(ex.map(lambda i: pack(vid, azure, name, j, todo[i:i + PACK], len(items)), range(0, len(todo), PACK)))
    json.dump({'total': len(items), 'voices': [[v[0], v[1], v[2], v[3], len(read_index(v[0])['ids']) // 10] for v in voices]},
              open(os.path.join(OUT, 'voices.json'), 'w', encoding='utf8'), ensure_ascii=False)
    print('이번에 만든 것', n[0], flush=True)
    if stop: sys.exit(stop[0])
if __name__ == '__main__': main()
