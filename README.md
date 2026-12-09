# 도크 앤 고 (Dock & Go) — 영도 크루즈 동선 추천

크루즈 관광객에게 남은 정박 시간에 맞춘 영도 동선을 추천하는 웹앱이에요.

## 폴더 구조와 담당

| 파일 | 하는 일 | 담당 |
|---|---|---|
| `index.html` | 뼈대. CSS와 JS 파일을 순서대로 불러옴 | ② 화면 |
| `css/style.css` | 기본 디자인 | ② 화면 |
| `css/skin-a.css` | 디자인 A "클린 블루" 덮어쓰기 | ② 화면 |
| `js/01-text.js` | 화면 문구 (한·영·일·중) | ① 기획·콘텐츠 |
| `js/02-places.js` | 영도 관광지 목록 | ① 기획·콘텐츠 |
| `js/03-cruises.js` | 크루즈 입출항 일정, `cruises.json` 불러오기 | ④ 데이터·운영 |
| `js/04-sample-data.js` | 장소 별점 시연 데이터 | ④ 데이터·운영 |
| `js/05-travel.js` | 장소 좌표, 이동시간 계산 | ③ AI·동선 |
| `js/06-app.js` | 공통 상태(state), 도구 함수, 화면 전환, 첫 화면 | ② 화면 |
| `js/07-ai.js` | "AI에게 말로 물어보기" | ③ AI·동선 |
| `js/08-questions.js` | 질문 화면 | ② 화면 |
| `js/09-engine.js` | 추천 엔진 (코스 고르기, 시간표) | ③ AI·동선 |
| `js/10-map.js` | 약도, 네이버 지도, 광고 식당 | ③ AI·동선 |
| `js/11-food.js` | 맛집 목록, `foods.json` 불러오기 | ④ 데이터·운영 |
| `js/12-result.js` | 결과 화면 | ② 화면 |
| `js/13d-stats.js` | 이용 기록(접속·코스·후기)을 Worker로 보내기 | ④ 데이터·운영 |
| `js/18-team.js` | AI 기항지 팀: 여행 중에 한 말로 남은 일정을 다시 짜서 제안 (내 컴퓨터에서 AI까지 보려면 `worker` 폴더에서 `npx wrangler dev --port 8788`) | ③ AI·동선 |
| `js/18b-team-chat.js` | AI 기항지 팀 문구와 대화 화면 | ② 화면 |
| `js/18d-team-where.js` | 📍 AI 기항지 팀이 지금 있는 곳을 묻지 않고 찾음 (GPS → 손님이 말한 곳 → 일정 시간) | ③ AI·동선 |
| `js/18e-team-spare.js` | ⏰ "1시간 남았는데 뭐 하지?" → 승선 시각 안에 다녀올 곳 카드 + 일정에 넣기 버튼, AI 가이드가 설명 | ③ AI·동선 |
| `js/18f-team-addask.js` | 📌 "모모스커피 가고싶어" → 영업시간·소개·도착 시각 + "일정에 추가할까요?" 버튼 | ③ AI·동선 |
| `js/18c-team-ask.js` | ✨ AI 가이드: 대화창에서 GPT처럼 아무거나 물어보기 (앞 대화 기억, 답이 써지는 게 바로 보임). Worker의 `/ask` | ③ AI·동선 |
| `js/14-start.js` | 앱 시작 | ② 화면 |
| `admin/` | 관리자 화면 (관리자 전용 Worker가 내보냄, GitHub 로그인) | ④ 데이터·운영 |
| `admin-worker/` | 관리자 전용 Worker (GitHub 팀원 확인, 1시간 자동 로그아웃, 통계 API) | ④ 데이터·운영 |
| `worker/` | Cloudflare Worker: AI 중계 + 이용 기록 저장(D1) + 관리자 통계 | ③·④ |

## 함께 지킬 규칙

1. **JS 파일 순서를 바꾸지 마세요.** 뒤 파일이 앞 파일에서 만든 것을 씁니다. 새 파일은 `14-start.js` 바로 위에 넣어요.
2. **모든 파일이 이름을 함께 씁니다.** 다른 파일에 이미 있는 이름(`state`, `t`, `esc`, `PLACES` 등)으로 새 `const`/`let`/`function`을 만들면 앱이 멈춰요. 새 이름을 만들 땐 `Ctrl+Shift+F`로 먼저 검색하세요.
3. **공통 파일(`06-app.js`의 `state`, `01-text.js`의 문구 구조)을 바꿀 땐 팀에 먼저 알려주세요.** 여러 사람의 코드가 함께 쓰는 곳이에요.
4. 각자 **자기 브랜치**에서 작업하고, Pull Request로 `main`에 합쳐요. `main`에 올라가면 Vercel(`dockngo.vercel.app`)과 GitHub Pages가 자동으로 사이트를 업데이트해요.
5. 확인은 VS Code **Live Server**(`http://127.0.0.1:5500`)로 해요. 파일을 더블클릭해서 열면 `cruises.json`, `foods.json`과 지도가 동작하지 않아요.
6. **제보를 고쳤으면 `tests/cases.mjs`에 그 문장을 한 줄 넣어요.** PR을 올리면 GitHub Actions가 회귀 테스트를 자동으로 돌려요.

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

## AI 채점

진짜 AI 서버(`worker/`)에 손님 글을 보내 AI가 얼마나 맞게 읽는지 점수를 내요. 프롬프트나 단어 목록을 고친 뒤 전후를 비교할 때 써요.

