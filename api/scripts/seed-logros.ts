// Catálogo de logros. Cada `condicion` debe existir en EVALUADORES_CONDICIONES_LOGROS
// (src/domain/entities/UsuarioLogros.ts); si no, el logro nunca se puede desbloquear.
// Uso: npx tsx scripts/seed-logros.ts
import { PrismaClient } from '@prisma/client'
import { EVALUADORES_CONDICIONES_LOGROS } from '../src/domain/entities/UsuarioLogros'

const prisma = new PrismaClient()

// imagenUrl va a null: la web dibuja el icono pixel art según la condición.
// Los ids de los logros antiguos se reutilizan para no perder quién los tenía equipados.
const LOGROS = [
  // ── Biblioteca ──────────────────────────────────────────────────
  { id: 'logro-pionero', nombre: 'Recién Llegado', descripcion: 'Creaste tu cuenta en Nakama. Bienvenido a la party.', condicion: 'CUENTA_CREADA' },
  { id: 'logro-primeros-pasos', nombre: 'Primer Paso', descripcion: 'Añadiste tu primer anime a una lista. El viaje acaba de empezar.', condicion: 'PRIMER_ANIME' },
  { id: 'logro-coleccionista', nombre: 'Coleccionista', descripcion: '50 animes en tus listas. Tienes para rato.', condicion: 'ANIMES_50' },
  { id: 'logro-maratonista', nombre: 'Maratonista', descripcion: '20 animes completados. Sobreviviste a los arcos de relleno.', condicion: 'COMPLETADOS_20' },
  { id: 'logro-otaku-consagrado', nombre: 'Veterano', descripcion: '100 animes completados. Tus recomendaciones valen oro.', condicion: 'COMPLETADOS_100' },
  { id: 'logro-sin-dormir', nombre: 'Sin Dormir', descripcion: 'Completaste 3 animes en una misma semana.', condicion: 'COMPLETADOS_3_SEMANA' },
  { id: 'logro-otaku-responsable', nombre: 'Otaku Responsable', descripcion: 'Mantienes menos de 5 animes en "Viendo" a la vez.', condicion: 'VIENDO_MENOS_5' },
  { id: 'logro-dropper', nombre: 'Dropper', descripcion: 'Abandonaste 5 animes. La vida es muy corta.', condicion: 'DROPPED_5' },
  { id: 'logro-cineasta', nombre: 'Cineasta', descripcion: 'Añadiste 5 películas de anime a tus listas.', condicion: 'PELICULAS_5' },
  { id: 'logro-multigenero', nombre: 'Multigénero', descripcion: 'Animes de 5 géneros distintos en tus listas.', condicion: 'GENEROS_5' },
  { id: 'logro-lectura-ligera', nombre: 'Lectura Ligera', descripcion: 'Añadiste tu primer manga a la biblioteca.', condicion: 'PRIMER_MANGA' },
  // ── Reseñas ─────────────────────────────────────────────────────
  { id: 'logro-primera-resena', nombre: 'Crítico Novato', descripcion: 'Escribiste tu primera reseña. Tu voz importa.', condicion: 'PRIMERA_RESENA' },
  { id: 'logro-critico-experto', nombre: 'Voz del Pueblo', descripcion: '10 reseñas escritas. Ya tienes criterio propio.', condicion: 'RESENAS_10' },
  { id: 'logro-hater', nombre: 'Hater', descripcion: '3 reseñas con nota menor a 4/10. Alguien tenía que decirlo.', condicion: 'RESENAS_BAJAS_3' },
  { id: 'logro-fanboy', nombre: 'Fanboy / Fangirl', descripcion: '3 reseñas con 10/10. Para ti la perfección existe.', condicion: 'RESENAS_ALTAS_3' },
  // ── Social ──────────────────────────────────────────────────────
  { id: 'logro-espiritu-nakama', nombre: 'Espíritu Nakama', descripcion: 'Te uniste a tu primera comunidad.', condicion: 'PRIMERA_COMUNIDAD' },
  { id: 'logro-sociable', nombre: 'Sociable', descripcion: 'Te uniste a 5 comunidades distintas.', condicion: 'COMUNIDADES_5' },
  { id: 'logro-influencer', nombre: 'Influencer', descripcion: '10 personas te siguen. Algo estás haciendo bien.', condicion: 'SEGUIDORES_10' },
  { id: 'logro-popular', nombre: 'El Popular', descripcion: '50 seguidores. La comunidad te conoce.', condicion: 'SEGUIDORES_50' },
  { id: 'logro-leyenda', nombre: 'Leyenda', descripcion: '100 seguidores. Eres historia de Nakama.', condicion: 'SEGUIDORES_100' },
]

async function main() {
  const sinEvaluador = LOGROS.filter((l) => !EVALUADORES_CONDICIONES_LOGROS[l.condicion])
  if (sinEvaluador.length) {
    throw new Error(`Condiciones sin evaluador: ${sinEvaluador.map((l) => l.condicion).join(', ')}`)
  }

  const ids = LOGROS.map((l) => l.id)

  // Los logros que ya no están en el catálogo usaban condiciones que nunca se evaluaban
  const obsoletos = await prisma.logro.findMany({ where: { id: { notIn: ids } }, select: { nombre: true } })
  await prisma.logro.deleteMany({ where: { id: { notIn: ids } } })
  for (const o of obsoletos) console.log(`🗑️  Eliminado "${o.nombre}"`)

  // Se libera cada nombre antes de reasignarlos (el nombre es único y algunos ids se reutilizan)
  await prisma.$transaction(
    ids.map((id) => prisma.logro.updateMany({ where: { id }, data: { nombre: `__tmp_${id}` } }))
  )

  // Uno a uno y en orden: la web los muestra ordenados por fecha de creación
  for (const [i, l] of LOGROS.entries()) {
    const datos = { nombre: l.nombre, descripcion: l.descripcion, condicion: l.condicion, imagenUrl: null }
    await prisma.logro.upsert({
      where: { id: l.id },
      update: { ...datos, creadoEn: new Date(Date.UTC(2026, 0, 1, 0, 0, i)) },
      create: { id: l.id, ...datos, creadoEn: new Date(Date.UTC(2026, 0, 1, 0, 0, i)) },
    })
    console.log(`✅ ${l.nombre}`)
  }

  console.log(`\n🎉 ${LOGROS.length} logros listos. Se desbloquean al abrir cada perfil.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
