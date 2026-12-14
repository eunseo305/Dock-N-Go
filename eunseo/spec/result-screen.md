# 결과 화면 스펙 (result-screen)

- 작성일: 2026-12-14 · 브랜치 `v2-eunseo`
- 근거: `spec/mvp-audit.md` 부채 1번 · 코드 직접 읽음 (`js/12-result.js` 322줄 `renderResult` + 감싸는 파일 15개)
- 상태: **정비 완료 (2026-12-14)**: 감싸기 17겹 → 0겹, 모두 `onResult` 등록. 아래 3절 표가 실제 등록 id·번호

## 1. 지금 구조 (문제)

`renderResult(s,a)`를 파일 15개가 차례로 감쌈(`const orig=renderResult; renderResult=function(){…}`).
`15b-weather-fold.js`는 두 번 감싸서 **감싸기는 모두 16겹**.
정비 직전 `main`을 합치며 `12j-reroll-time.js`(그리기 전만)가 더해져 **17겹**이었음.

- 실행 순서는 `index.html`의 `<script>` 순서로만 정해짐. 어디에도 적혀 있지 않음
- 순서가 바뀌면 에러 없이 기능이 빠지거나 틀어짐 (아래 4절)
- `tests/env.mjs`는 화면을 그리지 않음 → **지금 테스트는 결과 화면을 전혀 확인하지 못함**

## 2. 화면에 보이는 블록 (위 → 아래)

| # | 블록 | 선택자 | 누가 그리나 | 비고 |
|---|---|---|---|---|
| 1 | 코스 이름 | `.course-name` | 12-result | |
| 2 | 영도 날씨 한 줄 | `.wxauto` | 15-weather 넣음 → 15b가 한 줄로 줄임 | 예보 없으면 줄이지 않음 |
| 3 | AI 안내 · 문 닫음 · 원하는 곳 없음 문구 | `p.muted` | 12-result | 있을 때만 |
| 4 | 터미널 도착 기한 상자 | `.alert` | 12-result → 15b가 숨김 | 경고(`.over`)가 있을 때만 보임 |
| 5 | 터미널 복귀 알림 상자 | (raBoxHTML) | 19-return-alert | `.mysel` 바로 앞에 넣음 |
| 6 | 내 선택 (접힘) | `.mysel` | 12-result → 12d-hours-chip이 ⏱칩 추가 → 12i가 접음 | |
| 7 | 배너 | `.yj-slider` | 12-result → 17이 탭 위로 옮김 | **지금 꺼져 있음** (2026-12-11) |
| 8 | 탭 줄 (지도·일정·맛집·맞춤) | `#rtabs` | 12-result | |
| 9 | 지도 탭 | `#tab-map` | 12-result | 장소 고르기 줄, 지도, 코스/화장실 하위 탭 |
| 10 | 일정 탭 | `#tab-tl` | 12-result → 12f-tl-hours가 카드마다 🕒영업시간 추가 · 12h가 바꾸기 버튼 연결 | |
| 11 | 맛집 탭 | `#tab-food` | 12-result | |
| 12 | 맞춤 탭 | `#tab-my` | 12-result | |
| 13 | 데모 안내 | `.demo` | 12-result | |

**아래 버튼 줄(`#actions`)**: `[다른 곳 #rerollBtn] [처음부터 #againBtn] [스탬프 #stampBtn]`

- 12-result가 `[이전 #backBtn][처음부터]`를 그림
- 12c가 `[후기 #reviewBtn]`를 붙임
- 12g가 `#backBtn`을 `#rerollBtn`로 바꿈
- 20-stamp가 `#reviewBtn`을 `#stampBtn`로 바꿈 (코스가 없으면(`lastR.none`) 후기 버튼이 남음)

**화면 밖**: 18b-team-chat의 AI 팀 배 버튼(떠 있는 버튼)이 보임

## 3. 감싸기 16겹: 하는 일과 순서

