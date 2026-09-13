const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding extra data...');
  // 1. Crear comunidades por defecto
  const adminId = await prisma.usuario.findFirst({ select: { id: true } });
  
  if (!adminId) {
    console.log('No users found. Cannot create communities.');
    return;
  }

  const defaultComunidades = [
    {
      id: 'comunidad-one-piece',
      nombre: 'Comunidad One Piece',
      descripcion: '¡Únete a la tripulación del Sombrero de Paja! Discute los últimos capítulos, teorías y más.',
      imagenUrl: 'https://cdn.myanimelist.net/images/anime/6/73245.jpg',
      bannerUrl: 'https://i.pinimg.com/originals/17/ab/bc/17abbc0b1152a55925a2283a0058b8f2.jpg',
      tipo: 'anime',
      totalMiembros: 15420,
      creadoPor: adminId.id
    },
    {
      id: 'comunidad-jujutsu-kaisen',
      nombre: 'Jujutsu Kaisen Fans',
      descripcion: 'El lugar para todos los hechiceros. Expansión de dominio, maldiciones y mucho anime.',
      imagenUrl: 'https://cdn.myanimelist.net/images/anime/1171/109222.jpg',
      bannerUrl: 'https://c4.wallpaperflare.com/wallpaper/705/734/459/jujutsu-kaisen-anime-boys-anime-girls-satoru-gojo-yuji-itadori-hd-wallpaper-preview.jpg',
      tipo: 'anime',
      totalMiembros: 8900,
      creadoPor: adminId.id
    },
    {
      id: 'comunidad-general',
      nombre: 'Otakus Hispanos',
      descripcion: 'Comunidad general para hablar de cualquier anime, manga o cultura japonesa.',
      imagenUrl: 'https://i.imgur.com/8Qj8Z4V.png', // random icon
      bannerUrl: 'https://c4.wallpaperflare.com/wallpaper/108/140/869/anime-scenery-stars-sky-wallpaper-preview.jpg',
      tipo: 'genero',
      totalMiembros: 25000,
      creadoPor: adminId.id
    },
    {
      id: 'comunidad-solo-leveling',
      nombre: 'Solo Leveling (Manga/Anime)',
      descripcion: 'Comunidad para los cazadores de rango S.',
      imagenUrl: 'https://cdn.myanimelist.net/images/anime/1105/138402.jpg',
      bannerUrl: 'https://c4.wallpaperflare.com/wallpaper/633/310/266/solo-leveling-anime-sung-jin-woo-hd-wallpaper-preview.jpg',
      tipo: 'anime',
      totalMiembros: 12050,
      creadoPor: adminId.id
    }
  ];

  for (const c of defaultComunidades) {
    await prisma.comunidad.upsert({
      where: { id: c.id },
      update: {},
      create: c
    });
  }
  console.log('✅ Comunidades creadas');

  // 2. Crear algunas noticias de prueba
  const noticias = [
    {
      titulo: '¡Jujutsu Kaisen anuncia su nueva temporada para este año!',
      resumen: 'Se han revelado detalles impresionantes sobre la próxima temporada del exitoso anime. MAPPA promete la mejor animación hasta la fecha.',
      
      urlOrigen: 'https://somoskudasai.com',
      fuente: 'Kudasai',
      imagenUrl: 'https://c4.wallpaperflare.com/wallpaper/705/734/459/jujutsu-kaisen-anime-boys-anime-girls-satoru-gojo-yuji-itadori-hd-wallpaper-preview.jpg',
      fechaPublicacion: new Date()
    },
    {
      titulo: 'El manga de My Hero Academia llega a su arco final',
      resumen: 'Kohei Horikoshi comenta sobre el inminente final de la serie que ha marcado a toda una generación.',
      
      urlOrigen: 'https://somoskudasai.com',
      fuente: 'Kudasai',
      imagenUrl: 'https://c4.wallpaperflare.com/wallpaper/24/850/566/boku-no-hero-academia-my-hero-academia-midoriya-izuku-anime-boys-anime-girls-hd-wallpaper-preview.jpg',
      fechaPublicacion: new Date(Date.now() - 86400000) // ayer
    },
    {
      titulo: 'Crunchyroll Anime Awards 2026: Lista de ganadores',
      resumen: 'Frieren y Jujutsu Kaisen dominan los premios en una noche espectacular llena de sorpresas.',
      
      urlOrigen: 'https://somoskudasai.com',
      fuente: 'Crunchyroll',
      imagenUrl: 'https://www.crunchyroll.com/build/assets/img/home/hero-award.jpg', // random
      fechaPublicacion: new Date(Date.now() - 86400000 * 2)
    },
    {
      titulo: 'Demon Slayer Infinity Castle: Película confirmada',
      resumen: 'El clímax de Kimetsu no Yaiba será adaptado en una trilogía de películas.',
      
      urlOrigen: 'https://somoskudasai.com',
      fuente: 'Kudasai',
      imagenUrl: 'https://c4.wallpaperflare.com/wallpaper/246/536/942/anime-demon-slayer-kimetsu-no-yaiba-tengen-uzui-hd-wallpaper-preview.jpg',
      fechaPublicacion: new Date(Date.now() - 86400000 * 3)
    }
  ];

  for (const n of noticias) {
    const existing = await prisma.noticia.findFirst({ where: { titulo: n.titulo }});
    if (!existing) {
      await prisma.noticia.create({ data: n });
    }
  }
  
  console.log('✅ Noticias creadas');
}

main()
  .then(() => process.exit(0))
  .catch(e => {
    console.error(e);
    process.exit(1);
  });
