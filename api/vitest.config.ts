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
        'src/application/usecases/**',
        'src/infrastructure/resilience/**',
        'src/infrastructure/services/StripeService.ts',
        'src/presentation/validations/**',
      ],
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/__tests__/**',
        '**/infrastructure/database/prisma/**',
        '**/scripts/**',
        'src/domain/entities/index.ts',
        'src/domain/entities/Anime.ts',
        'src/domain/entities/Coleccion.ts',
        'src/domain/entities/Comunidad.ts',
        'src/domain/entities/OutboxEvent.ts',
        'src/domain/entities/RecordatorioEstreno.ts',
        'src/domain/entities/Reporte.ts',
        'src/domain/entities/Resena.ts',
        'src/domain/entities/Suscripcion.ts',
        'src/domain/entities/Usuario.ts',
        'src/domain/entities/WebhookEvent.ts',
        'src/domain/repositories/**',
        'src/domain/cache/**',
        'src/domain/services/**',
        'src/domain/events/**',
        'src/domain/types/**',
        'src/domain/resilience/**',
      ],
      thresholds: {
        lines: 80,
        functions: 75,
        branches: 80,
        statements: 80,
        // ── Reglas específicas para código de dinero y permisos ──
        // Estas rutas manejan pagos, reportes y eliminación de cuentas;
        // se exige cobertura casi completa para detectar regresiones.
        'src/application/usecases/pagos/ProcesarEventoStripe.ts': {
          lines: 90,
          functions: 90,
          branches: 85,
          statements: 90,
        },
        'src/application/usecases/usuario/EliminarCuenta.ts': {
          lines: 90,
          functions: 90,
          branches: 85,
          statements: 90,
        },
        'src/application/usecases/usuario/AceptarTerminos.ts': {
          lines: 95,
          functions: 100,
          branches: 90,
          statements: 95,
        },
      },
    },
  },
})
