import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const user = await prisma.usuario.findFirst({
    where: { nombreDisplay: { contains: 'Robert' } },
  })

  if (!user) {
    console.log('User Robert not found')
    return
  }

  const logro = await prisma.logro.findFirst({
    where: { nombre: { contains: 'Centenario', mode: 'insensitive' } },
  })

  if (!logro) {
    console.log('Logro Centenario not found')
    return
  }

  const deleted = await prisma.usuarioLogro.deleteMany({
    where: {
      usuarioId: user.id,
      logroId: logro.id,
    },
  })

  console.log(`Deleted ${deleted.count} "Centenario" logro from Robert.`)
}

main()
  .catch((e) => console.error(e))
  .finally(async () => await prisma.$disconnect())
