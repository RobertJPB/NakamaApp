import { PrismaClient } from '@prisma/client'
import { container } from './src/infrastructure/container'

const prisma = new PrismaClient()

async function main() {
  console.log('Iniciando evaluación retroactiva de logros para todos los usuarios...')

  const usuarios = await prisma.usuario.findMany({
    select: { id: true, username: true },
  })

  console.log(`Se encontraron ${usuarios.length} usuarios. Evaluando...`)

  for (const u of usuarios) {
    console.log(`Evaluando a @${u.username}...`)

    const todosLosLogros = await container.logrosUseCases.obtenerTodosLosLogros()
    const logrosUsuario = await container.logrosUseCases.obtenerLogrosUsuario(u.id)

    const logrosDesbloqueadosIds = new Set(
      logrosUsuario.filter((lu: any) => lu.desbloqueado).map((lu: any) => lu.id)
    )

    let nuevos = 0
    for (const logro of todosLosLogros) {
      if (!logrosDesbloqueadosIds.has(logro.id)) {
        const desbloqueado = await container.logrosUseCases.verificarYOtorgarLogro(
          u.id,
          logro.condicion
        )
        if (desbloqueado) {
          nuevos++
        }
      }
    }
    if (nuevos > 0) {
      console.log(`  -> ¡Desbloqueó ${nuevos} nuevos logros!`)
    }
  }

  console.log('¡Evaluación retroactiva completada!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
