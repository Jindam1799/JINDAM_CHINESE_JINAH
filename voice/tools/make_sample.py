# 목소리 고르기용 샘플: voice/sample/list.json → voice/sample/<목소리>/<번호>.mp3
import json, os, sys, urllib.request, urllib.error, time
from xml.sax.saxutils import escape
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'sample')
key, region = os.environ.get('AZURE_KEY', '').strip(), os.environ.get('AZURE_REGION', '').strip().lower().replace(' ', '')
if not (key and region): sys.exit('AZURE_KEY 와 AZURE_REGION 을 GitHub 저장소 Settings → Secrets 에 먼저 넣어 주세요.')
L = json.load(open(os.path.join(D, 'list.json'), encoding='utf8')); made = bad = 0
for v, name, _ in L['voices']:
    os.makedirs(os.path.join(D, v), exist_ok=True)
    for i, t in enumerate(L['texts']):
        f = os.path.join(D, v, f'{i}.mp3')
        if os.path.exists(f): continue
        s = f"<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='zh-CN'><voice name='{v}'><prosody rate='-12%'>{escape(t[0])}</prosody></voice></speak>"
        for a in range(6):
            try:
                r = urllib.request.Request(os.environ.get('JV_TTS_URL') or f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1', data=s.encode(), method='POST',
                    headers={'Ocp-Apim-Subscription-Key': key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'jindam-voice'})
                b = urllib.request.urlopen(r, timeout=40).read()
                if len(b) < 600: raise OSError('빈 소리')
                open(f, 'wb').write(b); made += 1; break
            except urllib.error.HTTPError as e:
                if e.code in (401, 403): sys.exit(f'Azure 오류 {e.code}: 키나 지역이 맞지 않아요.')
                if e.code == 400: print('이 지역에 없는 목소리:', name); bad += 1; break
                time.sleep(5 + a * 8)
            except OSError: time.sleep(3)
print('만든 것', made, '· 건너뜀', bad)
