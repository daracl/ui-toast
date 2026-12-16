# 보안 점검 보고서 — @daracl/toast

- 점검일: 2026-12-16, 기준 커밋 `01907d6` (변경 전)
- 기준: OWASP (XSS · HTML Injection, DOM 기반 XSS, 취약한 구성요소), GitHub Actions 보안 권장 사항
- 구분: **확인됨** = 테스트나 실행으로 실제 동작을 확인함 / **잠재** = 앱이 신뢰하지 않는 값을 넣어야 성립함

## 요약

| ID | 항목 | 심각도 | 구분 | 수정 |
| --- | --- | --- | --- | --- |
| SEC-01 | `title` · `text` 의 HTML 삽입 (`innerHTML`) | High | 확인됨 | 수정 (기본 sanitize) |
| SEC-02 | `textColor` · `duration` 의 style 속성 주입 | High | 확인됨 | 수정 |
| SEC-03 | `style` · `position` 이 프로토타입 키로 class 생성 | Low | 확인됨 | 수정 |
| SEC-04 | text 안의 `.dt-close` 로 닫기 동작 가로채기 | Low | 확인됨 | 수정 |
| SEC-05 | 수명주기 : 두 번 닫기 · 두 번 destroy 시 예외, 남는 타이머 | Low | 확인됨 | 수정 |
| SEC-06 | 런타임 `dependencies` 에 빌드 도구 (esbuild, typescript) | Medium | 확인됨 | 수정 |
| SEC-07 | 개발 의존성 취약점 84건 (critical 2, high 38) | Medium | 확인됨 | 수정 — moderate 3건 남음 |
| SEC-08 | 개발 서버 `host: "0.0.0.0"` | Low | 확인됨 | 수정 |
| SEC-09 | 배포 워크플로 : 검증 없는 배포, 장기 토큰, 권한 미지정, 실패하는 단계 | High | 확인됨 | 수정 (워크플로 교체) |

이 라이브러리는 데이터를 저장 · 전송하지 않는다.

## SEC-01 `title` · `text` HTML 삽입

- 위치: 변경 전 `Toast#addItem` — title · text 를 template 문자열에 넣어 `toastElement.innerHTML = html`.
- 영향: toast 는 오류 메시지 · 서버 응답 · 사용자 입력을 그대로 보여 주는 용도로 많이 쓴다. `<img src=x onerror=…>` 가 들어오면 페이지 origin 에서 스크립트가 실행된다 (DOM 기반 XSS).
- 개선: DOM 을 `createElement` 로 만들고, 문자열은 `@daracl/core/utils` 의 `sanitizeHtml`(허용 목록, `<template>` 로 파싱)을 거쳐 추가한다. `<br/>` · `<b>` · `<a>` 같은 서식은 유지된다 (README 예제 호환). `Node` 를 넘기면 그대로 추가한다.
- **동작 변경**: text 에 `form` · `input` · `button` · `svg` · `on*` 속성을 넣던 사용은 제거된다. 이전 동작이 필요하면 `sanitize: false`, 다른 sanitizer 를 쓰려면 `sanitize: 함수`.
- 검증: `test/security.test.ts` — 페이로드 11종 × text / title. 수정 전 코드에서 실패하는 것을 확인했다.

## SEC-02 `textColor` · `duration` 속성 주입

- 위치: 변경 전 `` `style="color:${item.textColor};"` ``, `` `style="animation: progressAnimation ${item.duration}s;"` ``.
- 영향: `textColor: 'red;"><img src=x onerror=…>'` 로 속성을 탈출해 요소를 넣을 수 있고, `;background:url(…)` 로 외부 요청을 만들 수 있다. 색을 사용자 설정 · 서버 값에서 받는 앱에서 성립한다.
- 개선: `element.style.color`, `style.animationDuration` 으로만 지정한다 (잘못된 값은 브라우저가 버린다). `duration` 은 숫자로 바꾸고 숫자가 아니거나 0 이하이면 3초.
- 함께 고친 오류: inline animation 이 SCSS 에 없는 keyframes 이름(`progressAnimation`)으로 덮어써 진행 막대가 움직이지 않았다. 이제 시간만 지정하고 이름은 SCSS(`daraclProgressAnimation`)를 따른다.
- 검증: `security.test.ts` › textColor 3건, duration 1건.

## SEC-03 프로토타입 키

- `styleClassMap[style]`, `position` 맵에 `constructor` 를 넣으면 함수 소스가 class 문자열에 들어갔다. `hasOwnProperty` 로 허용 목록만 쓴다. 검증 4건.

## SEC-04 닫기 버튼 가로채기

- `toastElement.querySelector(".dt-close")` 는 본문이 닫기 버튼보다 앞에 있어 text 안의 `.dt-close` 를 먼저 잡았다 (sanitize 는 `class` 를 허용한다). 만든 버튼을 직접 참조한다. 검증 1건.

## SEC-05 수명주기

