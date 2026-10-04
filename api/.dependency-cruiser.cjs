module.exports = {
  forbidden: [
    {
      name: 'domain-must-not-depend-on-app-or-infra',
      severity: 'error',
      comment: 'La capa Domain es el núcleo y no debe depender de Application ni Infrastructure.',
      from: {
        path: '^src/domain'
      },
      to: {
        path: '^src/(application|infrastructure|presentation)'
      }
    },
    {
      name: 'app-must-not-depend-on-infra',
      severity: 'error',
      comment: 'La capa Application solo coordina. No debe importar detalles de Infrastructure ni Presentation.',
      from: {
        path: '^src/application'
      },
      to: {
        path: '^src/(infrastructure|presentation)'
      }
    },
    {
      name: 'presentation-must-not-depend-on-infra-db',
      severity: 'error',
      comment: 'Presentation no debe usar bases de datos directamente, debe ir a través de Application (Casos de Uso) o, temporalmente, de los Repositorios inyectados.',
      from: {
        path: '^src/presentation'
      },
      to: {
        path: '^src/infrastructure/database'
      }
    }
  ],
  options: {
    doNotFollow: {
      path: 'node_modules'
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json'
    }
  }
}
