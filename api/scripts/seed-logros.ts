import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Iniciando seed de logros (medallas)...')

  const logrosData = [
    // ── Biblioteca ──────────────────────────────────────────────────
    {
      id: 'logro-primeros-pasos',
      nombre: 'Bienvenido al Mundo del Anime',
      descripcion: 'Añadiste tu primer anime a la biblioteca. El viaje acaba de empezar.',
      imagenUrl: null,
      condicion: 'PRIMERA_LISTA',
    },
    {
      id: 'logro-maratonista',
      nombre: 'Maratonista',
      descripcion: '10 animes completados. Aprendiste a sobrevivir los arcos lentos. Ya eres de los nuestros.',
      imagenUrl: null,
      condicion: 'DIEZ_COMPLETADOS',
    },
    {
      id: 'logro-otaku-consagrado',
      nombre: 'Otaku de Corazón',
      descripcion: '50 animes completados. Ya no hay vuelta atrás.',
      imagenUrl: null,
      condicion: 'CINCUENTA_COMPLETADOS',
    },
    {
      id: 'logro-centenario',
      nombre: 'Leyenda de la Pantalla',
      descripcion: '100 animes terminados. Tus recomendaciones valen oro.',
      imagenUrl: null,
      condicion: 'CIEN_COMPLETADOS',
    },
    {
      id: 'logro-lista-grande',
      nombre: 'Coleccionista Serio',
      descripcion: '25 animes en tu biblioteca. Tienes para rato.',
      imagenUrl: null,
      condicion: 'VEINTICINCO_EN_LISTA',
    },
    {
      id: 'logro-viendo-activo',
      nombre: 'Siempre Viendo',
      descripcion: '5 animes en "Viendo" al mismo tiempo. Mantienes el ritmo sin perder el hilo.',
      imagenUrl: null,
      condicion: 'CINCO_VIENDO',
    },
    {
      id: 'logro-pendiente-eterno',
      nombre: 'Lista Infinita',
      descripcion: '15 animes en pendientes. Agregar es fácil, ver es otra historia.',
      imagenUrl: null,
      condicion: 'QUINCE_PENDIENTES',
    },
    // ── Reseñas ─────────────────────────────────────────────────────
    {
      id: 'logro-primera-resena',
      nombre: 'Primera Opinión',
      descripcion: 'Escribiste tu primera reseña. Tu voz importa en esta comunidad.',
      imagenUrl: null,
      condicion: 'PRIMERA_RESENA',
    },
    {
      id: 'logro-critico-experto',
      nombre: 'Crítico en Forma',
      descripcion: '5 reseñas escritas. Ya tienes criterío propio y no te da miedo decirlo.',
      imagenUrl: null,
      condicion: 'CINCO_RESENAS',
    },
    {
      id: 'logro-gran-critico',
      nombre: 'Crítico de Referencia',
      descripcion: '20 reseñas publicadas. La comunidad sabe que tienes buen gusto.',
      imagenUrl: null,
      condicion: 'VEINTE_RESENAS',
    },
    {
      id: 'logro-nota-perfecta',
      nombre: 'Nota Perfecta',
      descripcion: 'Le diste un 10/10 a algo. Para ti la perfección sí existe.',
      imagenUrl: null,
      condicion: 'NOTA_DIEZ',
    },
    // ── Social ──────────────────────────────────────────────────────
    {
      id: 'logro-pionero',
      nombre: 'Pionero',
      descripcion: 'Estuviste aquí desde el principio. Gracias por confiar en Nakama desde el día uno.',
      imagenUrl: null,
      condicion: 'PIONERO',
    },
    {
      id: 'logro-popular',
      nombre: 'Popular',
      descripcion: '5 personas te siguen. Algo estás haciendo bien.',
      imagenUrl: null,
      condicion: 'CINCO_SEGUIDORES',
    },
    {
      id: 'logro-influencer',
      nombre: 'Referente del Fandom',
      descripcion: '20 seguidores. Tu actividad en Nakama inspira a otros.',
      imagenUrl: null,
      condicion: 'VEINTE_SEGUIDORES',
    },
    {
      id: 'logro-sociable',
      nombre: 'Nakama de Verdad',
      descripcion: 'Sigues a 10 usuarios. Porque descubrir anime junto a otros siempre es mejor.',
      imagenUrl: null,
      condicion: 'SIGUIENDO_DIEZ',
    },
    // ── Especiales / Rareza ─────────────────────────────────────────
    {
      id: 'logro-amante-manga',
      nombre: 'Lector Devoto',
      descripcion: '10 mangas en tu lista. Sabes que la historia a veces llega más lejos en papel.',
      imagenUrl: null,
      condicion: 'DIEZ_MANGAS',
    },
    {
      id: 'logro-diverso',
      nombre: 'Sin Género Favorito',
      descripcion: 'Animes de 5 géneros distintos en tu biblioteca. Tu gusto no tiene límites.',
      imagenUrl: null,
      condicion: 'CINCO_GENEROS',
    },
    {
      id: 'logro-perfil-completo',
      nombre: 'Identidad Definida',
      descripcion: 'Tienes avatar, bio y nombre configurados. Ya eres alguien en esta comunidad.',
      imagenUrl: null,
      condicion: 'PERFIL_COMPLETO',
    },
    {
      id: 'logro-racha-perfeccionista',
      nombre: 'Estándares Altos',
      descripcion: '5 reseñas con 10/10. Para ti la calidad no es negociable.'
      imagenUrl: null,
      condicion: 'CINCO_NOTAS_DIEZ',
    },
    {
      id: 'logro-veterano',
      nombre: 'Veterano',
      descripcion: '30 días activo en Nakama. Formas parte de esta comunidad de verdad.',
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