- 같은 항목을 두 번 `hide` 하면 개수가 어긋나 다른 항목이 남아 있어도 wrapper 가 지워졌다. `destroy()` 를 두 번 호출하거나 외부에서 요소를 지우면 `removeChild` 가 예외를 냈다. `destroy()` 뒤에도 항목 타이머가 남아 `hideCallback` 이 호출됐다.
- 개선: 닫는 중인 항목은 무시, `parentNode` 확인, destroy 에서 남은 타이머 정리.
- 검증: `test/toast.test.ts` 8건.

## SEC-06 런타임 의존성

- 게시된 0.0.10 의 `dependencies` 에 `esbuild` · `typescript` 가 있어 **이 패키지를 설치하는 모든 앱에 빌드 도구와 esbuild 의 설치 스크립트 · 바이너리가 함께 설치됐다**. `pnpm audit --prod` 1건(esbuild 개발 서버 advisory)도 여기서 나왔다.
- 개선: `dependencies` 는 `@daracl/ui-style` 만. `typescript` 는 devDependencies, `esbuild` 는 제거 (vite 가 포함).
- `@daracl/core` peerDependency 를 `^0.0.13` → `^0.0.15` 로 올렸다 (`sanitizeHtml` 사용, devDependencies 와 같은 버전). 0.0.x 의 `^` 는 해당 patch 버전만 허용하므로 소비 앱도 core 0.0.15 가 필요하다.
- 검증: `pnpm audit --prod` 0건.

## SEC-07 개발 의존성

- 변경 전 `pnpm audit` 84건 (critical 2, high 38, moderate 37, low 7). 대부분 쓰이지 않는 webpack 시절 도구(`babel-loader`, `css-loader`, `html-webpack-plugin`, `rollup-plugin-postcss` 등)와 `cpx@1`(오래된 chokidar 계열)에서 나왔다.
- 개선: ui-grid · ui-dialog 기준으로 정리. 쓰이지 않는 도구 11개 제거, `cpx` · (설치돼 있지 않던) `rimraf` 는 `scripts/build-files.mjs` 로 대체, `vite-plugin-banner` 는 rollup `output.banner` 로 대체, vite 5 → 7. 테스트용으로 `ts-jest` · `jest-environment-jsdom` 추가.
- 남은 3건 (moderate, 개발 도구): `minimatch@10.2.6`(eslint 10.6.0 하위) 2건, `glob@7.2.3`(jest 29 하위) 1건. major 가 달라 범위 안에서 올릴 수 없다. ui-grid · ui-dialog 와 같은 상태다.
- `rimraf` 가 의존성에 없어 `clean:unmin` 이 실패하던 것도 함께 해소됐다.

## SEC-08 개발 서버

- `server.host: "0.0.0.0"` 은 같은 네트워크의 다른 기기에 소스를 노출한다. `127.0.0.1` 과 `server.fs.strict` 로 바꿨다. `visualizer({ open: true })` (빌드할 때마다 브라우저 실행)도 제거했다.

## SEC-09 GitHub Actions

| 항목 | 이전 `deploy.yaml` | 변경 후 |
| --- | --- | --- |
| 실행 조건 | main push 마다 배포 시도 | `publish-npm.yml` : **package.json version 이 바뀐 push 만** |
| 검증 | lint · typecheck · build (테스트 없음) | 미게시 버전 확인 → lint → typecheck → test → build |
| 인증 | 장기 토큰 `NPM_DEPLOY_TOKEN` 을 job 전체 env 로 노출하고 `~/.npmrc` 에 기록 | **OIDC Trusted Publishing**(기본) 또는 `NPM_TOKEN` 을 publish 단계에만 임시 파일로 전달 |
| 권한 | 지정 없음 (저장소 기본값) | `contents: read`, publish job 만 `id-token: write`, release 만 `contents: write` |
| checkout | 자격 증명 유지 | `persist-credentials: false` |
| Release | `actions/create-release@v1`(보관된 액션), 존재하지 않는 step 출력(`extract_version_name`)을 써서 **항상 실패** → 뒤의 npm 배포도 실행되지 않음 | `release.yml` : `gh release create` (ui-grid 방식) |
| PR 검증 | 없음 | `ci.yml` : lint · typecheck · test · build · audit (배포 안 함) |
| 동시 실행 | 제한 없음 | `concurrency` 지정 |

- 남은 일 (사용자): npmjs.com 에 Trusted Publisher 등록, `NPM_DEPLOY_TOKEN` 폐기. 절차는 `docs/NPM_PUBLISH.md`.
- 액션은 태그(`@v5`, `@v6`)로 고정돼 있다. 커밋 SHA 고정은 적용하지 않았다 (ui-grid · ui-dialog 와 같은 상태).
- **GitHub Actions 실제 실행은 하지 않았다** (push 안 함).

## 위험으로 분류하지 않은 것

- `hideCallback` 은 앱 코드 (신뢰 경계 안). `sanitize: false` 는 명시적 opt-out.
- core `sanitizeHtml` 이 `img`(http/https) · `style`(`url()` · position 제외) · `class` 를 허용하는 것은 core 정책이다. 외부 값으로 외부 이미지 요청(추적 픽셀)이 가능하다. 필요하면 `sanitize` 함수로 더 좁히거나 `Node` 로 넘긴다.
- `width` · `zIndex` 는 CSSOM 대입이라 다른 선언을 넣을 수 없다.
