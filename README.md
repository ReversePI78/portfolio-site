# iPortfolio 기반 취업 홈페이지

Unity 게임 클라이언트 개발자 취업용 단일 페이지입니다. 홈, 이력서, 자기소개서, 포트폴리오, 연락처를 스크롤하거나 왼쪽 목차로 이동해 읽을 수 있습니다.

## 새 컴퓨터에서 작업 시작하기

새 컴퓨터에서 GitHub 저장소를 작업 대상으로 선택하거나, 복제한 `portfolio-site` 폴더를 로컬 AI 에이전트에서 엽니다. 그 상태에서 **“처음 시작할 때 세팅 해줘”**라고 요청하면 [AGENTS.md](AGENTS.md)의 절차에 따라 설치, 로컬 실행, Dyad 가져오기를 진행합니다. 아직 저장소를 열지 않았다면 요청에 [저장소 URL](https://github.com/ReversePI78/portfolio-site)도 포함합니다.

## 공개 사이트 공유

공유 주소: **https://reversepi78.github.io/portfolio-site/**

이 주소를 보내면 다른 사람이 브라우저에서 포트폴리오를 볼 수 있습니다. 로컬 개발 서버나 Dyad를 켜둘 필요는 없습니다.

- 링크 위치: 저장소의 **Settings → Pages → Visit site** 또는 위 공유 주소를 사용합니다.
- 자동 갱신: 수정 내용을 GitHub의 main 브랜치에 올리면 [배포 작업](https://github.com/ReversePI78/portfolio-site/actions/workflows/deploy-pages.yml)이 npm ci와 npm run build를 실행하고 dist/를 게시합니다.
- 배포 상태: GitHub **Actions → GitHub Pages 배포**에서 확인합니다. 성공한 뒤 공개 사이트를 새로고침하면 변경 내용이 표시됩니다.
- 수동 재배포: 같은 작업의 **Run workflow**에서 main을 선택합니다.
- 배포 설정: **Settings → Pages → Build and deployment → Source**는 **GitHub Actions**를 사용합니다. 배포 절차는 [deploy-pages.yml](.github/workflows/deploy-pages.yml)에 있습니다.
- dist/는 빌드 결과이므로 저장소에 직접 추가하지 않습니다.

## 내용 채우기

- `index.html`에서 `[이름]`처럼 대괄호로 표시된 안내 문구를 실제 내용으로 바꿉니다. 이름은 왼쪽 프로필과 홈에 각각 표시됩니다.
- 프로필 사진 위치와 GitHub·YouTube 아이콘 옆의 HTML 주석에 사진과 주소를 넣는 방법이 적혀 있습니다. 주소를 넣기 전까지 아이콘은 이동하지 않습니다.
- 프로젝트를 추가할 때는 포트폴리오 섹션의 `<div class="col-md-6 col-lg-4">` 열 전체를 복사합니다. 스크린샷을 넣을 때는 `project-media` 안의 자리표시를 `img`로 바꿉니다.
- 연락처에는 공개할 이메일과 소셜 주소를 입력합니다. 사이트에 메시지 전송 폼은 없습니다.

## 실행

- 의존성 설치: npm install
- 로컬 미리보기: npm run dev
- 정적 파일 빌드: npm run build
- 빌드 미리보기: npm run preview

메인 페이지의 A4 가로형 PDF는 빌드 시 `index.html`에서 생성되어 `dist/downloads/portfolio.pdf`에 포함됩니다. PDF 레이아웃은 `tools/portfolio-pdf.scss`에 있으며, 홈페이지와 동일한 색상 토큰을 사용합니다. 개발 미리보기에서도 PDF를 생성합니다. Linux에서는 설치된 의존성에 포함된 Chromium을 사용하며, macOS와 Windows에서 작업할 때는 기본 위치에 Google Chrome이 설치되어 있어야 합니다.

## 스타일 수정

- 사이트 스타일의 진입점은 `assets/scss/main.scss`입니다. 섹션별 `_*.scss` 파일에서 스타일을, `_tokens.scss`에서 색상·글꼴·반응형 기준을 수정합니다.
- 개발 미리보기에서는 Vite가 SCSS를 처리합니다. 정적 빌드는 `dist/assets/css/main.css`를 생성하므로 배포 결과에는 Sass가 필요하지 않습니다.
- Bootstrap과 Bootstrap Icons의 CSS는 `assets/vendor/`에 있는 원본을 그대로 사용합니다.

## Dyad에서 열기

Import App에서 이 폴더를 선택하세요. 파일을 원래 폴더에서 사용하도록 설정하고, 설치 명령은 npm install, 시작 명령은 npm run dev로 사용합니다.

## 출처와 무료판 사용 조건

- 원본: https://bootstrapmade.com/iportfolio-bootstrap-portfolio-websites-template/
- 라이선스: https://bootstrapmade.com/license/
- 공식 ZIP 내려받은 날짜: 2026-11-28
- ZIP SHA-256: 2035716ad98a7a432a2cac73c011d52a3b13739796d01d865663749a16110665
- 원본의 BootstrapMade 및 FolioPage 출처 표기와 `Readme.txt`를 유지합니다.