**그리기 전** (바깥부터, 즉 `index.html`에서 아래쪽 파일부터 실행)

| 순서 | 등록 id (order) | 파일 | 하는 일 |
|---|---|---|---|
| B1 | `weather-fill` (10) | 15-weather | `applyAutoWeather()`: 오늘 날씨를 `state.a.weather`에 채움 |
| B1.5 | `reroll-unpin` (15) | 12j-reroll-time | 경로가 없으면(처음 코스) "다른 곳" 출발 시각 고정(`state.rerollPin`)을 풂 |
| B2 | `hours-reset` (20) | 12d-hours-chip | 머무는 시간이 바뀌었으면 고쳐 둔 경로(`state.route`) 비움 |
| B3 | `swap-close` (30) | 12h-stop-swap | 넣기 상자가 열려 있으면 바꾸기 상자 닫음 |
| B4 | `reroll-pref` (40) | 12g-reroll | `rerollPrefCheck()`: 선택(날씨 포함)이 바뀌었으면 경로 비움 |

**그린 뒤** (안쪽부터, 즉 `index.html`에서 위쪽 파일부터 실행)

| 순서 | 파일 | 하는 일 |
|---|---|---|
| | | 등록 id (order): A1 `review-btn`(10) · A2 `reroll-btn`(20) · A3 `swap-wire`(30) · A4 `hours-chip`(40) · A5 `stats`(50) · A6 `banner-move`(60) · A7 `tl-hours`(70) · A8 `map-sticky`(80) · A9 `team-ship`(90) · A10 `return-alert`(100) · A11 `stamp-btn`(110) · A12 `mysel-fold`(120) · A13 `weather-box`(130) · A14 `weather-fold`(140) · A15 `terminal-box-hide`(150) · A16 `resume-save`(160) |
| A1 | 12c-review-popup | `#reviewBtn` 붙이기, 후기 팝업 타이머 |
| A2 | 12g-reroll | `#backBtn` → `#rerollBtn` |
| A3 | 12h-stop-swap | `swapWire()` 일정 카드 바꾸기 버튼 연결 |
| A4 | 12d-hours-chip | 배 칩 뒤에 ⏱ 머무는 시간 칩 |
| A5 | 13d-stats | `statsPlan()` 이용 기록 |
| A6 | 17-banner-songdo | 배너를 탭 줄 위로 (배너가 꺼져 있어 지금은 하는 일 없음) |
| A7 | 12f-tl-hours | 일정 카드에 🕒 영업시간 줄 |
| A8 | 12d-map-sticky | 지도 붙박이 위치 다시 계산 |
| A9 | 18b-team-chat | AI 팀 배 버튼 보이기 |
| A10 | 19-return-alert | 복귀 알림 상자, 기한 지났으면 `.alert .over` 제거, `raTick`, `pnAuto` |
| A11 | 20-stamp | `#reviewBtn` → `#stampBtn` |
| A12 | 12i-mysel-fold | 내 선택 접기 |
| A13 | 15-weather | 날씨 상자를 `.course-name` 뒤에 넣음 |
| A14 | 15b (접기) | 날씨 상자를 한 줄로 |
| A15 | 15b (기한 상자) | `.alert` 숨김 (경고만 남김) |
| A16 | 19d-resume | `rsSave()` 마지막 상태 저장 |

## 4. 순서에 숨은 약속 (깨지면 소리 없이 틀어짐)

