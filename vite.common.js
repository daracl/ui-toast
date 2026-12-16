import path from 'path';
import packageJson from './package.json';

export const topBanner = `/*!
* ${packageJson.name} v${packageJson.version}
* Copyright 2023-${new Date().getUTCFullYear()} darainfo;
* Licensed ${packageJson.license}
*/`;

const moduleName = 'daracl.toast';

export const MODULE_NAME = moduleName;

/** 공통 asset 설정 */
export const createAssetFileNames = (isProd) => {
  return (assetInfo) => {
    if ((assetInfo.names ?? [assetInfo.name]).some((name) => name?.endsWith('.css'))) {
      return isProd ? `${MODULE_NAME}.min.[ext]` : `${MODULE_NAME}.[ext]`;
    }
    return 'assets/[name].[ext]';
  };
};

export const commonConfig = {
  // Vite 기본값(none)이 Rollup 배너까지 제거하지 않도록 배포 라이선스를 보존한다.
  esbuild: { legalComments: 'inline' },

  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@t': path.resolve(__dirname, 'src/types'),
    },
    extensions: ['.js', '.jsx', '.ts', '.tsx'],
  },

  define: {
    APP_VERSION: JSON.stringify(packageJson.version),
  },

  preview: { host: '127.0.0.1' },

  // 개발 서버는 이 PC 에서만 접근한다. (0.0.0.0 은 같은 네트워크에 소스를 노출한다)
  server: {
    fs: { strict: true, allow: [__dirname] },
    host: '127.0.0.1',
    port: 4175,
    open: '/uitest/index.html',
    watch: {
      ignored: ['!**/src/**'],
    },
  },
};
