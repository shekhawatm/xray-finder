import { cpSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Fred's poses and clips live in fred/ at the repo root. The dev server serves them as they are;
// for a build, copy the folder next to the page so fred/clip-*.webp resolves.
const copyFred = (): Plugin => ({
  name: 'copy-fred',
  apply: 'build',
  closeBundle() {
    const from = resolve(__dirname, 'fred');
    if (existsSync(from)) cpSync(from, resolve(__dirname, 'dist/fred'), { recursive: true });
  },
});

export default defineConfig({
  plugins: [react(), copyFred()],
  publicDir: false,
  build: { target: 'es2020', sourcemap: false },
});
