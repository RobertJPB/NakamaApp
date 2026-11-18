import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/__tests__/integration/**/*.test.ts'],
    // Todos los archivos comparten la misma BD de prueba: en paralelo se pisan los datos
    fileParallelism: false,
  },
})
