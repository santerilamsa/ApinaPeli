import { defineConfig } from 'vitest/config';

// Separate from vite.config.ts so the tests don't load the PWA and Tailwind plugins.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    environment: 'node',
  },
});
