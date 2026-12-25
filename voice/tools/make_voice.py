#!/usr/bin/env python3
"""진담 게임 공용 중국어 음성 만들기 (Azure). 보통은 GitHub Actions 「진담 음성 만들기」가 실행함.
환경변수 AZURE_KEY, AZURE_REGION / 선택: LIMIT(이번에 만들 최대 개수), MINUTES(일할 시간)
voice/texts.json 에 있는데 voice/v1 에 없는 것만 만들고, voice/v1/index.json 을 새로 씀."""
import json, os, re, sys, time, threading, unicodedata, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
from xml.sax.saxutils import escape
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, 'v1')
VOICE = open(os.path.join(HERE, 'voice.txt')).read().strip()   # 고른 목소리 (예: zh-CN-XiaoxiaoNeural)
RATE = '-12%'                    # 학습자용으로 조금 천천히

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
def path(h): return os.path.join(OUT, h[:2], h + '.mp3')

def write_index():
    ids = sorted(f[:-4] for d in os.listdir(OUT) if os.path.isdir(os.path.join(OUT, d))
                 for f in os.listdir(os.path.join(OUT, d)) if f.endswith('.mp3'))
    json.dump({'voice': VOICE, 'n': len(ids), 'ids': ''.join(ids)}, open(os.path.join(OUT, 'index.json'), 'w'))
    return len(ids)

def main():
    os.makedirs(OUT, exist_ok=True)
    texts = json.load(open(os.path.join(HERE, 'texts.json'), encoding='utf8'))
    pins = json.load(open(os.path.join(HERE, 'pins.json'), encoding='utf8'))
    todo, seen = [], {}
    for t in texts:
        k = norm(t); h = hash_(k)
        assert seen.setdefault(h, k) == k, ('번호가 겹침', k, seen[h])
        if not os.path.exists(path(h)): todo.append((t, h))
    if '--left' in sys.argv: return print(len(todo))
    print(f'전체 {len(texts)}개 · 새로 만들 것 {len(todo)}개', flush=True)
    key, region = os.environ.get('AZURE_KEY', '').strip(), os.environ.get('AZURE_REGION', '').strip().lower().replace(' ', '')
    if todo and not (key and region):
        sys.exit('AZURE_KEY 와 AZURE_REGION 을 GitHub 저장소 Settings → Secrets 에 넣어 주세요.')
    limit = int(os.environ.get('LIMIT') or 0)
    if limit: todo = todo[:limit]
    end = time.time() + 60 * float(os.environ.get('MINUTES') or 300)
    gate = {'gap': 0.0, 'at': 0.0}; lock = threading.Lock(); stop = []; n = [0]
    def ask(ssml):
        req = urllib.request.Request(os.environ.get('JV_TTS_URL') or f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1', data=ssml.encode(), method='POST',
            headers={'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml',
                     'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'jindam-voice'})
        with urllib.request.urlopen(req, timeout=40) as r: return r.read()
    def one(item):
        t, h = item; say = escape(t); pin = pins.get(t)
        for attempt in range(12):
            if stop or time.time() > end: return
            with lock:   # 무료 등급(1분 20개)이면 자동으로 천천히
                at = max(time.time(), gate['at']); gate['at'] = at + gate['gap']
            time.sleep(max(0, at - time.time()))
            body = f"<phoneme alphabet='sapi' ph='{pin}'>{say}</phoneme>" if pin else say
            try:
                mp3 = ask(f"<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='zh-CN'><voice name='{VOICE}'><prosody rate='{RATE}'>{body}</prosody></voice></speak>")
                if len(mp3) < 600: raise OSError('빈 소리')
                os.makedirs(os.path.dirname(path(h)), exist_ok=True)
                open(path(h), 'wb').write(mp3)
                with lock:
                    n[0] += 1
                    if n[0] % 200 == 0: print(f'  {n[0]}/{len(todo)}', flush=True)
                return
            except urllib.error.HTTPError as e:
                if e.code in (401, 403): stop.append(f'Azure 오류 {e.code}: 키나 지역(AZURE_REGION)이 맞지 않거나 사용량이 끝났어요.'); return
                if e.code == 400 and pin: pin = None; continue
                if e.code == 400: print('건너뜀(400):', t); return
                if e.code == 429:
                    with lock: gate['gap'] = 3.1 if attempt >= 2 else max(gate['gap'], 0.15)
                time.sleep(2 + attempt * 2)
            except OSError: time.sleep(2 + attempt * 2)
    with ThreadPoolExecutor(8) as ex: list(ex.map(one, todo))
    print('이번에 만든 것', n[0], '· 모두', write_index())
    if stop: sys.exit(stop[0])
if __name__ == '__main__': main()