1. **B1 → B4**: 날씨를 먼저 채워야 `rerollPrefCheck`가 바뀐 날씨를 봄
2. **A1 → A11**: 후기 버튼이 있어야 스탬프가 그 자리를 차지함. 반대면 버튼이 4개가 됨
3. **base → A2**: `#backBtn`이 있어야 다른 곳 버튼으로 바뀜
4. **A4 → A12**: ⏱칩이 먼저 붙어야 접힌 요약에 머무는 시간이 들어감
5. **A13 → A14**: 날씨 상자가 있어야 접을 수 있음
6. **A10 → A15**: 복귀 알림이 `.over`를 먼저 지우면 기한 상자가 통째로 숨겨짐
7. **A16은 맨 끝**: 모든 변경이 끝난 상태를 저장
8. 여러 감싸기가 `renderResult`를 **다시 부름** (12g·12h·15·18b) → 매번 16겹 전체가 다시 실행되어야 함

## 5. 바꿀 구조 (제안)

`js/12-result.js`에 등록 목록 하나를 둠.

```js
// 12-result.js
const RESULT_HOOKS=[];                       // {id, order, before?, after?}
function onResult(h){RESULT_HOOKS.push(h)}
function renderResult(s,a){
  const hs=[...RESULT_HOOKS].sort((x,y)=>x.order-y.order);
  hs.forEach(h=>{try{h.before?.(s,a)}catch(e){console.error(h.id,e)}});
  drawResult(s,a);                           // 지금 본문 그대로
  hs.forEach(h=>{try{h.after?.(s,a)}catch(e){console.error(h.id,e)}});
}
```

각 파일은 감싸는 대신 `onResult({id:"weather", order:130, before:…, after:…})`로 등록함.

- `order`는 3절 순서표를 그대로 옮김 (10 간격: A1=10 … A16=160). before는 B1→B4 순서가 같도록 따로 정함
- **`index.html` 순서와 상관없이** 실행 순서가 숫자로 고정됨. 새 블록은 번호 사이에 끼우면 됨
- 한 블록이 오류를 내도 나머지는 계속 실행됨. 지금도 일부 파일은 `try`로 감싸고 있음
- `renderResult` 이름과 인자는 그대로 둠 → 다른 곳에서 부르는 코드는 고칠 필요 없음

## 6. 지킬 것 · 확인 방법

- [x] `node tests/run.mjs` 262/262 (정비 전 258 + 새 테스트 4), `run-ko.mjs` 156/156, `run-zh.mjs` 21/21
- [x] **새 회귀 테스트** (`tests/cases.mjs`): 감싸는 파일 없음 · 그리기 전/뒤 id 순서가 3절 표와 같음 · 번호 겹침 없음. "이렇게 추천한 이유" 테스트는 본문이 옮겨 간 `drawResult`도 보도록 고침
- [x] 브라우저에서 확인 (정비 전 코드와 결과 화면 HTML을 16장면 비교, 모두 같음: ko·en × 코스 없는 배·있는 배 × 첫 화면·다른 곳 2번·일정 탭·머무는 시간 변경. 콘솔 오류 없음): 블록 순서 2절과 같음, 버튼 줄 `[다른 곳][처음부터][스탬프]`, ⏱칩이 접힌 요약에 보임, 날씨 한 줄, 다른 곳·카드 바꾸기 누른 뒤에도 같음
- [x] 한 번에 다 옮기지 않음: 안쪽 파일부터 3번에 나눠 옮기고 매번 테스트 (안쪽부터 옮기면 중간 단계에서도 실행 순서가 같음)

## 7. 이번에 안 하는 것

- 화면 모양·문구 변경 없음 (보이는 결과는 지금과 똑같아야 함)
- 꺼진 배너(A6) 삭제 여부는 팀에 물어본 뒤 결정
- `12-result.js` 본문 쪼개기는 다음 단계 → **2026-12-14 함**: `drawResult`를 2절 블록 순서대로 `resultChipsHTML`·`resultTimelineHTML`·`resultHeadHTML`·`resultTabsNavHTML`·`resultMapTabHTML`·`resultTlTabHTML`·`resultFoodTabHTML`·`resultMyTabHTML`·`resultWire`·`resultActions`로 나눔. 화면 HTML은 나누기 전과 글자까지 같음 (시계 고정, 48장면 비교)
