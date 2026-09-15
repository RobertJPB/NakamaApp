import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.usuario.findFirst({
    where: { nombreDisplay: { contains: 'Robert' } }
  });

  if (!user) {
    console.log('User Robert not found');
    return;
  }
  
  console.log(`Found user: ${user.nombreDisplay} (${user.id})`);

  // First we need to find the UUIDs for Logros 1, 3, 4, 6.
  // Wait, looking at the schema, the Logro ID is a UUID. I can't just pass 1, 3, 4, 6!
  // I need to fetch all Logros, find their IDs based on order or name, or just fetch the first 6.
  const allLogros = await prisma.logro.findMany({
    orderBy: { creadoEn: 'asc' }
  });
  
  if (allLogros.length < 6) {
      console.log('Not enough logros in DB');
      return;
  }
  
  // The user said "1, 3, 4 and 6". 
  // Arrays are 0-indexed: index 0 (1), index 2 (3), index 3 (4), index 5 (6).
  const idsToKeep = [
      allLogros[0].id,
      allLogros[2].id,
      allLogros[3].id,
      allLogros[5].id
  ];
  
  const deleted = await prisma.usuarioLogro.deleteMany({
    where: {
      usuarioId: user.id,
      logroId: { notIn: idsToKeep }
    }
  });

  console.log(`Deleted ${deleted.count} logros`);
  
  const current = await prisma.usuarioLogro.findMany({
    where: { usuarioId: user.id },
    select: { logroId: true, logro: { select: { nombre: true } } }
  });
  
  console.log('Current logros:', current.map(l => l.logro.nombre));
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
