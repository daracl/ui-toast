import path from 'path';
import { defineConfig } from 'vite';
import { commonConfig, createAssetFileNames, topBanner } from './vite.common.js';

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';

  return {
    ...commonConfig,

    build: {
      outDir: isProd ? 'dist' : 'dist/unmin',
      emptyOutDir: true,
      sourcemap: true,
      minify: isProd ? 'esbuild' : false,

      lib: {
        entry: path.resolve(__dirname, 'src/index.ts'),
        name: 'Daracl',
        formats: ['es', 'cjs'],
        fileName: (format) => {
          if (format === 'es') {
            return isProd ? 'index.min.js' : 'index.js';
          }

          if (format === 'cjs') {
            return isProd ? 'index.min.cjs' : 'index.cjs';
          }

          // es / cjs
          return isProd ? `index.min.${format}.js` : `index.${format}.js`;
        },
      },
      rollupOptions: {
        treeshake: {
          moduleSideEffects: false,
          propertyReadSideEffects: false,
          tryCatchDeoptimization: false,
        },
        // peerDependencies 의 @daracl/core 는 번들하지 않는다. UMD 는 번들한다.
        external: ['@daracl/core', '@daracl/core/utils'],
        output: {
          banner: topBanner,
          extend: true,
          assetFileNames: createAssetFileNames(isProd),
          globals: {
            '@daracl/core': 'Daracl',
          },
        },
      },
    },
  };
});
