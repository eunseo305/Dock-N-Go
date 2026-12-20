# MVP v2 스펙 (spec-v2)

- 작성일: 2026-12-14 · 브랜치 `v2-eunseo` (이 폴더는 `main`에 합치지 않음)
- 고친 날: 2026-12-14 저녁 · 기준 `main` c15f799 (오늘 정비 PR #20·#22~#26 병합 뒤)
- 근거: `eunseo/spec/mvp-audit.md`, `eunseo/spec/result-screen.md`, `main`의 코드·CSS·`shorts/`를 직접 읽음
- 트랙: **데이터·서비스 트랙**
- 저장소에 없는 숫자·경로·기능은 `[확인 필요]`로 표시함
- **상태: 1절 목표 완료.** 4절 체크리스트 모두 통과, 5절의 1번(본문 쪼개기)도 같은 날 끝냄. 진행 기록은 6절

## 1. 목표

결과 화면(`js/12-result.js`)을 덮어쓰는 감싸기 16겹(`const orig=renderResult; renderResult=function(){…}`)을 등록 목록(`onResult({id, order, before, after})`)으로 옮깁니다. 그러면 `index.html` 순서가 바뀌어도 결과 화면이 소리 없이 깨지지 않습니다. 구조와 순서표는 `result-screen.md` 3·5절을 따릅니다.

- 손님이 보는 화면과 동작은 **지금과 똑같아야** 합니다 (5절).
- 취향 질문은 **문항 수를 그대로** 둡니다: 누구랑 → 크루즈 → 머무는 시간 → 관심사 4문항과 날짜 선택 줄 (`QUESTIONS`는 `js/06-app.js`에 3개, `js/08b-q-hours.js`가 크루즈 뒤에 `hours`를 끼워 4개).
- 정해진 규칙으로 고르는 추천 엔진(`js/09-engine.js`)은 **이번에 고치지 않습니다**.

**결과** (6절)

- 감싸기는 정비 직전 `main`을 합치며 `12j-reroll-time.js`가 더해져 **17겹**이었고, **0겹**이 됨 (#20)
- 같은 방식을 첫 화면·질문 화면에도 넓힘: `onHome`·`onQuestions`, 세 화면이 `js/06-app.js`의 `screenRun` 하나로 돎 (#25)
- 손님이 보는 화면·동작·문구는 그대로 (각 PR마다 고치기 전 코드와 화면 HTML을 비교해 같음)

## 2. 핵심 사용자 흐름

| # | 단계 | 화면·파일 | 이번 작업과의 관계 |
|---|---|---|---|
| 1 | 첫 화면: "AI에게 말로 물어보기"에 손님이 문장을 씀 | `renderHome` (`js/06-app.js`, 본문 `drawHome`), `js/07-ai.js`, `js/07b-ai-hours.js` | 화면은 그대로. 덮어쓰기 3겹 → `onHome` 등록 (#25). 중국어 읽기 고침(`16f-zh-fix.js`)을 07·07b에 합침 (#24) |
| 2 | 추가 선택: 문장에서 꼭 필요한 정보가 빠졌으면 빠진 질문만 더 물어 경로를 짬 | `aiMissing()` (`js/07-ai.js`) → `state.aiFollow` → 질문 화면 (`renderQ`, `js/08-questions.js` `qList`·`QFOLLOW`) | 그대로 (문항 수 유지). 덮어쓰기 1겹 → `onQuestions` 등록 (#25) |
| 3 | 결과 코스 확인: 코스 이름, 날씨, 내 선택, 지도·일정·맛집·맞춤 탭, [다른 곳][처음부터][스탬프] | `js/12-result.js` (`drawResult`) + `onResult` 등록 16개 파일 | **이번에 정비한 화면.** 감싸기 17겹 → 0겹 (#20), 본문을 블록별 함수로 나눔 (#26) |
| 4 | 스탬프: 🛂 스탬프 버튼 → 여권 → GPS로 장소 3곳(약 50m 안, 넓은 곳 5곳은 150m) → 갈매기 도고 엽서 | `js/20-stamp.js` (결과 화면 등록 `stamp-btn`, 110) | 버튼 줄의 `#stampBtn`이 그대로 나옴 (확인함) |
| 5 | 터미널 복귀: 복귀 알림 상자, 출발 30분 전 알림(`RA_SOON`) | `js/19-return-alert.js` (결과 화면 등록 `return-alert`, 100) | 알림 상자 위치와 기한 상자 처리가 그대로 (확인함) |

4·5단계는 결과 화면 감싸기에 걸려 있었으므로 옮긴 뒤 다시 확인했습니다. 순서에 숨은 약속(후기 10 → 스탬프 110, 복귀 알림 100 → 기한 상자 숨김 150)은 회귀 테스트가 지킵니다.

**2단계 "추가 선택"의 규칙 (지금 코드 그대로)**

- 꼭 필요한 정보 = 질문 화면의 `QUESTIONS` 4개: 누구랑(`comp`) · 크루즈(`ship`) · 머무는 시간(`hours`) · 관심사(`interests`)
- 나라(`nat`)는 화면 언어로 기본값을 채우고, 날씨는 글에서 읽지 않고 기상청 예보로 정함 (`fillDefaults`, `js/15-weather.js`)
- 다 있으면 바로 결과 화면, 빠진 게 있으면 질문 화면으로 갑니다. 글에서 알아낸 질문은 이미 골라진 채 위에, 빠진 질문은 맨 아래에 "아직 안 정했어요"로 놓고 "거의 다 됐어요! … 만 더 알려 주세요" 안내를 띄웁니다.

## 3. 디자인 토큰과 브랜드·영상 자산(22·23일차)

### 3-1. 색 (지금 적용되는 값)

`index.html`이 `<html data-skin="a">`로 열립니다. CSS는 `style.css` → `skin-a.css` → `skin-cruise.css` → `pretendard.css` 순서로 불러옵니다. `skin-a.css` 안에는 `html[data-skin="a"]` 블록이 두 개 있고, 뒤의 "하늘·바다" 블록(81~93줄)이 앞 블록을 덮어씁니다.

| 토큰 | 값 | 쓰임 (CSS 주석 기준) |
|---|---|---|
| `--sea` | `#1d6fe8` | 포인트 파랑 |
| `--sea-deep` | `#0b2350` | 남색: 큰 버튼, 제목 |
| `--buoy` | `#1d6fe8` | 강조 (`--sea`와 같음) |
| `--sand` | `#f4f8fd` | 화면 바탕 (아주 연한 하늘색) |
| `--paper` | `#ffffff` | 카드 바탕 (앞 블록 값) |
| `--ink` | `#13203a` | 본문 글자 |
| `--muted` | `#5d6b80` | 흐린 글자 |
| `--line` | `#e1e9f3` | 구분선 |
| `--tint` | `#e8f2ff` | 연한 파랑 바탕 (태그, 고른 버튼) |
| `--sky` | `#d9ebfc` | 하늘색 그라데이션 시작 |
| `--orange` | `#f26b1d` | 위치 핀, 밑줄 포인트 |
| `--good` | `#0f9d58` | 좋음 (앞 블록 값) |
| `--warn` | `#d9822b` | 주의 (앞 블록 값) |

- 모양: `skin-cruise.css`가 `--r:12px`, `--shadow:none`, `--shadow-blue:none`으로 덮어씀
- 글꼴: `--display`는 `"Jost","Noto Sans KR",…` (`skin-cruise.css`). 본문은 Pretendard 400~800 (`fonts/pretendard/`)
- **22일차 `brand/` 주색: `[확인 필요]`** (저장소에 `brand/` 폴더와 `.claude/skills/brand-visual/`이 없음)

### 3-2. 이미지

| 자산 | 경로 | 상태 |
|---|---|---|
| 22일차 대표 이미지 | `brand/hero.png` | `[확인 필요]` (없음) |
| 캐릭터 갈매기 도고 | (예전 `shorts/dogo-seagull.png`) | 저장소에서 빠짐 (`shorts/` 정리, 925ed21). 앱에서는 원래 쓰지 않음 (스탬프의 도고는 `js/20-stamp.js`가 코드로 그림) |
| 캐릭터 참조 (정면·측면) | `shorts/source/re_remake.png` | 있음 (예전 `shorts/remake.png`). 영상 프롬프트의 캐릭터 참조 |
| 영상 장면 참조 | `shorts/source/re_*.png·jpg·webp` (앱 화면, 흰여울, 모모스커피, 짚라인) | 있음 |
| 앱 아이콘 | `img/icon-180.png`, `img/icon-192.png`, `img/icon-512.png` | 있음 |

### 3-3. 영상 (23일차)

| 자산 | 경로 | 상태 |
|---|---|---|
| 숏츠 영상 | (예전 `shorts/remake.mp4`) | 저장소에서 빠짐. `.gitignore`가 `*.mp4`·`*.mov`를 올리지 않음 (10MB 넘는 영상은 포스터 + 외부 링크). 영상 파일 위치 `[확인 필요]` |
| 숏츠 프롬프트 | `shorts/scenes_md/전체_프롬프트.md` (영어, AI 툴용) · `전체_프롬프트_한국어.md` · `scene1~7.md` | 있음. 9:16 1080×1920, 24fps, 7장면, **총 39초** (잘라 낸 영상 길이에 맞춤, b4712ee) |
| 10초 CF `out.mp4` | `video/out.mp4` | `[확인 필요]` (`video/` 폴더 없음) |
| 썸네일 | `[확인 필요]` | 없음 |
| `ocr-orders.csv` | `[확인 필요]` | 없음 |

이번 작업은 결과 화면 구조 정비이고 화면 모양은 바꾸지 않으므로, 위 이미지·영상을 앱에 새로 넣지 않았습니다.

## 4. 완료 기준(체크리스트 3~5개)

- [x] **기존 테스트 유지:** `node tests/run.mjs` 276/276 (작성 당시 243, 오늘 정비·팀원 수정으로 늘어남), `node tests/run-ko.mjs` 156/156, `node tests/run-zh.mjs` 21/21, `tests/ai-values.mjs`·`tests/push.mjs` 통과
- [x] **브라우저 확인 (흐름 2~5단계):** 결과 화면 블록 순서가 `result-screen.md` 2절과 같고, 버튼 줄이 `[다른 곳][처음부터][스탬프]`입니다. ⏱칩이 접힌 요약에 보이고 날씨는 한 줄입니다. [다른 곳]과 카드 바꾸기를 누른 뒤에도 똑같고, 스탬프 여권과 터미널 복귀 알림 상자가 그대로 나옵니다. (고치기 전 코드와 결과 화면 HTML 비교: #20 16장면, #26 48장면 모두 같음)
- [x] **감싸기 없애기:** `renderResult` 감싸기를 16겹(합친 뒤 17겹)에서 **0겹**으로 줄입니다. 16개 파일 모두 `onResult({id, order, before, after})`로 등록하고, `js/` 안에 `renderResult=function`으로 다시 넣는 곳이 하나도 남지 않아야 합니다 (`result-screen.md` 5절). → 회귀 테스트가 확인
- [x] **(더함) 첫 화면·질문 화면도 감싸기 0겹:** `renderHome` 3겹 · `renderQ` 1겹 → `onHome`·`onQuestions` 등록 (#25). 회귀 테스트가 확인

## 5. 오늘 하지 않을 것(제외 범위)

1. ~~**`js/12-result.js` 본문 쪼개기:** `drawResult` 본문은 지금 그대로 두고 다음 단계에서 합니다.~~ → **같은 날 함 (#26).** `drawResult` 84줄 → 9줄, 블록별 함수 10개(`resultChipsHTML`·`resultTimelineHTML`·`resultHeadHTML`·`resultTabsNavHTML`·`resultMapTabHTML`·`resultTlTabHTML`·`resultFoodTabHTML`·`resultMyTabHTML`·`resultWire`·`resultActions`). 화면 HTML은 글자까지 같음
2. **화면 모양·문구 변경:** 색·배치·문구·4개 국어 문구(`js/01-text.js`)는 바꾸지 않습니다. 보이는 결과는 지금과 같아야 합니다. → **오늘 PR 모두 지킴**

## 6. 진행 기록 (2026-12-14)

| PR | 내용 | 확인 |
|---|---|---|
| #20 | 결과 화면 감싸기 17겹 → `onResult` 등록 목록 | 회귀 테스트 4개 추가, 화면 HTML 16장면 비교 |
| #22 | AI 허용값을 서버(`worker/src/values.js`)·페이지 한 곳에서 관리 + 같은지 확인하는 테스트 | `tests/ai-values.mjs` |
| #23 | README 담당표를 JS 전부로, "화면에 무언가 붙이려면" 안내 | README 목록이 `index.html` 순서와 같음 |
| #24 | 덧댄 `-fix` 파일 3개(`16d-visit-fix`·`16f-zh-fix`·`16g-ko-fix`)를 원본에 합침 | 테스트 문장 1,314개 × 단어 읽기 함수 6개 + 단어 목록 5개가 이전과 같음 |
| #25 | 첫 화면·질문 화면도 `onHome`·`onQuestions`, 세 화면이 `screenRun` 하나로 | 회귀 테스트 2개 추가, 화면 흐름 비교 |
| #26 | `drawResult`를 블록별 함수로 나눔 | 화면 HTML 48장면 비교 (시계 고정) |

- 브랜치 흐름: `v2-eunseo`에 코드·스펙 커밋을 나눠 올림 → 최신 `main`에서 `v2-team`을 맞추고 코드 커밋만 옮김 → `v2-team` → `main` PR (병합은 사용자가 함)
- **남은 것:** 꺼진 배너(`js/17-banner-songdo.js`, 등록 `banner-move` 60) 지울지 팀에 물어보기 (`result-screen.md` 7절) · 크루즈 손님 몰림 한 줄(`crowd-step1.md`, 6절 세 가지를 정해야 시작) · `16c-custom-mood.js`·`01-text.js` 긴 줄 (`mvp-audit.md` 부채 3번 나머지)
