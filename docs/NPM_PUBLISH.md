# npm 자동 배포 설정

`.github/workflows/publish-npm.yml` 은 ui-grid 의 배포 워크플로와 같은 방식이다 (하네스 `templates/reference/publish-npm.yml`, `NPM_PUBLISH.md` 기준).

## 동작

1. `main` 에 push 할 때마다 마지막 커밋의 `package.json` `version` 과 직전 커밋(`HEAD^`)의 값을 비교한다.
2. **버전이 같으면** 설치 · 검증 · 배포 job 전체를 건너뛴다 (`publish` job 이 skipped).
3. **버전이 바뀌면** Node.js 24 · pnpm(`package.json` 의 `packageManager`) · npm 11 에서 아래를 차례로 실행한다. 하나라도 실패하면 배포하지 않는다.
   - 이미 게시된 버전인지 확인 (`npm view @daracl/toast@<version>`)
   - `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm run typecheck` → `pnpm exec jest --runInBand --ci` → `pnpm run build`
   - `npm publish --access public --ignore-scripts` (위에서 빌드했으므로 `prepack` 의 중복 빌드를 생략)
4. 여러 커밋을 한 번에 push 해도 비교 대상은 마지막 두 커밋이다. 부모가 없는 최초 커밋은 배포하지 않는다.

설치 · 검증 · 빌드는 pnpm, 배포만 npm 으로 한다. ui-grid 와 달리 lint · typecheck 단계를 더했다.

`pnpm-lock.yaml` 을 커밋하고 `pnpm install --frozen-lockfile` 로 설치하므로 의존성 버전이 재현된다. 의존성을 바꾸면 `pnpm install` 로 lockfile 을 같이 갱신해 커밋한다.

로컬 npm 저장소용 `.npmrc`(`@daracl:registry=http://127.0.0.1:4873/`)가 커밋되어 있어도 `ci.yml` · `publish-npm.yml` 은 설치 전에 지우고 npmjs 에서 받는다. lockfile 은 npmjs 에 게시된 버전으로 만들어야 한다.

## 권장: Trusted Publishing (OIDC)

토큰을 저장하지 않는 방식이다.

1. npmjs.com 의 `@daracl/toast` 패키지 **Settings → Trusted Publisher** 에서 GitHub Actions 를 선택한다.
2. organization/user: `daracl`, repository: `ui-toast`, workflow filename: `publish-npm.yml` 을 등록한다. environment 는 비워 둔다.
3. GitHub 저장소에서 Actions 를 활성화한다. 저장소 변수 `NPM_AUTH_MODE` 는 생략하거나 `oidc` 로 둔다. `NPM_TOKEN` 은 필요 없다.
4. 예전 `deploy.yaml` 이 쓰던 `NPM_DEPLOY_TOKEN` secret 은 더 이상 쓰지 않는다. npm 에서 폐기하고 GitHub secret 도 지운다.

- `package.json` 의 `repository.url` 은 실제 저장소(`https://github.com/daracl/ui-toast.git`)와 같아야 한다. 저장소를 옮기면 이 값과 Trusted Publisher 등록을 같이 바꾼다.
- OIDC 가 실패해도 자동으로 토큰 방식을 재시도하지 않는다.
- 공식 안내: https://docs.npmjs.com/trusted-publishers/

## 대안: NPM_TOKEN

Trusted Publishing 을 쓸 수 없을 때만 설정한다.

1. npm 에서 `@daracl/toast` 쓰기 권한이 있는 granular access token 을 발급한다. 패키지의 2FA · 토큰 배포 정책에서 비대화형 배포가 허용되어야 한다.
2. GitHub 저장소 **Settings → Secrets and variables → Actions → Secrets** 에 `NPM_TOKEN` 을 등록한다.
3. 같은 화면의 **Variables** 에 `NPM_AUTH_MODE=token` 을 등록한다.

토큰은 publish 단계에만 전달된다.

## 배포 절차

1. `package.json` 의 `version` 을 새 버전으로 올린다. 이미 게시된 버전은 다시 게시할 수 없다.
2. 커밋하고 `main` 에 push 한다.
3. GitHub **Actions → Publish to npm** 에서 버전 비교와 lint / typecheck / test / build / publish 결과를 확인한다.
4. 버전을 바꾸지 않은 커밋에서는 `publish` job 이 skipped 인지 확인한다.

실패한 배포는 원인을 고친 뒤 해당 실행을 다시 실행할 수 있다. 이미 게시된 실행을 다시 실행하면 "already published" 로 실패한다.

## 품질 게이트와의 관계

- `ci.yml` 은 PR · push 마다 lint · typecheck · test · build · audit 을 돌리고 **배포하지 않는다**.
- `publish-npm.yml` 은 버전이 바뀐 push 에서만 같은 검증을 다시 실행한 뒤 배포한다.

## GitHub Release

`release.yml` 은 `package.json` 의 version 이 바뀐 push 에서 `v<version>` 태그와 Release(자동 생성 노트)를 만든다. 배포와 분리되어 있고 `contents: write` 권한은 이 워크플로에만 있다. 예전 `deploy.yaml` 처럼 `dist.zip` 을 첨부하지는 않는다 (빌드 결과는 npm 패키지에 있다).
