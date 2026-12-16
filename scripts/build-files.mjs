// 빌드 산출물 정리 (ui-grid · ui-dialog 의 scripts/build-files.mjs 기준). cpx · rimraf 를 대신한다.
//   dts          : src 의 손으로 쓴 선언(*.d.ts)을 dist 로 복사
//   unmin        : dist/unmin 을 dist 로 복사 (development 산출물 병합)
//   clean-unmin  : dist/unmin 삭제
//   html         : public/index.html 을 dist 로 복사
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

// 출력 경로에 링크가 있으면 저장소 밖에 쓸 수 있으므로 중단한다.
function assertNotLink(target) {
  try {
    if (lstatSync(target).isSymbolicLink()) throw new Error(`출력 경로에 링크를 사용할 수 없습니다: ${target}`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

function copyFile(input, output) {
  assertNotLink(output);
  mkdirSync(dirname(output), { recursive: true });
  copyFileSync(input, output);
}

function copyTree(source, destination, filter = () => true) {
  if (!existsSync(source)) return;
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const input = join(source, entry.name);
    const output = join(destination, entry.name);
    assertNotLink(output);
    if (entry.isDirectory()) copyTree(input, output, filter);
    else if (filter(entry.name)) copyFile(input, output);
  }
}

export function buildFiles(command) {
  assertNotLink(dist);
  const unmin = join(dist, "unmin");
  if (command === "dts") copyTree(join(root, "src"), dist, (name) => name.endsWith(".d.ts"));
  else if (command === "unmin") copyTree(unmin, dist);
  else if (command === "clean-unmin") rmSync(unmin, { recursive: true, force: true });
  else if (command === "html") copyFile(join(root, "public", "index.html"), join(dist, "index.html"));
  else throw new Error(`지원하지 않는 작업: ${command}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) throw new Error("작업 하나만 지정하세요. (dts | unmin | clean-unmin | html)");
  buildFiles(process.argv[2]);
}
