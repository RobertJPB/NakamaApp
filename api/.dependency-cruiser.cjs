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
      name: 'domain-and-app-must-not-depend-on-external-sdks',
      severity: 'error',
      comment: 'Domain y Application no deben importar SDKs de terceros (Stripe, Socket.io, Firebase, Supabase).',
      from: {
        path: '^src/(domain|application)'
      },
      to: {
        path: '^(stripe|socket\\.io|firebase-admin|@supabase)'
      }
    },
    {
      name: 'domain-and-app-must-not-depend-on-logger',
      severity: 'error',
      comment: 'Domain y Application no deben importar loggers concretos de config o utils (deben usar el puerto ILogger).',
      from: {
        path: '^src/(domain|application)'
      },
      to: {
        path: '^src/(config/logger|utils/logger)'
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
      comment: 'Presentation no debe usar bases de datos directamente, debe ir a través de Application (Casos de Uso).',
      from: {
        path: '^src/presentation'
      },
      to: {
        path: '^src/infrastructure/database'
      }
    },
    {
      name: 'presentation-controllers-must-not-depend-on-domain-repositories',
      severity: 'error',
      comment: 'Los controladores de Presentation deben orquestar Casos de Uso y no depender directamente de Repositorios de Dominio.',
      from: {
        path: '^src/presentation/controllers'
      },
      to: {
        path: '^src/domain/repositories'
      }
    },
    {
      name: 'presentation-must-not-depend-on-infra-repositories',
      severity: 'error',
      comment: 'Presentation no debe usar repositorios de infraestructura directamente.',
      from: {
        path: '^src/presentation'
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
