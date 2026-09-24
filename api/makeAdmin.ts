import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const adminUsername = 'robertadmin' // Normalizado a lowercase
  const usuario = await prisma.usuario.findFirst({
    where: {
      username: {
        equals: adminUsername,
        mode: 'insensitive',
      },
    },
  })

  if (!usuario) {
    console.log('No se encontró al usuario con username "RobertAdmin".')

    // List all users to see if they registered with a different username
    const allUsers = await prisma.usuario.findMany({ select: { username: true, email: true } })
    console.log('Usuarios actuales en DB:', allUsers)
    return
  }

  await prisma.usuario.update({
    where: { id: usuario.id },
    data: {
      rol: 'ADMIN',
      perfilPrivado: true,
    },
  })

  console.log(`¡Usuario ${usuario.username} actualizado exitosamente a ADMIN y perfil oculto!`)
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect())
