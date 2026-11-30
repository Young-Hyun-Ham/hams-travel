# 우리 가족 전국 여행 제비뽑기
- 대한민국 시, 구, 읍 으로 나눠서 가족 여행을 제비뽑기로 뽑아서 전국을 여행 하도록 진행율 까지 확인 할 수 있다. 
- 데이터는 로컬스토리지로 사용 하기 때문에 캐쉬를 지우면 데이터는 사라진다.

## local 실행방법
```bash
npx vercel dev --listen 3000
```

브라우저에서 `http://localhost:3000`을 여세요. HTML 조각과 JavaScript 모듈은 개발 서버를 통해 불러옵니다.

## 파일 구조

- `index.html` — 페이지 헤더, 진행률, 탭 메뉴
- `views/` — 추첨 화면 `draw.html`, 여행 도감 `checklist.html`, 팝업 `dialogs.html`
- `styles/travel.css` — 공통 스타일과 애니메이션
- `scripts/app.js` — 화면 로딩, 초기화, 탭 전환
- `scripts/` — 추첨 `draw.js`, 여행 도감·메모 `visits.js`, 추첨 기록 `history.js`, 지도 `winner-map.js`, 추천 `recommendations.js`, 백업·복원 `backup.js`
- `scripts/regions.js` — 전국 지역 목록, `scripts/state.js` — 방문 데이터와 브라우저 저장소
- `scripts/sound.js` — 효과음, `scripts/ui.js` — 토스트와 화면 표시용 문자열 처리
- `api/gemini.js` — Gemini 추천 요청을 처리하는 Vercel API
