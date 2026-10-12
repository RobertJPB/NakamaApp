import { INoticiaRepository } from '../../../domain/repositories/INoticiaRepository'

export class ObtenerNoticiasRecientes {
  constructor(private readonly noticiaRepo: INoticiaRepository) {}

  async execute(limit = 6) {
    return this.noticiaRepo.getRecientes(limit)
  }
}

export class ObtenerNoticiasPopulares {
  constructor(private readonly noticiaRepo: INoticiaRepository) {}

  async execute() {
    const noticias = await this.noticiaRepo.getPopulares()
    if (noticias && noticias.length > 0) {
      return noticias
    }

    return [
      {
        id: 'pop-1',
        titulo: 'Hanako-kun, el fantasma del lavabo volverá de su pausa en agosto',
        resumen: 'El manga regresará con un nuevo capítulo este próximo mes.',
        urlOrigen: 'https://ramenparados.com/',
        imagenUrl:
          'https://ramenparados.com/wp-content/uploads/2026/07/hanako-kun-destacado-alter.jpg',
        fuente: 'RamenParaDos',
        fechaPublicacion: new Date('2026-07-14T00:00:00Z'),
      },
      {
        id: 'pop-2',
        titulo: 'La segunda temporada de Ao Ashi llegará a Crunchyroll',
        resumen:
          'Crunchyroll confirma el simulcast de la esperada continuación del anime de fútbol.',
        urlOrigen: 'https://ramenparados.com/',
        imagenUrl:
          'https://ramenparados.com/wp-content/uploads/2026/07/AoAshi_Season2_Portada.webp',
        fuente: 'RamenParaDos',
        fechaPublicacion: new Date('2026-07-10T00:00:00Z'),
      },
      {
        id: 'pop-3',
        titulo: 'Lanzamientos Panini Manga agosto 2026',
        resumen: 'Lista completa de novedades y continuaciones de la editorial para este mes.',
        urlOrigen: 'https://ramenparados.com/',
        imagenUrl:
          'https://ramenparados.com/wp-content/uploads/2026/07/dark-gathering-15-destacado.jpg',
        fuente: 'RamenParaDos',
        fechaPublicacion: new Date('2026-07-13T00:00:00Z'),
      },
    ]
  }
}
