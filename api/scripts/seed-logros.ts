import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Iniciando seed de logros (medallas)...')

  const logrosData = [
    {
      id: 'logro-primeros-pasos',
      nombre: 'Primeros Pasos',
      descripcion: 'Añadiste tu primer anime o manga a tu biblioteca. ¡Comienza la aventura!',
      imagenUrl: 'https://cdn-icons-png.flaticon.com/512/3176/3176294.png',
      condicion: 'PRIMERA_LISTA',
    },
    {
      id: 'logro-critico-experto',
      nombre: 'Crítico Experto',
      descripcion: 'Has escrito 5 o más reseñas. Tu opinión cuenta.',
      imagenUrl: 'https://cdn-icons-png.flaticon.com/512/755/755254.png',
      condicion: 'CINCO_RESENAS',
    },
    {
      id: 'logro-otaku-consagrado',
      nombre: 'Otaku Consagrado',
      descripcion: 'Has completado 50 o más animes. Eres un verdadero fanático.',
      imagenUrl: 'https://cdn-icons-png.flaticon.com/512/5766/5766467.png',
      condicion: 'CINCUENTA_COMPLETADOS',
    },
    {
      id: 'logro-pionero',
      nombre: 'Pionero',
      descripcion: 'Fuiste de los primeros en unirte a Nakama. ¡Gracias por confiar en nosotros!',
      imagenUrl: 'https://cdn-icons-png.flaticon.com/512/3135/3135755.png',
      condicion: 'PIONERO',
    },
    {
      id: 'logro-maratonista',
      nombre: 'Maratonista',
      descripcion: 'Has marcado 10 o más animes como completados.',
      imagenUrl: 'https://cdn-icons-png.flaticon.com/512/5253/5253995.png',
      condicion: 'DIEZ_COMPLETADOS',
    }
  ]

  for (const logro of logrosData) {
    await prisma.logro.upsert({
      where: { nombre: logro.nombre },
      update: {
        descripcion: logro.descripcion,
        imagenUrl: logro.imagenUrl,
        condicion: logro.condicion,
      },
      create: {
        id: logro.id,
        nombre: logro.nombre,
        descripcion: logro.descripcion,
        imagenUrl: logro.imagenUrl,
        condicion: logro.condicion,
      },
    })
    console.log(`Logro "${logro.nombre}" asegurado.`)
  }

  console.log('Seed de logros completado con éxito.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
