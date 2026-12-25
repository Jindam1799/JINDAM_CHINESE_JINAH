#!/usr/bin/env python3
"""진담 음성 만들기 — 맥 터미널에서 실행 (Azure 키는 이 창에서만 쓰고 어디에도 저장하지 않음)
 1) 5개 목소리 샘플을 만들어 듣기 페이지를 엶  2) Enter를 누르면 전체를 만들어 GitHub에 올림
중간에 멈춰도 같은 명령을 다시 실행하면 이어서 만듦."""
import functools, getpass, http.server, json, os, shutil, subprocess, sys, threading, urllib.request, urllib.error, webbrowser
REPO = os.environ.get('JV_REPO') or 'https://github.com/Jindam1799/JINDAM_CHINESE_JINAH.git'
DIR = os.path.expanduser(os.environ.get('JV_DIR') or '~/jindam_voice')
def git(*a, **k): return subprocess.run(['git', '-C', DIR, '-c', 'user.name=Jindam1799', '-c', 'user.email=Jindam1799@users.noreply.github.com', *a], **k)
def tool(name, *a, env=None): return subprocess.run([sys.executable, os.path.join(DIR, 'voice/tools', name), *a], env=env)
def left(): return int(subprocess.run([sys.executable, os.path.join(DIR, 'voice/tools/make_voice.py'), '--left'], capture_output=True, text=True, check=True).stdout)

def check(key, region):
    url = os.environ.get('JV_TTS_URL') or f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1'
    s = "<speak version='1.0' xml:lang='zh-CN'><voice name='zh-CN-XiaoxiaoNeural'>你好</voice></speak>"
    try:
        urllib.request.urlopen(urllib.request.Request(url, data=s.encode(), method='POST', headers={'Ocp-Apim-Subscription-Key': key,
            'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'jindam-voice'}), timeout=30).read()
        return ''
    except urllib.error.HTTPError as e:
        return '' if e.code == 429 else f'Azure가 받아 주지 않아요({e.code}). 키와 지역을 다시 확인해 주세요.'
    except Exception as e: return f'Azure에 연결하지 못했어요. 지역 이름이나 인터넷을 확인해 주세요. ({e})'

def push(msg):
    git('add', 'voice')
    if git('diff', '--cached', '--quiet').returncode: git('commit', '-qm', msg)
    git('pull', '-q', '--rebase')
    return git('push', '-q').returncode == 0

def main():
    if not shutil.which('git'): sys.exit('git이 필요해요. 터미널에 xcode-select --install 을 입력해 설치한 뒤 다시 실행해 주세요.')
    print('\n=== 진담 음성 만들기 ===')
    if os.path.isdir(os.path.join(DIR, '.git')): git('pull', '-q', '--rebase')
    else:
        print('준비 중이에요…'); subprocess.run(['git', 'clone', '-q', '--depth', '1', REPO, DIR], check=True)
    while True:
        key = getpass.getpass('\nAzure 키를 붙여넣고 Enter (화면에는 안 보여요): ').strip()
        region = (input('Azure 지역 (그냥 Enter = koreacentral): ').strip() or 'koreacentral').lower().replace(' ', '')
        why = check(key, region) if key else '키가 비어 있어요.'
        if not why: break
        print(why)
    env = dict(os.environ, AZURE_KEY=key, AZURE_REGION=region, MINUTES=os.environ.get('MINUTES') or '20', LIMIT='')
    voices = json.load(open(os.path.join(DIR, 'voice/voices.json'), encoding='utf8'))
    started = os.path.isdir(os.path.join(DIR, 'voice/v2/xiaoxiao'))
    pf = os.path.join(DIR, '.pick')
    if started and os.path.exists(pf): env['VOICES'] = os.environ['VOICES'] = open(pf).read().strip()
    if started: print('전에 만들던 것을 이어서 만들어요.')
    else:
        print('\n샘플을 만드는 중이에요 (1~2분)…')
        if tool('make_sample.py', env=env).returncode: sys.exit(1)
        push('목소리 샘플 추가')
        class Quiet(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=os.path.join(DIR, 'voice/sample')))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{srv.server_port}/'; webbrowser.open(url)
        print(f'\n듣기 페이지를 열었어요: {url}\n')
        for i, v in enumerate(voices, 1): print(f'  {i}. {v[2]} ({v[3]})')
    texts = json.load(open(os.path.join(DIR, 'voice/texts.json'), encoding='utf8'))
    per = sum(2 if '\u3400' <= c <= '\u9fff' else 1 for t in texts for c in t)
    print(f'\n목소리 하나에 약 {per / 10000:.0f}만 자(Azure 계산), 5개면 약 {per * 5 / 10000:.0f}만 자예요. 무료 등급은 한 달 50만 자까지예요.')
    if not started:
        while True:
            n = input('5개 모두 만들려면 그냥 Enter, 일부만이면 번호(예: 1,2), 그만두려면 q: ').strip().lower()
            if n == 'q': sys.exit('샘플만 만들어 뒀어요. 다시 실행하면 이어서 할 수 있어요.')
            pick = [x for x in n.replace(' ', ',').split(',') if x]
            if all(x.isdigit() and 1 <= int(x) <= len(voices) for x in pick): break
        env['VOICES'] = os.environ['VOICES'] = ','.join(voices[int(x) - 1][0] for x in pick)
        open(pf, 'w').write(env['VOICES'])
    n0 = left(); print(f'\n이제 {n0}개를 만들어요. 이 창을 닫지 말고 맥을 켜 두세요. 멈추면 같은 명령을 다시 실행하면 이어져요.')
    awake = subprocess.Popen(['caffeinate', '-i', '-w', str(os.getpid())]) if shutil.which('caffeinate') else None
    ok = True
    while n0:
        code = tool('make_voice.py', env=env).returncode
        n1 = left(); ok = push(f'음성 추가 ({n1}개 남음)')
        print(f'{"올렸어요" if ok else "맥에 저장했어요(GitHub에는 못 올림)"} · {n1}개 남음')
        if code or n1 == n0: break
        n0 = n1
    if awake: awake.terminate()
    if left(): print('\n다 만들지 못했어요. 잠시 뒤 같은 명령을 다시 실행해 주세요.')
    elif ok: print('\n끝! 몇 분 뒤 게임에서 새 목소리가 나와요.')
    else: print('\n소리는 다 만들었는데 GitHub에 올리지 못했어요. 이 화면을 Claude에게 보여 주세요.')
if __name__ == '__main__':
    try: main()
    except KeyboardInterrupt: print('\n멈췄어요. 같은 명령을 다시 실행하면 이어서 만들어요.')
