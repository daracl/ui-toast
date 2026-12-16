// Jest 설정 (ui-grid 기준 : ts-jest + jsdom)
const packageJson = require('./package.json');

module.exports = {
  verbose: true,
  testEnvironment: 'jest-environment-jsdom',
  testMatch: ['<rootDir>/test/**/*.test.ts'],
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: './tsconfig.test.json' }],
  },
  moduleNameMapper: {
    // 스타일 import 는 jsdom 에서 의미가 없으므로 빈 모듈로 바꾼다.
    '\\.(css|scss)$': '<rootDir>/test/__mocks__/styleMock.js',
  },
  // src 의 APP_VERSION 은 빌드할 때 vite 가 주입한다.
  globals: {
    APP_VERSION: packageJson.version,
  },
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
};
