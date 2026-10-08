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
      name: 'domain-and-app-must-not-depend-on-prisma',
      severity: 'error',
      comment: 'Domain y Application no deben importar Prisma. Prisma es un detalle de Infrastructure.',
      from: {
        path: '^src/(domain|application)'
      },
      to: {
        path: '@prisma/client'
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
    },
    {
      name: 'presentation-must-not-depend-on-infra-repositories',
      severity: 'error',
      comment: 'Presentation no debe usar repositorios directamente, salvo en el cableado de rutas.',
      from: {
        path: '^src/presentation',
        pathNot: '^src/presentation/routes'
      },
      to: {
        path: '^src/infrastructure/repositories'
      }
    },
    {
      name: 'infra-must-not-depend-on-presentation',
      severity: 'error',
      comment: 'Infrastructure no debe depender de Presentation.',
      from: {
        path: '^src/infrastructure'
      },
      to: {
        path: '^src/presentation'
      }
    },
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'No se permiten dependencias circulares.',
      from: {},
      to: {
        circular: true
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
