# portfolio-site 에이전트 지침

웹사이트의 구성, 내용, 디자인을 수정할 때는 [AI_RULES.md](AI_RULES.md)를 먼저 읽습니다.

## 새 컴퓨터에서 처음 시작하기

사용자가 **“처음 시작할 때 세팅 해줘”** 또는 같은 뜻으로 요청하면 아래 절차를 실행합니다. 대상은 사용자가 작업할 로컬 컴퓨터와 비공개 저장소 `ReversePI78/portfolio-site`의 `main` 브랜치입니다. 설치 확인부터 Dyad의 미리보기까지 진행하고, 사용자 조작이 필요한 단계만 넘깁니다.

1. **설치 상태를 확인합니다.** 운영체제와 아키텍처를 확인하고 `git --version`, `node --version`, `npm --version`을 실행합니다. Windows PowerShell에서 필요하면 `npm.cmd`를 사용합니다. Dyad는 설치된 앱 목록 또는 공식 기본 경로와 실행 상태를 확인합니다. 누락된 도구나 프로젝트 요구 버전보다 낮은 Node.js만 설치합니다. Node.js 요구 버전은 `package.json`의 `engines.node`를 따릅니다. 파일을 읽기 전이라면 Node.js 22.12 이상인 LTS를 설치합니다. Git과 Node.js는 OS에 맞는 [공식 Git 설치 방법](https://git-scm.com/downloads), [공식 Node.js 설치 방법](https://nodejs.org/en/download)을 따릅니다. Dyad는 [공식 릴리스](https://github.com/dyad-sh/dyad/releases)에서 OS와 아키텍처에 맞는 안정판을 설치합니다. 설치 후 명령을 찾지 못하면 새 셸을 열어 다시 확인합니다.
2. **GitHub 작업 사본을 준비합니다.** 현재 폴더가 해당 저장소인지 `git rev-parse --show-toplevel`과 `git remote get-url origin`으로 확인합니다. 이미 복제된 저장소가 있으면 그 폴더를 사용합니다. 최신 상태가 필요하고 작업 트리가 깨끗하며 `main`에 있다면 `git pull --ff-only origin main`을 실행합니다. 로컬 변경이나 브랜치 충돌이 있으면 보존하고 상태를 알립니다. 아직 없다면 쓰기 가능한 작업 폴더에 `git clone https://github.com/ReversePI78/portfolio-site.git`을 실행합니다. 비공개 저장소이므로 `ReversePI78` 또는 이미 접근 권한이 있는 GitHub 계정을 사용합니다. 인증이 필요하면 공식 로그인 화면까지 진행하고 사용자가 인증을 마치면 이어서 진행합니다.
3. **의존성과 빌드를 확인합니다.** `package.json`과 `package-lock.json`이 있는 저장소 루트에서 `npm ci`를 실행합니다. 이미 잠금 파일에 맞춰 설치된 의존성은 재사용할 수 있습니다. 이어서 `npm run build`의 성공 및 `dist/index.html` 생성을 확인합니다. 프로젝트 파일이나 잠금 파일이 예상과 다르게 바뀌면 변경 내용을 확인하고 보고합니다.
4. **Dyad에 같은 폴더를 등록합니다.** 지원되는 데스크톱 제어로 Dyad를 열고, 이미 같은 폴더가 등록돼 있으면 기존 앱을 엽니다. 처음이면 **Import App → Local Folder → Select Folder**에서 2단계의 저장소 루트를 선택합니다. 복제본에서 수정값을 바로 커밋할 수 있도록 **Copy to the dyad-apps folder**를 해제합니다. **Advanced options**에서 설치 명령은 `npm install`, 시작 명령은 `npm run dev`로 지정하고 **Import**를 누릅니다. 별도로 켠 이 프로젝트의 개발 서버가 있다면 Dyad의 서버가 시작되기 전에 직접 켠 서버만 종료합니다. [Dyad 프로젝트 가져오기 안내](https://www.dyad.sh/docs/guides/importing)
5. **실행을 검증합니다.** Dyad의 **Preview**에 첫 화면이 표시되는지 확인합니다. 데스크톱 제어를 지원하지 않는 환경이면 의존성 설치와 빌드까지 완료하고, `npm run dev`가 출력한 로컬 주소에서 페이지 응답을 확인합니다. 이 경우 Dyad 등록 및 Preview 확인은 남은 단계로 표시하고 4단계의 폴더 경로와 버튼 이름을 안내합니다. 다른 컴퓨터나 클라우드에서 실행하는 세션만 제공된다면, 사용자가 작업할 컴퓨터에서 에이전트를 실행해야 한다고 안내합니다.

설치는 사용자 요청 범위에 해당하는 도구만 대상으로 합니다. 필요한 OS 승인이나 계정 인증은 사용자가 직접 처리합니다. 프로젝트 원격 주소, 공개 여부, 배포 및 결제 설정은 이 시작 절차에서 바꾸지 않습니다. 완료 시 사용한 프로젝트 경로, 빌드 결과, Dyad 등록 및 Preview 확인 여부를 짧게 보고합니다.
