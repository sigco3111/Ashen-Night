# 잿빛 밤 · 고도화판 (Ashen Night · 비공식 한국어 고도화판)

밤마다 땅에서 올라오는 기계 무리를 궤도 폭격으로 밀어내는 1인칭 기갑 슈터입니다. 브라우저에서 바로 하고,
내려받은 HTML 파일 하나로도 돌아갑니다. 원작 **Ashen Night 1.0.0**(s1974565)에 없는 것들을 더한 비공식
고도화판이며, 비상업·출처 표기 조건(PolyForm Noncommercial 1.0.0)을 그대로 따릅니다.

- 바로 하기: https://sigco3111.github.io/Ashen-Night/play/ashen-night.html
- 원작: https://github.com/s1974565/Ashen-Night
- 만든 사람: Jinyoung Jeong (기획·밸런스·연출·지형·이야기), 코드 대부분 Claude Opus 5.6

## 이 판에 더한 것

### 주간 도전 (Weekly challenge)
매주 월요일 0시에 전장·난이도·기체·폭격 편성이 바뀝니다. 같은 주에는 누구나 같은 시드의 같은 판을 하고,
상점 없이 정해진 기체로 나갑니다. 점수로 S / A / B / C 등급이 나오고, 주마다 최고 기록을 8주까지 남깁니다.
이야기를 끝내지 않아도 처음부터 열려 있습니다.

### 전적과 업적 (Record)
치른 전투, 이긴 밤, 누적 처치, 싸운 시간, 부른 폭격을 모든 판에서 합산해 남기고, 그 위에 업적 11종이 붙습니다
(첫 밤, 일곱 밤, 백·천·만 처치, 궤도 사격, 무사, 열 번째 파도, 귀환, S등급, 다섯 전장). 처음 화면의 `전적`에서 봅니다.

### 알집충 (Eggback)
죽으면 도약충 세 마리가 튀어나오는 지원형 개체입니다. 자유 전투 6웨이브부터 만날 수 있습니다.

## 원작에서 그대로인 것
일곱 밤의 이야기, 선택과 그 결과, 적 21종과 궤도 폭격 14종의 수치, 난이도, 세이브 형식, 화면과 소리.
자세한 구조는 원작의 `docs/`를 그대로 두었습니다([개발](docs/DEVELOPMENT.md), [구조](docs/ARCHITECTURE.md),
[인수인계](docs/HANDOVER.md)).

## 조작
데스크톱 브라우저(WebGL2)에서 마우스와 키보드로 합니다. 이동 `WASD`, 시점 마우스, 주무기 좌클릭, 로켓 우클릭,
돌진 `Shift`, 점프 `Space`, 폭격 코드 방향키, 폭격 취소 `X`, 전체 지도 `Tab`, 일시 정지 `Esc`.

## 빌드
```
npm ci
npm run typecheck
npm test
node build.mjs --min   # dist/index.html 한 파일
```
`node build.mjs --min && cp dist/index.html play/ashen-night.html` 로 배포본을 갱신합니다.

## 라이선스와 출처
- 원작 코드·이야기·그림: Jinyoung Jeong, PolyForm Noncommercial License 1.0.0 (`LICENSE.md`).
- 라이브러리·폰트·녹음: `THIRD_PARTY_NOTICES.md`.
- 이 판은 원작자와 무관한 비공식 개조판입니다. 원작자 요청이 있으면 내립니다.
