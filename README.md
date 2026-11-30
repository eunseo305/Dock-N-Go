# 영도 루트 (Yeongdo Route)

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
| `js/14-start.js` | 앱 시작 | ② 화면 |
| `admin/` | 관리자 화면 (관리자 전용 Worker가 내보냄, 비밀번호 + 인증 앱 코드) | ④ 데이터·운영 |
| `admin-worker/` | 관리자 전용 Worker (인증 앱 코드 확인, 로그인 잠금, 통계 API) | ④ 데이터·운영 |
| `worker/` | Cloudflare Worker: AI 중계 + 이용 기록 저장(D1) + 관리자 통계 | ③·④ |

## 함께 지킬 규칙

1. **JS 파일 순서를 바꾸지 마세요.** 뒤 파일이 앞 파일에서 만든 것을 씁니다. 새 파일은 `14-start.js` 바로 위에 넣어요.
2. **모든 파일이 이름을 함께 씁니다.** 다른 파일에 이미 있는 이름(`state`, `t`, `esc`, `PLACES` 등)으로 새 `const`/`let`/`function`을 만들면 앱이 멈춰요. 새 이름을 만들 땐 `Ctrl+Shift+F`로 먼저 검색하세요.
3. **공통 파일(`06-app.js`의 `state`, `01-text.js`의 문구 구조)을 바꿀 땐 팀에 먼저 알려주세요.** 여러 사람의 코드가 함께 쓰는 곳이에요.
4. 각자 **자기 브랜치**에서 작업하고, Pull Request로 `main`에 합쳐요. `main`에 올라가면 Netlify가 자동으로 사이트를 업데이트해요.
5. 확인은 VS Code **Live Server**(`http://127.0.0.1:5500`)로 해요. 파일을 더블클릭해서 열면 `cruises.json`, `foods.json`과 지도가 동작하지 않아요.

## 관리자 페이지 처음 설정

관리자 주소: `https://yeongdo-admin.yeongdoroot.workers.dev/` (예전 주소 `…vercel.app/admin/` 으로 들어가도 이쪽으로 넘어가요)
관광객 화면에는 운영자 메뉴가 없어요. 기록은 `worker/`의 Cloudflare Worker가 D1 데이터베이스에 저장하고(이름·연락처 같은 개인정보는 받지 않음),
관리자 화면과 통계는 `admin-worker/`의 관리자 전용 Worker가 따로 맡아요.

**로그인:** 관리자 비밀번호 + 휴대폰 인증 앱(Google Authenticator 등)의 6자리 코드
- 관리자마다 인증 앱 키가 따로 있어요. 같은 곳에서 5번 틀리면 15분 동안 막히고, 로그인 1시간 뒤 자동 로그아웃돼요. 한 번 쓴 코드는 다시 못 써요.

`admin-worker` 폴더에서 한 번만 (Node 필요):

1. `npx wrangler secret put ADMIN_TOKEN` → 관리자 비밀번호 입력 (코드나 저장소에 쓰지 마세요)
2. `node make-totp.js 이름1 이름2 이름3 이름4` → 관리자별 **설정 키**와 `TOTP_SECRETS` 값이 나와요
   - 각 관리자에게 자기 설정 키만 따로 전해 주세요 (여러 사람이 보는 단톡방 등에 올리지 마세요)
   - 관리자는 인증 앱에서 **+ → 설정 키 입력** → 이름은 아무거나, 키 붙여넣기, 유형 **시간 기준**
3. `npx wrangler secret put TOTP_SECRETS` → 2번 맨 아래 줄을 그대로 붙여넣기
4. `npx wrangler deploy`
5. 예전 관광객용 Worker 정리 (`worker` 폴더에서): `npx wrangler secret delete ADMIN_TOKEN` 후 `npx wrangler deploy`

관리자가 바뀌거나 휴대폰을 잃어버리면 2·3번을 다시 해요 (전원 새 키를 받는 게 가장 간단). `TOTP_SECRETS`에서 빠진 관리자는 로그인해 있어도 바로 끊겨요.
비밀번호를 바꾸면(1번 다시 실행) 로그인해 있던 사람도 모두 바로 로그아웃돼요.
### 내 컴퓨터에서 데모로 보기 (배포 없음)

Node.js(22.5 이상, [nodejs.org](https://nodejs.org)에서 LTS 설치)만 있으면 돼요. `admin-worker` 폴더에서:

- `node demo.mjs` → http://localhost:8787/ 에 데모가 떠요 (데이터는 빈 상태, 끄려면 Ctrl+C)
- `node demo.mjs --fetch` → 실제 이용 기록을 읽어 와서 띄워요 (읽기만 함, 먼저 `npx wrangler login`으로 이 프로젝트 Cloudflare 계정에 로그인 필요)

처음 실행하면 데모용 비밀번호와 인증 앱 키를 만들어 화면에 보여 주고 `.dev.vars`에 저장해요 (깃에 안 올라가고, 실제 배포에는 안 쓰여요).
인증 앱에서 **+ → 설정 키 입력** → 키 붙여넣기, 유형 **시간 기준** → 데모 페이지에 비밀번호와 6자리 코드를 넣으면 들어가져요.

표(visits·plans·reviews)는 Worker가 처음 요청 때 알아서 만들어요.
로컬(Live Server)에서 테스트한 기록은 통계에 섞이지 않게 보내지 않아요. 로컬에서도 보내려면 주소 끝에 `?stats=1`.
QR마다 주소 끝에 `?src=이름`(예: `?src=terminal-qr`)을 붙이면 어디서 들어왔는지도 쌓여요.
