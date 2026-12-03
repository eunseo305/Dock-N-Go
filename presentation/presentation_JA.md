# 영도 관리자 데모 열기

바탕화면의 `영도 관리자 데모 열기.cmd` 파일이 하는 일을 정리한 문서예요.

## 이 파일이 하는 일

관리자 페이지를 **내 컴퓨터에서만** 띄워서 미리 보는 데모예요.
실제 사이트에 올리는(배포) 게 아니라서 다른 사람은 볼 수 없어요.

## 여는 방법

1. 바탕화면의 `영도 관리자 데모 열기.cmd`를 더블클릭해요.
2. 검은 창이 뜨고, 잠시 뒤 브라우저가 자동으로 열려요.
   - 주소: <http://localhost:8787/>
3. 화면의 **"GitHub로 로그인"** 버튼을 누르면 바로 `demo` 계정으로 들어가요.
   (데모에서만 이렇게 바로 들어가져요.)

## 끄는 방법

- 검은 창에서 `Ctrl + C`를 누르거나, 검은 창을 닫으면 꺼져요.

## 알아 두면 좋은 점

- **이미 켜져 있을 때** 또 열면 "이미 데모가 켜져 있어요"라고 알려 줘요.
  그럴 땐 브라우저에서 <http://localhost:8787/> 를 열면 돼요.
- **데이터**: `admin-worker` 폴더에 `demo-data.sql` 파일이 있으면 그 내용을 복사해서 보여 주고, 없으면 빈 표로 시작해요.
  데모에서 바뀐 내용은 끄면 사라지고, 실제 기록은 건드리지 않아요.
- **실제 이용 기록으로 보고 싶을 때**: `admin-worker` 폴더에서 `node demo.mjs --fetch`를 실행하면 Cloudflare에서 실제 기록을 읽어 와서 띄워요.
  (먼저 `npx wrangler login`으로 Cloudflare에 로그인해 둬야 해요. 읽기만 하고 원본은 바꾸지 않아요.)
- Node.js 22.5 이상이 설치되어 있어야 해요.

## 파일 내용 (참고)

```bat
@echo off
chcp 65001 >nul
title Yeongdo Root Admin Demo
cd /d "C:\Users\admin\yeongdo_root\admin-worker"
"C:\Program Files\nodejs\node.exe" demo.mjs --open
pause
```

- `cd /d ...` → 프로젝트의 `admin-worker` 폴더로 이동
- `node.exe demo.mjs --open` → 데모를 켜고 브라우저도 열기
- `pause` → 끝난 뒤 창이 바로 닫히지 않게 잡아 두기
