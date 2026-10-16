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
      include: [
        'src/domain/**',
        'src/application/usecases/usuario/**',
        'src/application/usecases/resena/**',
        'src/application/usecases/biblioteca/**',
        'src/application/usecases/reporte/**',
        'src/application/usecases/feed/ObtenerFeed.ts',
        'src/infrastructure/resilience/**',
        'src/infrastructure/services/StripeService.ts',
        'src/presentation/validations/**',
      ],
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/src/__tests__/**',
        '**/infrastructure/database/prisma/**',
        '**/scripts/**',
        'src/domain/entities/index.ts',
        'src/domain/repositories/**',
        'src/domain/cache/**',
        'src/domain/services/**',
      ],
      thresholds: {
        lines: 70,
        functions: 65,
        branches: 70,
        statements: 70,
      },
    },
  },
})
