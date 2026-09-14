import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const usuario = await prisma.usuario.findFirst({
    where: { 
      OR: [
        { username: { contains: 'robert', mode: 'insensitive' } },
        { nombreDisplay: { contains: 'robert', mode: 'insensitive' } }
      ]
    } 
  });
  
  if (!usuario) {
    console.error(`User containing 'robert' not found`);
    return;
  }

  const logros = await prisma.logro.findMany();
  
  for (const logro of logros) {
    await prisma.usuarioLogro.upsert({
      where: {
        usuarioId_logroId: {
          usuarioId: usuario.id,
          logroId: logro.id,
        }
      },
      update: {},
      create: {
        usuarioId: usuario.id,
        logroId: logro.id,
      }
    });
  }

  console.log(`Unlocked ${logros.length} achievements for user ${usuario.username}`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
