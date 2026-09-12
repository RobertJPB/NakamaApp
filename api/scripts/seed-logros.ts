import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Iniciando seed de logros (medallas)...')

  const logrosData = [
    // ── Biblioteca ──────────────────────────────────────────────────
    {
      id: 'logro-primeros-pasos',
      nombre: 'Primeros Pasos',
      descripcion: 'Añadiste tu primer anime o manga a tu biblioteca. ¡Comienza la aventura!',
      imagenUrl: null,
      condicion: 'PRIMERA_LISTA',
    },
    {
      id: 'logro-maratonista',
      nombre: 'Maratonista',
      descripcion: 'Has marcado 10 o más animes como completados.',
      imagenUrl: null,
      condicion: 'DIEZ_COMPLETADOS',
    },
    {
      id: 'logro-otaku-consagrado',
      nombre: 'Otaku Consagrado',
      descripcion: 'Has completado 50 o más animes. Eres un verdadero fanático.',
      imagenUrl: null,
      condicion: 'CINCUENTA_COMPLETADOS',
    },
    {
      id: 'logro-centenario',
      nombre: 'Centenario',
      descripcion: 'Has completado 100 o más animes. No hay quien te pare.',
      imagenUrl: null,
      condicion: 'CIEN_COMPLETADOS',
    },
    {
      id: 'logro-lista-grande',
      nombre: 'Coleccionista',
      descripcion: 'Tienes 25 o más animes en tu biblioteca (en cualquier estado).',
      imagenUrl: null,
      condicion: 'VEINTICINCO_EN_LISTA',
    },
    {
      id: 'logro-viendo-activo',
      nombre: 'Siempre Viendo',
      descripcion: 'Tienes 5 o más animes marcados como "Viendo" al mismo tiempo.',
      imagenUrl: null,
      condicion: 'CINCO_VIENDO',
    },
    {
      id: 'logro-pendiente-eterno',
      nombre: 'Lista Infinita',
      descripcion: 'Tienes 15 o más animes en tu lista de pendientes.',
      imagenUrl: null,
      condicion: 'QUINCE_PENDIENTES',
    },
    // ── Reseñas ─────────────────────────────────────────────────────
    {
      id: 'logro-primera-resena',
      nombre: 'Primera Opinión',
      descripcion: 'Escribiste tu primera reseña. ¡Tu voz importa!',
      imagenUrl: null,
      condicion: 'PRIMERA_RESENA',
    },
    {
      id: 'logro-critico-experto',
      nombre: 'Crítico Experto',
      descripcion: 'Has escrito 5 o más reseñas. Tu opinión cuenta.',
      imagenUrl: null,
      condicion: 'CINCO_RESENAS',
    },
    {
      id: 'logro-gran-critico',
      nombre: 'Gran Crítico',
      descripcion: 'Has escrito 20 o más reseñas. Eres una referencia en la comunidad.',
      imagenUrl: null,
      condicion: 'VEINTE_RESENAS',
    },
    {
      id: 'logro-nota-perfecta',
      nombre: 'Nota Perfecta',
      descripcion: 'Le diste un 10/10 a un anime en una reseña.',
      imagenUrl: null,
      condicion: 'NOTA_DIEZ',
    },
    // ── Social ──────────────────────────────────────────────────────
    {
      id: 'logro-pionero',
      nombre: 'Pionero',
      descripcion: 'Fuiste de los primeros en unirte a Nakama. ¡Gracias por confiar en nosotros!',
      imagenUrl: null,
      condicion: 'PIONERO',
    },
    {
      id: 'logro-popular',
      nombre: 'Popular',
      descripcion: 'Consiguiste 5 o más seguidores en Nakama.',
      imagenUrl: null,
      condicion: 'CINCO_SEGUIDORES',
    },
    {
      id: 'logro-influencer',
      nombre: 'Influencer',
      descripcion: 'Consiguiste 20 o más seguidores. La comunidad te sigue.',
      imagenUrl: null,
      condicion: 'VEINTE_SEGUIDORES',
    },
    {
      id: 'logro-sociable',
      nombre: 'Sociable',
      descripcion: 'Sigues a 10 o más usuarios. Te interesa lo que otros recomiendan.',
      imagenUrl: null,
      condicion: 'SIGUIENDO_DIEZ',
    },
    // ── Especiales / Rareza ─────────────────────────────────────────
    {
      id: 'logro-amante-manga',
      nombre: 'Amante del Manga',
      descripcion: 'Tienes 10 o más mangas en tu biblioteca.',
      imagenUrl: null,
      condicion: 'DIEZ_MANGAS',
    },
    {
      id: 'logro-diverso',
      nombre: 'Paladar Fino',
      descripcion: 'Tienes animes de 5 géneros diferentes en tu lista.',
      imagenUrl: null,
      condicion: 'CINCO_GENEROS',
    },
    {
      id: 'logro-perfil-completo',
      nombre: 'Identidad Forjada',
      descripcion: 'Completaste tu perfil: avatar, bio y nombre de usuario personalizados.',
      imagenUrl: null,
      condicion: 'PERFIL_COMPLETO',
    },
    {
      id: 'logro-racha-perfeccionista',
      nombre: 'Perfeccionista',
      descripcion: 'Tienes 5 o más reseñas con nota 10/10.',
      imagenUrl: null,
      condicion: 'CINCO_NOTAS_DIEZ',
    },
    {
      id: 'logro-veterano',
      nombre: 'Veterano',
      descripcion: 'Llevas más de 30 días activo en Nakama.',
      imagenUrl: null,
      condicion: 'TREINTA_DIAS',
    },
  ]

  for (const logro of logrosData) {
    await prisma.logro.upsert({
      where: { id: logro.id },
      update: {
        nombre: logro.nombre,
        descripcion: logro.descripcion,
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
    console.log(`✅ Logro "${logro.nombre}" asegurado.`)
  }

  console.log('\n🎉 Seed de logros completado. Total: ' + logrosData.length + ' logros.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
