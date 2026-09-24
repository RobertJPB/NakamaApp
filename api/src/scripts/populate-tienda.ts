import { PrismaClient } from '@prisma/client'
import { MerchandisingScraperService } from '../application/services/merchandising/MerchandisingScraperService'

const prisma = new PrismaClient()
const scraper = new MerchandisingScraperService()

async function run() {
  // Obtener TODOS los animes de la base de datos
  const animes = await prisma.anime.findMany({
    select: { titulo: true }
  })

  console.log(`Se encontraron ${animes.length} animes en la BD para generar merchandising.`)

  let processed = 0;
  for (const { titulo } of animes) {
    if (!titulo) continue;
    processed++;

    console.log(`\n[${processed}/${animes.length}] Procesando: ${titulo}`)
    
    // 1. Ejecutar el scraper actualizado que incluye español e inglés (y otras categorías si corresponde)
    const items = await scraper.searchMerchandising(titulo, 20)

    let agregados = 0;
    // 2. Insertar/Actualizar en la BD
    for (const item of items) {
      // Usamos el titulo del anime de la BD para mantener consistencia
      const animeTituloNormalized = titulo.toLowerCase()

      // Verificar si ya existe para evitar duplicados en la DB
      const exists = await prisma.merchandisingItem.findFirst({
        where: { url: item.url }
      })

      if (!exists) {
        // Determinar categoría correcta: no asumir 'figuras' para items de música
        const esMusica = (item.tienda || '').toLowerCase().includes('apple music') ||
                         (item.tienda || '').toLowerCase().includes('itunes')
        const categoriaFinal = item.categoria || (esMusica ? 'musica' : 'figuras')

        await prisma.merchandisingItem.create({
          data: {
            animeTitulo: animeTituloNormalized,
            titulo: item.titulo,
            precio: item.precio || '$14.99',
            imagenUrl: item.imagen || '',
            url: item.url,
            tienda: item.tienda || 'Amazon',
            categoria: categoriaFinal
          }
        })
        agregados++;
      }
    }
    console.log(`> Agregados ${agregados} nuevos productos.`)
    
    // Pequeño delay para no saturar APIs externas (OpenLibrary, iTunes, etc)
    await new Promise(r => setTimeout(r, 500))
  }

  console.log(`\n¡Generación de tienda general completada exitosamente!`)
}

run().catch(console.error).finally(() => prisma.$disconnect())
