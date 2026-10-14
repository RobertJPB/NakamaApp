const tseslint = require('@typescript-eslint/eslint-plugin')
const tsParser = require('@typescript-eslint/parser')
const prettier = require('eslint-config-prettier')
const prettierPlugin = require('eslint-plugin-prettier')

// Línea base de archivos legacy con ocurrencias existentes de 'any' para evitar que crezca
const anyBaselineFiles = [
  'src/__tests__/**',
  'src/application/services/**',
  'src/application/types/**',
  'src/application/usecases/anime/ObtenerDetalleAnime.ts',
  'src/application/usecases/biblioteca/AgregarALista.ts',
  'src/application/usecases/comunidad/ComunidadUseCases.ts',
  'src/application/usecases/feed/FeedUseCases.ts',
  'src/application/usecases/merchandising/MerchandisingUseCases.ts',
  'src/application/usecases/plantilla/PlantillaUseCases.ts',
  'src/application/usecases/resena/CrearResena.ts',
  'src/application/usecases/resena/EditarResena.ts',
  'src/application/usecases/usuario/UsuarioQueryUseCases.ts',
  'src/domain/cache/IFeedCache.ts',
  'src/domain/repositories/IBibliotecaRepository.ts',
  'src/domain/repositories/IFeedRepository.ts',
  'src/infrastructure/auth/**',
  'src/infrastructure/cache/**',
  'src/infrastructure/external/**',
  'src/infrastructure/mappers/**',
  'src/infrastructure/repositories/**',
  'src/infrastructure/scripts/**',
  'src/infrastructure/services/**',
  'src/infrastructure/websocket/**',
  'src/presentation/controllers/**',
  'src/presentation/middlewares/**',
]

module.exports = [
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: 'module',
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
      prettier: prettierPlugin,
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      ...prettier.rules,
      'prettier/prettier': 'warn',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: anyBaselineFiles,
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  {
    ignores: ['dist/**', 'node_modules/**', 'scripts/**', 'src/infrastructure/database/prisma/**'],
  },
]
