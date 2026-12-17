# POP! PARTY

각자 스마트폰으로 방 코드 또는 QR 코드로 접속해 즐기는 20종 미니게임 파티 웹앱입니다.

## 로컬 실행
- Windows: `start-party.bat` 더블클릭
- 터미널:
  ```bash
  npm install
  npm run build
  npm start
  ```
- 브라우저에서 `http://localhost:3001` 접속 (같은 Wi-Fi의 폰은 로비 QR 코드로 입장)

## Render 배포 (Blueprint)
1. [Render Dashboard](https://dashboard.render.com) → **New +** → **Blueprint**
2. 이 GitHub 리포지토리(`pop-party`) 선택 후 **Apply**
3. 배포 완료 후 발급된 `https://...onrender.com` 주소로 바로 플레이

## 추후 앱(Capacitor) 패키징 시
- `.env`에 배포된 서버 주소를 지정해 빌드:
  ```env
  VITE_SERVER_URL=https://your-service.onrender.com
  ```
