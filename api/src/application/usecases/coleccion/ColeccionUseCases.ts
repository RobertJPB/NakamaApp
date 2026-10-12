import { IColeccionRepository } from '../../../domain/repositories/IColeccionRepository'
import { Coleccion } from '../../../domain/entities/Coleccion'
import { DomainError } from '../../../domain/errors/DomainError'

export class ObtenerColeccionesEditoriales {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(page = 1, limit = 20) {
    return this.coleccionRepo.findEditoriales(page, limit)
  }
}

export class ObtenerColeccionesPorUsuario {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(usuarioId: string) {
    return this.coleccionRepo.findByUsuario(usuarioId)
  }
}

export class ObtenerDetalleColeccion {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(id: string) {
    const coleccion = await this.coleccionRepo.findById(id)
    if (!coleccion) throw new DomainError('Colección no encontrada', 404)
    return coleccion
  }
}

export class CrearColeccion {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(dto: {
    usuarioId: string
    titulo: string
    descripcion?: string
    imagenUrl?: string
    esPublica?: boolean
  }) {
    return this.coleccionRepo.create({
      usuarioId: dto.usuarioId,
      titulo: dto.titulo,
      descripcion: dto.descripcion,
      imagenUrl: dto.imagenUrl,
      esPublica: dto.esPublica ?? true,
    })
  }
}

export class EditarColeccion {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(id: string, data: Partial<Coleccion>) {
    return this.coleccionRepo.update(id, data)
  }
}

export class EliminarColeccion {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(id: string, usuarioId: string) {
    await this.coleccionRepo.delete(id, usuarioId)
  }
}

export class AgregarAnimeColeccion {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(id: string, animeId: string, posicion = 0, nota?: string) {
    await this.coleccionRepo.agregarAnime(id, animeId, posicion, nota)
  }
}

export class QuitarAnimeColeccion {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(id: string, animeId: string) {
    await this.coleccionRepo.quitarAnime(id, animeId)
  }
}
