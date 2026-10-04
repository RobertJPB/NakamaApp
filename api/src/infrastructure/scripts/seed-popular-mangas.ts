/**
 * seed-popular-mangas.ts
 * ──────────────────────
 * Puebla la tabla merchandising_items con volúmenes de manga de los
 * animes/franquicias más populares usando el MangaVolumesProvider
 * (Open Library, sin API key).
 *
 * Uso (desde la raíz del monorepo):
 *   pnpm --filter api exec ts-node -r tsconfig-paths/register src/scripts/seed-popular-mangas.ts
 */

import { PrismaClient } from '@prisma/client'
import { MangaVolumesProvider } from '../../application/services/merchandising/providers/MangaVolumesProvider'

const prisma = new PrismaClient()
const mangaProvider = new MangaVolumesProvider()

// ── Lista curada de los mangas / animes más populares ──────────────────────
const POPULAR_ANIMES = [
  // Shonen clásicos
  'Naruto',
  'One Piece',
  'Dragon Ball',
  'Bleach',
  'Fairy Tail',
  'Fullmetal Alchemist',
  'Hunter x Hunter',
  'Yu Yu Hakusho',
  'Inuyasha',
  'Rurouni Kenshin',

  // Shonen modernos
  'Demon Slayer',
  'My Hero Academia',
  'Attack on Titan',
  'Jujutsu Kaisen',
  'Black Clover',
  'Haikyuu',
  'Vinland Saga',
  'Tokyo Revengers',
  'Dr. Stone',
  'The Promised Neverland',
  'Chainsaw Man',
  'Spy x Family',
  'Blue Lock',
  'Dandadan',
  'Kaiju No. 8',

  // Seinen
  'Berserk',
  'Vagabond',
  'Gantz',
  'Tokyo Ghoul',
  'Monster',
  'Claymore',
  'Devilman',

  // Shojo / Josei
  'Sailor Moon',
  'Cardcaptor Sakura',
  'Fruits Basket',
  'Ouran High School Host Club',
  'Nana',
  'Ao Haru Ride',

  // Isekai / Fantasy
  'Sword Art Online',
  'Re:Zero',
  'Overlord',
  'That Time I Got Reincarnated as a Slime',
  'KonoSuba',
  'Mushoku Tensei',
  'The Rising of the Shield Hero',
  'No Game No Life',
  'Goblin Slayer',
  'Made in Abyss',

  // Otros populares
  'Death Note',
  'Code Geass',
  'Steins Gate',
  'Neon Genesis Evangelion',
  'Cowboy Bebop',
  'Ghost in the Shell',
  'Akira',
  'JoJo Bizarre Adventure',
  'Fist of the North Star',
  'Slam Dunk',
  'Hajime no Ippo',
  'Shaman King',
  'Saint Seiya',
  'Doraemon',
  'Assassination Classroom',
  'Gintama',
  'Soul Eater',
]

async function run() {
  console.log(`\n🚀 Iniciando seed de mangas populares...`)
  console.log(`📚 Total de franquicias a procesar: ${POPULAR_ANIMES.length}\n`)

  let totalAgregados = 0
  let totalOmitidos = 0

  for (let i = 0; i < POPULAR_ANIMES.length; i++) {
    const anime = POPULAR_ANIMES[i]
    console.log(`\n[${i + 1}/${POPULAR_ANIMES.length}] 🔍 Buscando: "${anime}"`)

    try {
      const items = await mangaProvider.searchProducts(anime, 30)
      const mangaItems = items.filter((it: any) => it.categoria === 'mangas')
      console.log(`   → Encontrados: ${mangaItems.length} volúmenes`)

      let agregados = 0
      let omitidos = 0

      for (const item of mangaItems) {
        // Deduplicar por URL
        const existe = await prisma.merchandisingItem.findFirst({
          where: { url: item.url },
        })

        if (existe) {
          omitidos++
          continue
        }

        await prisma.merchandisingItem.create({
          data: {
            animeTitulo: anime.toLowerCase(),
            titulo: item.titulo,
            precio: item.precio || '',
            imagenUrl: item.imagen || '',
            url: item.url,
            tienda: item.tienda || 'Amazon',
            categoria: 'mangas',
          },
        })
        agregados++
      }

      totalAgregados += agregados
      totalOmitidos += omitidos
      console.log(`   ✅ Agregados: ${agregados} | Omitidos: ${omitidos}`)
    } catch (err) {
      console.error(`   ❌ Error procesando "${anime}":`, err)
    }

    // Delay para no saturar Open Library (rate-limit gentil)
    await new Promise((r) => setTimeout(r, 600))
  }

  console.log(`\n${'═'.repeat(55)}`)
  console.log(`✨ Seed completado!`)
  console.log(`   Nuevos mangas agregados : ${totalAgregados}`)
  console.log(`   Omitidos (duplicados)   : ${totalOmitidos}`)
  console.log(`${'═'.repeat(55)}\n`)
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
