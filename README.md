# 진담 중국어 오락실

진담중국어 게임을 한곳에 모아 아이들이 골라서 할 수 있는 페이지예요.

- `index.html` 한 장짜리 페이지 (빌드 없음)
- 게임 카드는 각 게임의 원래 주소로 연결돼요 (아이들 기록이 그대로 이어지게)
- 분류(「진담오락실 분류 구조 기획」 2026-10-28): 존(한자·단어·문장) / 덩어리훈련 4단계 배지(보고·연결·내 문장·1초 툭!, 게임당 최대 2개) / 꼬리표(시험·대상·주제) + 소요시간 / 다시 도전 표시
- 새 게임 추가: `index.html` 아래쪽 `GAMES` 목록에 한 줄(zone·name·url·icon·steps·retry·who·exam·topic·min·desc), 아이콘은 `icons/`

## 반별 오락실 (링크 4개)
- `/` 1:1 학생용 (본판 index.html)
- `/hanja/` 한자어로 시작하는 중국어과정 (그랑힐스) · 게임 3개를 1번부터 차례로 · 비밀번호 없음 (`/grandhills/`는 여기로 이동)
- `/adult-high/` 성인 중급~고급반 (임시 구성)
- `/adult-basic/` 성인 입문~초급반 (임시 구성)
- 반별 페이지는 `python3 tools/make_editions.py` 로 만듦. 게임 구성은 스크립트의 `EDITIONS`, 본판에 없는 게임 정보는 `EXTRA`. 본판을 고친 뒤에도 다시 실행

© 2026 진담중국어. All rights reserved.

## 진담 공용 중국어 음성 `voice/`
- 모든 진담 게임이 같이 쓰는 소리 창고. 게임 `<head>`에 `jindam-voice.js` 한 줄만 넣으면 됨 (소리가 없는 글은 원래 방식으로 읽음)
- 목소리 5개(샤오샤오·윈시·샤오이·샤오솽·윈젠, `voice/voices.json`). 게임 설정의 「중국어 목소리」 버튼에서 고름. 버튼은 소리를 만든 뒤에 나타남
- 만들기: 맥 터미널에서 `curl -fsSL https://raw.githubusercontent.com/Jindam1799/JINDAM_CHINESE_JINAH/main/voice/tools/mac.py -o /tmp/jindam_voice.py && python3 /tmp/jindam_voice.py`. 중간에 멈추면 같은 줄을 다시 실행 (이미 만든 것은 건너뜀)
- 게임에 단어를 추가했을 때: `python3 voice/tools/collect.py <게임 폴더들이 있는 곳>` 으로 `texts.json` 을 새로 만들고 다시 실행
- 읽는 속도는 게임 안에서 고름 (소리 파일은 보통 속도로 한 벌만 만듦)