```
node tests/ai-eval.mjs            # 전체 (문장 23개 = AI 23번)
node tests/ai-eval.mjs --only 회  # 글에 "회"가 들어간 문장만
node tests/ai-eval.mjs --lang en  # 영어 문장만
node tests/ai-eval.mjs --save     # 결과를 tests/ai-eval-results/에 저장 (git에는 안 올라감)
```

- "AI 답"(서버가 준 그대로)과 "최종"(앱이 단어 찾기로 고친 뒤 화면에 쓰는 값)을 따로 채점해요
- 항목: 누구랑, 관심사, 먹고 싶은 것, AI가 고른 가게(태그로 확인)
- 같은 문장도 돌릴 때마다 AI 답이 조금씩 달라요. 한 번 결과보다 여러 번의 흐름을 보세요
- AI 무료 한도(하루 10,000 Neurons)를 써요. PR마다 자동으로 돌리지 않고, 발표·시연 날에는 돌리지 않아요
- 문장 추가: `tests/ai-cases.mjs`에 `{ text, lang, comp, int, moods, pick }` 한 덩어리

## 내 컴퓨터에서 AI 서버 켜기 (AI 기항지 팀·AI에게 말로 물어보기)

앱을 `localhost`나 `127.0.0.1`로 열면 AI 기항지 팀은 `http://127.0.0.1:8788/chat`을 불러요(`js/18-team.js` TEAM_URL). 이 서버가 꺼져 있으면 AI 없이 **단어로 읽어요**(대화에 "단어로 읽음"으로 표시, 브라우저 콘솔에 `[team] AI 서버에 연결하지 못해 단어로 읽음` 경고). 연결이 거부되면 15초를 기다리지 않고 바로 단어로 넘어가요.

1. Node.js(18 이상)를 설치해요
2. `worker` 폴더에서 Cloudflare에 로그인해요: `npx wrangler login` (Workers AI는 Cloudflare 계정의 AI를 쓰기 때문에 내 컴퓨터에서도 로그인이 필요해요)
3. `worker` 폴더에서 서버를 켜요: `npx wrangler dev --port 8788`
4. 다른 창에서 앱을 `http://127.0.0.1:포트/`로 열어요 (Live Server 등)

- 따로 넣을 환경변수는 없어요. 허용 주소(`ALLOWED_ORIGINS`)는 `worker/wrangler.jsonc`에 있고, `localhost`·`127.0.0.1`은 코드에서 따로 허용해요 (`worker/src/index.js`)
- 이용 기록 저장(D1)은 내 컴퓨터에서는 임시 저장소를 써요. 실제 기록과 섞이지 않아요 `[확인 필요: wrangler 버전에 따라 다를 수 있음]`
- 배포된 사이트는 `https://yeongdo-ai.yeongdoroot.workers.dev/`를 불러요(`js/07-ai.js` AI_PROXY)

## 출발 알림 웹 푸시 처음 설정 (탭을 닫아도 오는 알림)

크루즈로 돌아갈 시간 알림(`js/19-return-alert.js`)을 탭을 닫아도 받게 해요. 서버 코드는 `worker/src/push.js`이고, 1분마다 Cron이 보낼 때가 된 알림을 보내요.

1. 키 만들기 (한 번만): 저장소 맨 위 폴더에서 `node scripts/vapid-keys.mjs` → `VAPID_PUBLIC`·`VAPID_PRIVATE` 두 값이 나와요 (`VAPID_PRIVATE`는 저장소·채팅에 올리지 마세요. 키를 바꾸면 이미 켠 알림은 다시 켜야 해요)
2. `worker` 폴더에서:
   - `npx wrangler secret put VAPID_PUBLIC` → 1번의 VAPID_PUBLIC 붙여넣기
   - `npx wrangler secret put VAPID_PRIVATE` → 1번의 VAPID_PRIVATE 붙여넣기
   - `npx wrangler deploy` (Cron `* * * * *`도 같이 올라가요)
3. 확인: 안드로이드 크롬에서 결과 화면 → [🔔 출발 알림 받기] → 허용 → 안내 문구가 "탭을 닫거나 화면을 꺼도…"로 바뀌면 등록된 거예요
- 키를 넣기 전에는 예전처럼 페이지가 열려 있을 때만 알려요 (오류 없음)
- 아이폰은 사파리에서 **홈 화면에 추가**한 앱에서만 웹 푸시가 돼요 (iOS 16.4 이상). 사파리 탭에서는 알림 상자 밑에 추가하는 순서가 나와요
- 테스트: `node tests/push.mjs` (암호화·서명·시각 계산·AI 귀항 코치)
- **AI 귀항 코치** (`worker/src/coach.js`): 출발 30분 전·출발 시각 알림 본문 아래에 AI(Workers AI)가 손님 상황(출발할 곳·가는 방법과 시간·동행·날씨)에 맞춰 쓴 조언 한 문장을 붙여요. 시각은 코드가 계산하고 AI는 문장만 써요. 지어낸 숫자·다른 언어·6초 넘는 답은 버리고 원래 문구만 보내요. 탭을 닫았을 때는 Cron이 푸시를 보낼 때, 페이지가 열려 있을 때·알림 시험은 `POST /coach`로 붙여요. 바꾼 뒤에는 `npx wrangler deploy`가 필요해요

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
