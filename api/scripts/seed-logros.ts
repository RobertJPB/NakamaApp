import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Iniciando seed de logros (medallas)...')

  const logrosData = [
    // ── Biblioteca ──────────────────────────────────────────────────
    {
      id: 'logro-primeros-pasos',
      nombre: 'Isekai de Principiante',
      descripcion: 'Añadiste tu primer anime a tu biblioteca. Tu aventura en otro mundo acaba de comenzar.',
      imagenUrl: null,
      condicion: 'PRIMERA_LISTA',
    },
    {
      id: 'logro-maratonista',
      nombre: 'Arco de Relleno Superado',
      descripcion: 'Completaste 10 animes. Ya sobreviviste los arcos lentos. La cosa se pone buena.',
      imagenUrl: null,
      condicion: 'DIEZ_COMPLETADOS',
    },
    {
      id: 'logro-otaku-consagrado',
      nombre: 'Nivel Dios Otaku',
      descripcion: '50 animes completados. Tus amigos ya no te invitan a salir los fines de semana.',
      imagenUrl: null,
      condicion: 'CINCUENTA_COMPLETADOS',
    },
    {
      id: 'logro-centenario',
      nombre: 'Cien Mundos Conquistados',
      descripcion: '100 animes terminados. Eres una leyenda. Naruto lloraría de orgullo.',
      imagenUrl: null,
      condicion: 'CIEN_COMPLETADOS',
    },
    {
      id: 'logro-lista-grande',
      nombre: 'Biblioteca Infinita',
      descripcion: '25 animes en tu biblioteca. Tu lista de pendientes ya te da ansiedad existencial.',
      imagenUrl: null,
      condicion: 'VEINTICINCO_EN_LISTA',
    },
    {
      id: 'logro-viendo-activo',
      nombre: 'Multitarea del Infierno',
      descripcion: 'Tienes 5 animes simultáneos en "Viendo". Eres un maestro del caos.',
      imagenUrl: null,
      condicion: 'CINCO_VIENDO',
    },
    {
      id: 'logro-pendiente-eterno',
      nombre: 'El Pendiente Eterno',
      descripcion: '15 animes en pendientes. Agregarlos es fácil, verlos es otra historia.',
      imagenUrl: null,
      condicion: 'QUINCE_PENDIENTES',
    },
    // ── Reseñas ─────────────────────────────────────────────────────
    {
      id: 'logro-primera-resena',
      nombre: 'El Despertar del Crítico',
      descripcion: 'Escribiste tu primera reseña. Tu sharingan de la crítica acaba de abrirse.',
      imagenUrl: null,
      condicion: 'PRIMERA_RESENA',
    },
    {
      id: 'logro-critico-experto',
      nombre: 'Voz del Foro',
      descripcion: '5 reseñas escritas. Ya puedes debatir en Reddit sin avergonzarte.',
      imagenUrl: null,
      condicion: 'CINCO_RESENAS',
    },
    {
      id: 'logro-gran-critico',
      nombre: 'Crítica Nivel Hokage',
      descripcion: '20 reseñas. Tu opinión pesa más que el arco de relleno del manga.',
      imagenUrl: null,
      condicion: 'VEINTE_RESENAS',
    },
    {
      id: 'logro-nota-perfecta',
      nombre: 'Obra Maestra Confirmada',
      descripcion: 'Le diste un 10/10 a algo. Tus estándares están a nivel de producción de Ufotable.',
      imagenUrl: null,
      condicion: 'NOTA_DIEZ',
    },
    // ── Social ──────────────────────────────────────────────────────
    {
      id: 'logro-pionero',
      nombre: 'Personaje de Temporada 1',
      descripcion: 'Estuviste aquí desde el principio, antes de que Nakama se pusiera mainstream.',
      imagenUrl: null,
      condicion: 'PIONERO',
    },
    {
      id: 'logro-popular',
      nombre: 'Protagonista de Harem',
      descripcion: '5 seguidores. Algo hiciste bien. O simplemente tienes buen avatar.',
      imagenUrl: null,
      condicion: 'CINCO_SEGUIDORES',
    },
    {
      id: 'logro-influencer',
      nombre: 'Fan Favorito del Fandom',
      descripcion: '20 seguidores. Eres el Levi Ackerman de Nakama: todo el mundo te admira.',
      imagenUrl: null,
      condicion: 'VEINTE_SEGUIDORES',
    },
    {
      id: 'logro-sociable',
      nombre: 'Nakama de Verdad',
      descripcion: 'Sigues a 10 usuarios. Los nakama se apoyan entre sí. Así funciona.',
      imagenUrl: null,
      condicion: 'SIGUIENDO_DIEZ',
    },
    // ── Especiales / Rareza ─────────────────────────────────────────
    {
      id: 'logro-amante-manga',
      nombre: 'El Manga Es Superior',
      descripcion: '10 mangas en tu lista. Eres de los que dicen "el manga lo hace mejor".',
      imagenUrl: null,
      condicion: 'DIEZ_MANGAS',
    },
    {
      id: 'logro-diverso',
      nombre: 'No Tengo Género Favorito',
      descripcion: 'Animes de 5 géneros distintos en tu lista. Tu gusto es tan amplio como el universo de One Piece.',
      imagenUrl: null,
      condicion: 'CINCO_GENEROS',
    },
    {
      id: 'logro-perfil-completo',
      nombre: 'Avatar Desbloqueado',
      descripcion: 'Perfil completo con avatar, bio y nombre. Ya no eres un NPC del fondo.',
      imagenUrl: null,
      condicion: 'PERFIL_COMPLETO',
    },
    {
      id: 'logro-racha-perfeccionista',
      nombre: 'Estándares de Kyoani',
      descripcion: '5 reseñas con 10/10. Solo aceptas lo mejor. Eres difícil de impresionar.'
      imagenUrl: null,
      condicion: 'CINCO_NOTAS_DIEZ',
    },
    {
      id: 'logro-veterano',
      nombre: 'Veterano de la Guerra del Filler',
      descripcion: '30 días activo en Nakama. Has sobrevivido más tiempo que muchos animes de temporada.',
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
