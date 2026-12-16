// ESLint 설정: 공통 규칙은 @daracl/lint-config 에서 관리한다.
// 코드 포맷도 ESLint(@stylistic) 가 맡는다(Prettier 미사용). 값은 기존 코드에 맞췄다.
import daracl from '@daracl/lint-config/eslint';

export default daracl(
  {
    vue: false,
    html: false,
    autoImport: false,
    ignores: ['docs/**', 'public/**', 'uitest/**', 'style/**', '.claude/**'],
    // src 기준: 2칸, 큰따옴표, 세미콜론
    format: {
      commaDangle: 'always-multiline',
      arrowParens: true,
      quoteProps: 'as-needed',
    },
  },
  // 큰따옴표가 들어 있는 문자열(HTML 조각 등)은 작은따옴표로 쓴다
  {
    rules: { '@stylistic/quotes': ['error', 'double', { avoidEscape: true }] },
  },
  // 설정 파일은 작은따옴표로 작성돼 있다
  {
    files: ['*.{js,mjs,cjs}'],
    rules: { '@stylistic/quotes': ['error', 'single', { avoidEscape: true }] },
  },
  // CommonJS 로 작성한 예전 esbuild 스크립트
  {
    files: ['build.js', 'test/__mocks__/**'],
    languageOptions: { sourceType: 'commonjs' },
    rules: { '@stylistic/quotes': ['error', 'double', { avoidEscape: true }] },
  },
);
