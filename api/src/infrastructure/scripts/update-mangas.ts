import { PrismaClient } from '@prisma/client'
import { MerchandisingScraperService } from '../../application/services/merchandising/MerchandisingScraperService'

const prisma = new PrismaClient()
const scraper = new MerchandisingScraperService()

async function run() {
  // Obtener todos los animes que actualmente tienen merchandising en la BD
  const animes = await prisma.merchandisingItem.findMany({
    select: { animeTitulo: true },
    distinct: ['animeTitulo'],
  })

  console.log(`Se encontraron ${animes.length} animes con merchandising en la BD.`)

  for (const { animeTitulo } of animes) {
    if (!animeTitulo) continue

    console.log(`\n===========================================`)
    console.log(`Procesando: ${animeTitulo}`)
    console.log(`===========================================`)

    // 1. Borramos los mangas antiguos (que estaban solo en inglés)
    const borrados = await prisma.merchandisingItem.deleteMany({
      where: { animeTitulo, categoria: 'mangas' },
    })
    console.log(`> Eliminados ${borrados.count} mangas antiguos.`)

    // 2. Ejecutar el scraper actualizado que incluye español e inglés
    console.log(`> Scrapeando nuevos volúmenes...`)
    const items = await scraper.searchMerchandising(animeTitulo, 20)

    let agregados = 0
    // 3. Insertar los nuevos mangas en la BD
    for (const item of items) {
      if (item.categoria === 'mangas') {
        await prisma.merchandisingItem.create({
          data: {
            animeTitulo: animeTitulo,
            titulo: item.titulo,
            precio: item.precio || '$14.99',
            imagenUrl: item.imagen || '',
            url: item.url,
            tienda: item.tienda || 'Amazon',
            categoria: 'mangas',
          },
        })
        agregados++
      }
    }
    console.log(`> Agregados ${agregados} nuevos mangas (mezclados EN/ES).`)
  }

  console.log(`\n¡Actualización completada exitosamente!`)
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
