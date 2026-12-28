# 도크 앤 고 (Dock & Go) — 영도 크루즈 동선 추천

크루즈 관광객에게 남은 정박 시간에 맞춘 영도 동선을 추천하는 웹앱이에요.

## 팀원별 역할과 기여

6조 4명이 만들었어요. 아래 "맡은 일"은 `main`의 커밋 기록을 보고 주로 한 일을 정리한 것이에요. 여러 명이 함께 고친 파일도 많아요.

| 이름 (GitHub 계정) | 주로 맡은 일 | 대표 작업 | 커밋 |
|---|---|---|---:|
| 강은서 (`eunseo305`) | AI 서버 연결, 날씨·크루즈 자동 수집, 출발 알림, 회귀 테스트, 코드 정리 | AI 중계 서버 연결 [`2c6f413`](https://github.com/eunseo305/Dock-N-Go/commit/2c6f413) · 크루즈 일정 자동 갱신 [`391056d`](https://github.com/eunseo305/Dock-N-Go/commit/391056d) · 회귀 테스트와 PR 자동 검사 [`60454a2`](https://github.com/eunseo305/Dock-N-Go/commit/60454a2) · 결과 화면 등록 구조 [`9cb6c76`](https://github.com/eunseo305/Dock-N-Go/commit/9cb6c76) | 140 |
| 김시은 (`khye6985-ctrl`) | 장소·맛집 자료, 실제 이동 시간, 영어 등 손님 글 읽기, 챗봇 답변 고치기, 쇼츠 영상, 설계 문서 | TMAP 실제 길로 이동 시간 계산 [`5e72b2b`](https://github.com/eunseo305/Dock-N-Go/commit/5e72b2b) · 챗봇 500문장 점검 [`744ebd0`](https://github.com/eunseo305/Dock-N-Go/commit/744ebd0) · 엽서 옷차림 [`7ad3367`](https://github.com/eunseo305/Dock-N-Go/commit/7ad3367) · 설계 문서 [`c020ccf`](https://github.com/eunseo305/Dock-N-Go/commit/c020ccf) | 107 |
| 김정아 (`op99977`) | 경로 수정, 관리자 페이지, 챗봇 도고(AI 기항지 팀), 스탬프 여권과 엽서, 크리스마스 테마 | 경로 수정 [`39f2fa8`](https://github.com/eunseo305/Dock-N-Go/commit/39f2fa8) · 관리자 GitHub 로그인 [`4223886`](https://github.com/eunseo305/Dock-N-Go/commit/4223886) · AI 기항지 팀 [`fa7d4f1`](https://github.com/eunseo305/Dock-N-Go/commit/fa7d4f1) · 스탬프 여권 [`752af7b`](https://github.com/eunseo305/Dock-N-Go/commit/752af7b) | 96 |
| 황민수 (`HwangMinSu7`) | 지도·화장실, 맛집 영업시간, 맛집·장소 고르기, "다른 곳" 버튼, 최종 발표 자료 | 화장실·내 위치 [`46d84f5`](https://github.com/eunseo305/Dock-N-Go/commit/46d84f5) · 맛집 영업시간 조사 값 반영 [`e0221ab`](https://github.com/eunseo305/Dock-N-Go/commit/e0221ab) · 맞춤 탭을 맛집 탭으로 합침 [`88e8b1e`](https://github.com/eunseo305/Dock-N-Go/commit/88e8b1e) · "다른 곳" 버튼 [`66c2aa8`](https://github.com/eunseo305/Dock-N-Go/commit/66c2aa8) | 112 |

- 커밋 수: 2026-12-28 `origin/main` 기준. 병합 커밋과 자동 갱신(github-actions)은 빼고, 같은 사람의 제목이 같은 커밋은 한 번만 셌어요. 커밋 크기가 저마다 달라서 기여도 순위는 아니에요.

### 무엇을 왜 바꿨나

| 날짜 | 바꾼 것 | 왜 | 한 사람 | 기록 |
|---|---|---|---|---|
| 12-02 | 글에 근거가 있을 때만 노약자·아이 동반으로 읽음 | AI가 예시 답을 따라 노약자 동반을 넣었음 | 김시은 | [`95b4008`](https://github.com/eunseo305/Dock-N-Go/commit/95b4008) |
| 12-07 | 크루즈 일정을 매일 자동으로 받음 | 코드 설명에는 매일 받는다고 적혀 있었지만 받는 파일이 없었음 | 강은서 | [`391056d`](https://github.com/eunseo305/Dock-N-Go/commit/391056d) |
| 12-07 | 이동 시간을 직선거리 대신 실제 길 거리와 TMAP 예상 시간으로 계산 | 직선거리×1.35와 고정 속도로 셈해서 실제 길 기준이 아니었음 | 김시은 | [`5e72b2b`](https://github.com/eunseo305/Dock-N-Go/commit/5e72b2b) |
| 12-07 | "내 위치"를 휴대폰의 실제 GPS로 바꿈 | 시험용으로 코스 첫 장소를 내 위치처럼 보여 주고 있었음 | 김정아 | [`d2439a1`](https://github.com/eunseo305/Dock-N-Go/commit/d2439a1) |
| 12-10 | 시연용 광고 가게 9곳을 뺌 | 지어낸 가게라 실제 지도에서 찾을 수 없음 | 황민수 | [`c6adcba`](https://github.com/eunseo305/Dock-N-Go/commit/c6adcba) |
| 12-14 | "다른 곳" 버튼이 안 나온 곳으로 돌다가 처음 코스로 돌아오게 함 | 몇 번 누르면 버튼이 잠겼음 | 황민수 | [`5eef10e`](https://github.com/eunseo305/Dock-N-Go/commit/5eef10e) |
| 12-14 | 결과 화면에 기능을 붙이는 방식을 등록 목록(`onResult`)으로 바꿈 | 여러 파일이 같은 함수를 17겹으로 감싸고 있었음 | 강은서 | [`9cb6c76`](https://github.com/eunseo305/Dock-N-Go/commit/9cb6c76) |
| 12-17 | 챗봇 답변을 500문장으로 점검하고 고침 | 영도대교 시간을 물으면 귀항 시간을 답하는 등 묻는 말과 다르게 답했음 | 김시은 | [`744ebd0`](https://github.com/eunseo305/Dock-N-Go/commit/744ebd0) |

## 폴더 구조와 담당

| 폴더·파일 | 하는 일 | 담당 |
|---|---|---|
| `index.html` | 뼈대. CSS와 JS 72개를 정해진 순서대로 불러옴 | ② 화면 |
| `css/style.css` | 기본 디자인 | ② 화면 |
| `css/skin-a.css` | 디자인 A "클린 블루" 덮어쓰기 | ② 화면 |
| `css/skin-cruise.css` | 디자인 "크루즈" (skin-a 위에 덮어씀: 색은 skin-a 그대로, 모양만 크루즈·탑승권 카드) | ② 화면 |
| `css/xmas.css` | 크리스마스 테마 (`js/xmas.js`가 켤 때만) | ② 화면 |
| `worker/` | Cloudflare Worker: AI 중계 + 이용 기록 저장(D1) + 웹 푸시. AI 허용값은 `worker/src/values.js` | ③·④ |
| `admin/` | 관리자 화면 (관리자 전용 Worker가 내보냄, GitHub 로그인) | ④ 데이터·운영 |
| `admin-worker/` | 관리자 전용 Worker (GitHub 팀원 확인, 1시간 자동 로그아웃, 통계 API) | ④ 데이터·운영 |
| `tests/` | 회귀 테스트 (아래 "회귀 테스트") | 모두 |
| `cruises.json` · `foods.json` · `routes.json` · `route-dist.json` · `bus-*.json` · `weather.json` | 크루즈 일정, 맛집, 이동 경로·거리, 버스, 날씨 데이터 | ③·④ |

### JS 파일 (`index.html`에서 불러오는 순서대로)

담당 칸이 비어 있는 파일은 파일 안에 담당이 적혀 있지 않은 것이에요.

**바탕: 문구·데이터·공통**

| 파일 | 하는 일 | 담당 |
|---|---|---|
| `js/xmas.js` | 🎄 크리스마스 테마 스위치 (`index.html` 머리의 `XMAS`: auto·on·off) | |
| `js/00-splash.js` | 로딩 화면 (처음 들어올 때 앱 소개) | ② 화면 |
| `js/01-text.js` | 화면 문구 (한·영·일·중) | ① 기획·콘텐츠 |
| `js/02-places.js` | 영도 관광지 목록 | ① 기획·콘텐츠 |
| `js/03-cruises.js` | 크루즈 입출항 일정, `cruises.json` 불러오기 | ④ 데이터·운영 |
| `js/04-sample-data.js` | 관광지 별점 | ④ 데이터·운영 |
| `js/05-travel.js` | 장소 좌표, 이동시간 계산 (도보·택시·버스) | ③ AI·동선 |
| `js/06-app.js` | 공통 상태(`state`), 도구 함수, 언어 버튼, 화면 전환(`render`), 첫 화면 | ② 화면 |

**손님 글 읽기·질문·추천 엔진**

| 파일 | 하는 일 | 담당 |
|---|---|---|
| `js/07-ai.js` | "AI에게 말로 물어보기": 자유 입력을 질문 답으로 바꿈 (중국어 동행·국적 읽기 포함, `tests/run-zh.mjs`) | ③ AI·동선 |
| `js/07b-ai-hours.js` | 글에서 원하는 코스 길이(몇 시간) 읽기 | ③ AI·동선 |
| `js/08-questions.js` | 질문 화면 (동행·크루즈·관심사, 날짜 선택 줄) | ② 화면 |
| `js/08b-q-hours.js` | "몇 시간 머무를 예정인가요?" 질문 | ② 화면 |
| `js/09-engine.js` | 추천 엔진 (장소 점수, 코스 고르기, 시간표) | ③ AI·동선 |
| `js/09b-now-start.js` | 입항 뒤에 켜면 지금 시각부터 코스를 짬 | ③ AI·동선 |
| `js/10-map.js` | 약도(SVG), 네이버 지도 | ③ AI·동선 |
| `js/10e-no-ads.js` | 시연용 광고(제휴) 가게 9곳을 앱에서 뺌 | ② 화면 |
| `js/11-food.js` | 맛집 목록, `foods.json` 불러오기, 맛집 화면 | ④ 데이터·운영 |
| `js/11b-food-off.js` | 맛집 휴무일 읽기 | |
| `js/11c-food-break.js` | 맛집 브레이크타임을 동선 계산에 반영 | |

**결과 화면** (붙이는 법은 아래 "화면에 무언가 붙이려면")

| 파일 | 하는 일 | 담당 |
|---|---|---|
| `js/12-result.js` | 결과 화면 본문(`drawResult`: 머리·탭 줄·탭 4개·연결·버튼 줄을 `result…HTML` 함수로 나눔)과 등록 목록(`onResult`) | ② 화면 |
| `js/12b-spare-popup.js` | 코스가 일찍 끝나 1시간 이상 남으면 알려 주는 팝업 | ② 화면 |
| `js/12c-review-popup.js` | 앱 후기 팝업과 ⭐ 버튼 | ② 화면 |
| `js/12g-reroll.js` | 🎲 "다른 곳" 버튼: 같은 종류 안에서 장소 바꾸기 | ② 화면 |
| `js/12h-stop-swap.js` | 일정 카드마다 "⇄ 바꾸기" | ② 화면 |
| `js/12d-hours-chip.js` | "내 선택"에 ⏱ 머무는 시간 칩 | ② 화면 |

**맞춤·맛집 고르기, 화장실, 위치, 기록**

| 파일 | 하는 일 | 담당 |
|---|---|---|
| `js/16-custom.js` | 손님이 카테고리를 보고 가고 싶은 곳을 직접 고름 | ③ AI·동선 |
| `js/16b-custom-top10.js` | 음식·카페 구글 맵 리뷰 수 TOP 5 | ③ AI·동선 |
| `js/16c-custom-mood.js` | 손님이 말한 상황("소주 먹고 싶어요")에 맞춰 맛집 추천을 바꿈. 다녀온 곳·빼 달라는 곳 읽기, 한국어 "못 먹는 것" 읽기(`tests/run-ko.mjs`) 포함 | ③ AI·동선 |
| `js/09c-order-words.js` | "A 먹고 B" → 말한 순서대로 코스 짜기 | ③ AI·동선 |
| `js/12e-fill-popup.js` | 시간을 채우려고 넣은 곳이 있으면 알려 주는 팝업 | ② 화면 |
| `js/12f-fill-short.js` | 위 팝업 줄이기 | ② 화면 |
| `js/13b-toilets.js` | 지도에 가까운 공중화장실 5곳 | ③ AI·동선 |
| `js/13e-toilet-names.js` | 공중화장실 이름 번역 | ③ AI·동선 |
| `js/13f-toilet-hours.js` | 공중화장실 개방시간 번역 | ③ AI·동선 |
| `js/13c-myloc.js` | ⌖ 내 위치 버튼 | ③ AI·동선 |
| `js/13d-stats.js` | 이용 기록(접속·코스·후기)을 Worker로 보내기 | ④ 데이터·운영 |
| `js/09d-crowd.js` | 👥 혼잡 분산: 승객 정원 합이 3000명 이상인 날 손님마다 코스를 나눠 추천 (Worker `/crowd`) | ③ AI·동선 |
| `js/09e-even.js` | 고르게 추천: 관심사에 맞는 곳을 먼저 넣고, 같은 순위 안에서 장소가 비슷하게 나오도록 보정 + 손님마다 섞기 | ③ AI·동선 |
| `js/10c-google-links.js` | "네이버 지도" 옆에 "구글 지도" 버튼 | ② 화면 |
| `js/17-banner-songdo.js` | 지도 밑 배너 슬라이드 (지금 꺼져 있음) | ② 화면 |
| `js/xmas-hat-fit.js` | 🎅 배너 산타 모자를 화면 폭에 맞춤 | |
| `js/11d-food-names.js` | 맛집 이름·소개·영업시간 번역 | ④ 데이터·운영 |
| `js/11e-food-addr-en.js` | 맛집 주소 영문 표기 | ③ AI·동선 |
| `js/11f-food-photo.js` | 🍽️ 맛집 사진 (`img/food/`) | |
| `js/16d-custom-hours.js` | 맞춤 탭 장소 밑에 영업시간 | 황민수 |
| `js/12f-tl-hours.js` | 일정 탭 카드에 🕒 영업시간 | 황민수 |
| `js/12e-place-kind.js` | 이름 옆에 "카페", "전망대" 같은 장소 종류 | |
| `js/12d-map-sticky.js` | 지도 탭: 지도와 하위 탭을 위에 고정 | ② 화면 |
| `js/10d-photo-fit.js` | 지도 사진 확대 카드가 밖으로 잘리지 않게 | ② 화면 |

**AI 기항지 팀** (내 컴퓨터에서 AI까지 보려면 아래 "내 컴퓨터에서 AI 서버 켜기")

| 파일 | 하는 일 | 담당 |
|---|---|---|
| `js/18-team.js` | 여행 중에 한 말로 남은 일정을 다시 짜서 제안 | ③ AI·동선 |
| `js/18b-team-chat.js` | AI 팀 문구와 대화 화면, 떠 있는 버튼 | ② 화면 |
| `js/18f-dokgo-fab.js` | 떠 있는 버튼 그림을 마스코트 '독고'로 | |
| `js/18c-team-ask.js` | ✨ AI 가이드: 아무거나 물어보기 (Worker `/ask`) | ③ AI·동선 |
| `js/18d-team-where.js` | 📍 지금 있는 곳을 묻지 않고 찾음 (GPS → 말한 곳 → 일정 시간) | ③ AI·동선 |
| `js/18e-team-spare.js` | ⏰ "1시간 남았는데 뭐 하지?" → 다녀올 곳 카드 | ③ AI·동선 |
| `js/18f-team-addask.js` | 📌 "○○ 가고 싶어" → 정보 + "일정에 추가할까요?" | ③ AI·동선 |
| `js/18g-team-near.js` | 📍 "근처 카페 찾아줘" → 가까운 순 5곳 | ③ AI·동선 |
| `js/18h-team-other.js` | "다른 추천 코스 받고 싶어요" → 바꾸는 방법 안내 (AI 안 부름) | ③ AI·동선 |
| `js/18i-team-faq.js` | 앱 사용법 자주 묻는 질문에 정해진 답 (AI 안 부름) | ③ AI·동선 |

**알림·언어 고침·스탬프·마무리**

| 파일 | 하는 일 | 담당 |
|---|---|---|
| `js/19-return-alert.js` | ⏰ 결과 화면 복귀 알림 상자(`#raBox`), 출발 알림 | ③ AI·동선 |
| `js/19-push.js` | 🔔 웹 푸시 알림 켜기·끄기 (`sw.js`, Worker `/push`) | |
| `js/19b-calendar.js` | 📅 캘린더에 넣기 (웹 푸시가 안 되는 아이폰용) | |
| `js/16e-food-pick.js` | 맞춤 탭 기능을 맛집 탭으로 옮김 | 황민수 |
| `js/16h-place-pick.js` | 맛집 탭 → "맛집·장소" 탭 (영도 장소도 고르기) | ③ AI·동선 |
| `js/20-stamp.js` | 🐦 영도 스탬프 투어 (🛂 스탬프 → 여권): GPS로 장소 3곳(약 50m 안, 넓은 곳 5곳은 150m, 헤일르·바다상점은 들른 가게를 버튼으로 고름) → 갈매기 도고 엽서. 사진은 Worker `/style`(AI)이 옷 색·모자·안경만 읽고 저장 안 함 | ②·③ |
| `js/19e-back-button.js` | 뒤로 가기: 앱을 나가지 않고 전 화면·탭으로 | |
| `js/12i-mysel-fold.js` | 결과 화면 "내 선택" 접기·펴기 | ② 화면 |
| `js/12j-reroll-time.js` | "다른 곳"을 시간에 맞게: 여행 중에는 앞으로 갈 곳만 바꿈 | ② 화면 |
| `js/14-start.js` | 앱 시작: 첫 화면, 크루즈·맛집 데이터 불러오기 | ② 화면 |
| `js/15-weather.js` | 오늘 영도 날씨 → 동선 반영 (기상청 예보, `weather.json`) | ③ AI·동선 |
| `js/15b-weather-fold.js` | 날씨 칸을 한 줄로, 터미널 도착 기한 상자 줄이기 | ③ AI·동선 |
| `js/19d-resume.js` | 결과 화면 이어 보기 (아이폰에서 돌아오면 첫 화면이던 문제) | |

## 함께 지킬 규칙

1. **JS 파일 순서를 바꾸지 마세요.** 뒤 파일이 앞 파일에서 만든 것을 씁니다. 새 파일은 `14-start.js` 바로 위에 넣어요.
   그 아래 네 파일(`14-start.js`, `15-weather.js`, `15b-weather-fold.js`, `19d-resume.js`)은 앱 시작과 그 뒤에 돌아야 해서 일부러 맨 끝에 있어요. `19d-resume.js`는 다른 파일이 바꾼 `render`를 감싸므로 늘 마지막이에요.
2. **모든 파일이 이름을 함께 씁니다.** 다른 파일에 이미 있는 이름(`state`, `t`, `esc`, `PLACES` 등)으로 새 `const`/`let`/`function`을 만들면 앱이 멈춰요. 새 이름을 만들 땐 `Ctrl+Shift+F`로 먼저 검색하세요.
3. **공통 파일(`06-app.js`의 `state`, `01-text.js`의 문구 구조)을 바꿀 땐 팀에 먼저 알려주세요.** 여러 사람의 코드가 함께 쓰는 곳이에요.
4. **화면 함수 `renderHome`·`renderQ`·`renderResult`를 감싸지 마세요** (`const orig=renderResult; renderResult=function(){…}`). 아래 "화면에 무언가 붙이려면"처럼 `onHome`·`onQuestions`·`onResult`로 등록해요. 회귀 테스트가 감싼 곳이 생기면 실패로 알려 줘요.
5. **`main`은 잠겨 있어요** (2026-12-14부터). `main`에 올라가면 Vercel(`yeongdoroot.vercel.app`)과 GitHub Pages가 바로 바뀌는 실제 사이트라서요.
   각자 개인 브랜치에서 작업 → 팀 브랜치 `v2-team`에서 합치고 Vercel 미리보기로 확인 → Pull Request로 `main`에 합쳐요.
6. 확인은 VS Code **Live Server**(`http://127.0.0.1:5500`)로 해요. 파일을 더블클릭해서 열면 `cruises.json`, `foods.json`과 지도가 동작하지 않아요.
7. **제보를 고쳤으면 `tests/cases.mjs`에 그 문장을 한 줄 넣어요.** PR을 올리면 GitHub Actions가 회귀 테스트를 자동으로 돌려요.
8. JS 파일을 고치면 `index.html`의 그 파일 줄 끝 `?v=` 숫자를 하나 올려요. 손님 휴대폰에 남은 예전 파일 대신 새 파일을 받게 하려는 거예요.

## 화면에 무언가 붙이려면

화면 세 개는 각자 그리는 함수가 있고, 다른 파일은 그 함수를 감싸지 않고 **등록**만 해요. 세 화면 모두 `js/06-app.js`의 `screenRun`이 같은 규칙으로 돌려요.

| 화면 | 그리는 함수 | 등록 |
|---|---|---|
| 첫 화면 | `renderHome` (`js/06-app.js`, 본문 `drawHome`) | `onHome` |
| 질문 화면 | `renderQ` (`js/08-questions.js`, 본문 `drawQ`) | `onQuestions` |
| 결과 화면 | `renderResult` (`js/12-result.js`, 본문 `drawResult`) | `onResult` |

결과 화면 예:

```js
// 그리기 전에 할 일 (예: 상태 값 고치기)
onResult({id:"my-check", order:25, before(s,a){ /* ... */ }});
// 그린 뒤에 할 일 (예: 화면에 상자 끼워 넣기). s = 화면(#screen), a = 아래 버튼 줄(#actions)
onResult({id:"my-box", order:75, after(s,a){ /* ... */ }});
```

- `order`가 작은 것부터 실행돼요. `index.html`의 파일 순서와는 상관없어요
- 새 블록은 지금 번호 **사이**에 끼워요 (예: 70과 80 사이면 75). 번호가 겹치면 테스트가 실패해요
- 등록 하나가 오류를 내도 나머지는 계속 실행돼요 (오류는 콘솔에 `onResult 이름`으로 찍힘)
- 추가했으면 `tests/cases.mjs`의 등록 순서 테스트("결과 화면: 그리기 전/그린 뒤 등록 순서", "첫 화면: 그리기 전 등록 순서") 기대값에도 id를 넣어요

첫 화면·질문 화면에 지금 등록된 것 (모두 그리기 전):

- 첫 화면: 10 `team-reset` AI 팀 대화 지우기 (18b) → 20 `crowd-unlock` 혼잡 분산 잠금 풀기 (09d) → 30 `stats-new` 이용 기록 보내고 새로 시작 (13d)
- 질문 화면: 10 `team-hide` AI 팀 버튼 숨기기 (18b)

결과 화면에 지금 등록된 순서:

| 그리기 전 (before) | 그린 뒤 (after) |
|---|---|
| 10 `weather-fill` 오늘 날씨 채우기 (15-weather) | 10 `review-btn` ⭐ 후기 버튼 (12c) |
| 15 `reroll-unpin` 다른 곳 출발 시각 고정 풀기 (12j) | 20 `reroll-btn` 이전 → 🎲 다른 곳 (12g) |
| 20 `hours-reset` 머무는 시간이 바뀌면 경로 비우기 (12d-hours-chip) | 30 `swap-wire` 일정 카드 바꾸기 버튼 (12h) |
| 30 `swap-close` 넣기 상자가 열려 있으면 바꾸기 상자 닫기 (12h) | 40 `hours-chip` ⏱ 칩 (12d-hours-chip) |
| 40 `reroll-pref` 선택이 바뀌면 경로 비우기 (12g) | 50 `stats` 이용 기록 (13d) |
| | 60 `banner-move` 배너를 탭 위로 (17) |
| | 70 `tl-hours` 🕒 영업시간 (12f-tl-hours) |
| | 80 `map-sticky` 지도 고정 위치 (12d-map-sticky) |
| | 90 `team-ship` AI 팀 버튼 (18b) |
| | 100 `return-alert` 복귀 알림 상자 (19-return-alert) |
| | 110 `stamp-btn` 후기 → 🛂 스탬프 (20-stamp) |
| | 120 `mysel-fold` 내 선택 접기 (12i) |
| | 130 `weather-box` 날씨 상자 넣기 (15-weather) |
| | 140 `weather-fold` 날씨 한 줄로 (15b) |
| | 150 `terminal-box-hide` 도착 기한 상자 숨기기 (15b) |
| | 160 `resume-save` 이어 보기 저장 (19d) |

순서에 숨은 약속: 후기 버튼(10)이 있어야 스탬프(110)가 그 자리를 차지하고, ⏱칩(40)이 먼저 붙어야 접힌 요약(120)에 들어가고, 저장(160)은 늘 맨 끝이에요.

## 회귀 테스트

예전에 제보돼서 고친 것("할머니랑 스시", "카페 갔다가 파스타" 등)이 다시 망가지지 않았는지 확인해요. 설치할 것 없이 Node만 있으면 돼요.

```
node tests/run.mjs
```

- 브라우저 없이 `index.html`과 같은 순서로 `js/*.js`를 불러와서, 손님 글 → 단어 찾기 → 추천 코스를 계산해요 (`tests/env.mjs`)
- AI 서버는 부르지 않아요 (무료 한도를 쓰지 않음). 그래서 AI가 실패했을 때의 길을 확인해요
- 크루즈는 2027-01-01 ADORA MAGIC CITY(10:00~22:00)로 고정해요
- 모든 경우에 승선 마감 전 터미널 복귀, 문 열기 전 도착 없음도 같이 확인해요
- 경우 추가: `tests/cases.mjs`에 `{ name, src(출처), text(손님 글), check }` 한 덩어리. 아직 못 고친 버그는 `known`을 붙이면 ⚠로만 보여요
- PR마다 자동 실행: `.github/workflows/tests.yml`

## AI 채점 (지움)

2026-12-09에 AI 무료 한도를 쓰는 AI 채점(`tests/ai-eval.mjs`, `tests/ai-cases.mjs`)을 지웠어요. 한 번 돌릴 때마다 하루 한도의 약 4분의 1을 써서요.
지금까지 채점으로 고친 프롬프트·단어 목록은 코드에 그대로 남아 있어요. 다시 필요하면 git 기록에서 되살릴 수 있어요.

## 내 컴퓨터에서 AI 서버 켜기 (AI 기항지 팀·AI에게 말로 물어보기)

앱을 `localhost`나 `127.0.0.1`로 열면 AI 기항지 팀은 `http://127.0.0.1:8788/chat`을 불러요(`js/18-team.js` TEAM_URL). 이 서버가 꺼져 있으면 AI 없이 **단어로 읽어요**(대화에 "단어로 읽음"으로 표시, 브라우저 콘솔에 `[team] AI 서버에 연결하지 못해 단어로 읽음` 경고). 연결이 거부되면 15초를 기다리지 않고 바로 단어로 넘어가요.

1. Node.js(18 이상)를 설치해요
2. `worker` 폴더에서 Cloudflare에 로그인해요: `npx wrangler login` (Workers AI는 Cloudflare 계정의 AI를 쓰기 때문에 내 컴퓨터에서도 로그인이 필요해요)
3. `worker` 폴더에서 서버를 켜요: `npx wrangler dev --port 8788`
4. 다른 창에서 앱을 `http://127.0.0.1:포트/`로 열어요 (Live Server 등)

- 따로 넣을 환경변수는 없어요. 허용 주소(`ALLOWED_ORIGINS`)는 `worker/wrangler.jsonc`에 있고, `localhost`·`127.0.0.1`은 코드에서 따로 허용해요 (`worker/src/index.js`)
- 이용 기록 저장(D1)은 내 컴퓨터에서는 임시 저장소를 써요. 실제 기록과 섞이지 않아요 `[확인 필요: wrangler 버전에 따라 다를 수 있음]`
- 배포된 사이트는 `https://yeongdo-ai.yeongdoroot.workers.dev/`를 불러요(`js/07-ai.js` AI_PROXY)
- AI 서버를 배포하는 법: [`worker/배포-안내.md`](worker/배포-안내.md) (`main`에 푸시해도 자동으로 배포되지 않아요)

## 관리자 페이지 처음 설정

관리자 주소: `https://yeongdo-admin.yeongdoroot.workers.dev/` (예전 주소 `…vercel.app/admin/` 으로 들어가도 이쪽으로 넘어가요)
관광객 화면에는 운영자 메뉴가 없어요. 기록은 `worker/`의 Cloudflare Worker가 D1 데이터베이스에 저장하고(이름·연락처 같은 개인정보는 받지 않음),
관리자 화면과 통계는 `admin-worker/`의 관리자 전용 Worker가 따로 맡아요.

**로그인:** "GitHub로 로그인" → 이 GitHub 저장소(`eunseo305/yeongdo_root`)에 **초대된 팀원만** 들어와요. 로그인 1시간 뒤 자동 로그아웃.
- 팀원 추가·삭제: GitHub 저장소 → Settings → Collaborators 에서 초대하거나 빼기 (코드 수정 필요 없음)
- GitHub에는 아이디 확인만 요청하고(저장소·코드 권한은 요청 안 함), 확인한 뒤 GitHub 토큰은 바로 버려요
- 팀원 모두 GitHub 계정에 2단계 인증을 켜 두는 걸 권해요

**처음 한 번만 설정** (Node 필요)

1. GitHub OAuth 앱 만들기 (저장소 주인 계정으로): GitHub → 오른쪽 위 프로필 → Settings → Developer settings → OAuth Apps → **New OAuth App**
   - Application name: `영도 루트 관리자` / Homepage URL: `https://yeongdo-admin.yeongdoroot.workers.dev`
   - Authorization callback URL: `https://yeongdo-admin.yeongdoroot.workers.dev/api/auth/callback`
   - 만든 뒤 **Client ID**를 `admin-worker/wrangler.jsonc`의 `GITHUB_CLIENT_ID`에 넣고, **Generate a new client secret**으로 나온 값은 다음 단계에서 써요 (저장소에 쓰지 마세요)
2. `admin-worker` 폴더에서
   - `npx wrangler secret put GITHUB_CLIENT_SECRET` → 1번의 Client Secret 붙여넣기
   - `npx wrangler secret put SESSION_SECRET` → 아무 긴 글자 (예: 비밀번호 생성기로 만든 40자). 바꾸면 모두 로그아웃돼요
   - `npx wrangler deploy`
3. 예전 관광객용 Worker 정리 (`worker` 폴더에서): `npx wrangler secret delete ADMIN_TOKEN` 후 `npx wrangler deploy`

설정값이 빠져 있으면 관리자 기능은 열리지 않고 막혀 있어요.

### 내 컴퓨터에서 데모로 보기 (배포 없음)

Node.js(22.5 이상, [nodejs.org](https://nodejs.org)에서 LTS 설치)만 있으면 돼요. `admin-worker` 폴더에서:

- `node demo.mjs` → http://localhost:8787/ 에 데모가 떠요 (데이터는 빈 상태, 끄려면 Ctrl+C)
- `node demo.mjs --fetch` → 실제 이용 기록을 읽어 와서 띄워요 (읽기만 함, 먼저 `npx wrangler login`으로 이 프로젝트 Cloudflare 계정에 로그인 필요)

데모에서는 "GitHub로 로그인"을 누르면 GitHub 확인 없이 바로 `demo`로 들어가요 (내 컴퓨터 주소에서만 되는 기능).

표(visits·plans·reviews)는 Worker가 처음 요청 때 알아서 만들어요.
로컬(Live Server)에서 테스트한 기록은 통계에 섞이지 않게 보내지 않아요. 로컬에서도 보내려면 주소 끝에 `?stats=1`.
QR마다 주소 끝에 `?src=이름`(예: `?src=terminal-qr`)을 붙이면 어디서 들어왔는지도 쌓여요.
