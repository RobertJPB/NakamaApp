import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    exclude: ['**/node_modules/**', '**/dist/**', 'src/__tests__/integration/**'],
    setupFiles: ['./src/__tests__/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 65,
        statements: 70,
      },
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/src/__tests__/**',
        '**/infrastructure/database/prisma/**',
        '**/scripts/**',
      ],
    },
  },
})
