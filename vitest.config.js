import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      include: ['outils/voiture-electrique/engine/**', 'outils/lib/**'],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
      reporter: ['text'],
    },
  },
});
