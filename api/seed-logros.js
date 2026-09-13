const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const logros = [
  { nombre: "Recién Llegado", descripcion: "Crea tu cuenta en la plataforma.", condicion: "CUENTA_CREADA", imagenUrl: "/logros/recien_llegado.png" },
  { nombre: "Primer Paso", descripcion: "Añade tu primer anime a una lista.", condicion: "PRIMER_ANIME", imagenUrl: "/logros/primer_paso.png" },
  { nombre: "Crítico Novato", descripcion: "Escribe tu primera reseña.", condicion: "PRIMERA_RESENA", imagenUrl: "/logros/critico_novato.png" },
  { nombre: "Influencer", descripcion: "Consigue 10 seguidores.", condicion: "SEGUIDORES_10", imagenUrl: "/logros/influencer.png" },
  { nombre: "Maratonista", descripcion: "Ten al menos 20 animes en estado 'Completado'.", condicion: "COMPLETADOS_20", imagenUrl: "/logros/maratonista.png" },
  { nombre: "Dropper", descripcion: "Abandona al menos 5 animes.", condicion: "DROPPED_5", imagenUrl: "/logros/dropper.png" },
  { nombre: "Espíritu Nakama", descripcion: "Únete a tu primera comunidad.", condicion: "PRIMERA_COMUNIDAD", imagenUrl: "/logros/espiritu_nakama.png" },
  { nombre: "Sociable", descripcion: "Únete a 5 comunidades distintas.", condicion: "COMUNIDADES_5", imagenUrl: "/logros/sociable.png" },
  { nombre: "Cineasta", descripcion: "Añade 5 películas de anime a tu lista.", condicion: "PELICULAS_5", imagenUrl: "/logros/cineasta.png" },
  { nombre: "Lectura Ligera", descripcion: "Añade tu primer manga a la biblioteca.", condicion: "PRIMER_MANGA", imagenUrl: "/logros/lectura_ligera.png" },
  { nombre: "Otaku Responsable", descripcion: "Mantén tu lista 'Viendo' con menos de 5 animes.", condicion: "VIENDO_MENOS_5", imagenUrl: "/logros/otaku_responsable.png" },
  { nombre: "Coleccionista", descripcion: "Añade 50 animes a tus listas (cualquier estado).", condicion: "ANIMES_50", imagenUrl: "/logros/coleccionista.png" },
  { nombre: "Voz del Pueblo", descripcion: "Escribe 10 reseñas.", condicion: "RESENAS_10", imagenUrl: "/logros/voz_del_pueblo.png" },
  { nombre: "El Popular", descripcion: "Consigue 50 seguidores.", condicion: "SEGUIDORES_50", imagenUrl: "/logros/el_popular.png" },
  { nombre: "Leyenda", descripcion: "Consigue 100 seguidores.", condicion: "SEGUIDORES_100", imagenUrl: "/logros/leyenda.png" },
  { nombre: "Veterano", descripcion: "Alcanza 100 animes 'Completados'.", condicion: "COMPLETADOS_100", imagenUrl: "/logros/veterano.png" },
  { nombre: "Multigénero", descripcion: "Ten animes de al menos 5 géneros distintos en tus listas.", condicion: "GENEROS_5", imagenUrl: "/logros/multigenero.png" },
  { nombre: "Sin Dormir", descripcion: "Completa 3 animes en la misma semana.", condicion: "COMPLETADOS_3_SEMANA", imagenUrl: "/logros/sin_dormir.png" },
  { nombre: "Hater", descripcion: "Escribe 3 reseñas con calificación menor a 4/10.", condicion: "RESENAS_BAJAS_3", imagenUrl: "/logros/hater.png" },
  { nombre: "Fanboy/Fangirl", descripcion: "Escribe 3 reseñas con calificación de 10/10.", condicion: "RESENAS_ALTAS_3", imagenUrl: "/logros/fanboy.png" }
];

async function main() {
  console.log("Iniciando seed de logros...");
  for (const logro of logros) {
    await prisma.logro.upsert({
      where: { nombre: logro.nombre },
      update: {
        descripcion: logro.descripcion,
        condicion: logro.condicion,
        imagenUrl: logro.imagenUrl
      },
      create: logro
    });
  }
  console.log("¡20 Logros inyectados correctamente!");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
