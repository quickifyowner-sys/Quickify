import { build as viteBuild } from 'vite';
import * as esbuild from 'esbuild';

async function runBuild() {
  console.log('🚀 Building Frontend with Vite...');
  await viteBuild();

  console.log('🚀 Building Backend Server with esbuild...');
  await esbuild.build({
    entryPoints: ['server.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    packages: 'external',
    sourcemap: true,
    outfile: 'dist/server.cjs',
  });

  console.log('✅ Build completed successfully! Your "dist" folder is ready for cPanel upload.');
}

runBuild().catch((err) => {
  console.error('❌ Build failed:', err);
  process.exit(1);
});
