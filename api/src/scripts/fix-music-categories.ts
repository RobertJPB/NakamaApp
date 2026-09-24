import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function run() {
  // 1. Corregir items de Apple Music guardados con categoria='figuras' (o null)
  const fixed = await prisma.merchandisingItem.updateMany({
    where: {
      tienda: { contains: 'apple music', mode: 'insensitive' },
      OR: [
        { categoria: 'figuras' },
        { categoria: null },
        { categoria: '' },
      ]
    },
    data: { categoria: 'musica' }
  })
  console.log(`Corregidos ${fixed.count} items de Apple Music a categoria='musica'`)

  // 2. Eliminar items de Apple Music que no tengan relacion con anime
  const musicaItems = await prisma.merchandisingItem.findMany({
    where: { categoria: 'musica' },
    select: { id: true, titulo: true, animeTitulo: true }
  })

  // Verificar si el animeTitulo existe realmente en la tabla animes
  const animeTitulos = await prisma.anime.findMany({
    select: { titulo: true }
  })
  const animeTitulosSet = new Set(animeTitulos.map(a => a.titulo.toLowerCase()))

  let eliminados = 0
  for (const item of musicaItems) {
    const animeBase = (item.animeTitulo || '').toLowerCase()
    // Comprobar si hay alguna coincidencia razonable
    const tieneAnime = [...animeTitulosSet].some(at =>
      at.includes(animeBase) || animeBase.includes(at.split(' ')[0])
    )
    if (!tieneAnime && animeBase) {
      await prisma.merchandisingItem.delete({ where: { id: item.id } })
      eliminados++
    }
  }
  console.log(`Eliminados ${eliminados} items de musica sin anime relacionado`)

  console.log('Migracion completada!')
}

run().catch(console.error).finally(() => prisma.$disconnect())
