// Stylelint 설정: 공통 규칙은 @daracl/lint-config 에서 관리한다(SCSS).
export default {
  extends: ['@daracl/lint-config/stylelint'],
  overrides: [
    {
      files: ['**/*.scss'],
      rules: {
        // 아래 규칙은 자동 수정하면 배포 CSS 가 달라지므로 기존 표기를 그대로 둔다
        // word-wrap
        'property-no-deprecated': null,
        // 6자리 색상값(#ffffff)
        'color-hex-length': null,
      },
    },
  ],
};
