import { IColeccionRepository } from '../../../domain/repositories/IColeccionRepository'
import { Coleccion } from '../../../domain/entities/Coleccion'
import { ColeccionEntity } from '../../../domain/entities/ColeccionEntity'
import { Url } from '../../../domain/value-objects/Url'
import { ContenidoTexto } from '../../../domain/value-objects/ContenidoTexto'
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
    esPremium?: boolean
  }) {
    // Validar Value Objects de presentación y contenido si se proveen
    if (dto.imagenUrl) {
      new Url(dto.imagenUrl)
    }
    if (dto.descripcion) {
      new ContenidoTexto(dto.descripcion, {
        minLength: 0,
        maxLength: 2_000,
        permitirVacio: true,
        nombre: 'La descripción de la colección',
      })
    }

    // Regla de negocio de dominio: verificar límite de colecciones del plan
    const existentes = await this.coleccionRepo.findByUsuario(dto.usuarioId)
    ColeccionEntity.validarLimiteColecciones(existentes.length, dto.esPremium ?? false)

    // Crear y validar invariantes a través de la entidad de dominio
    const entidad = new ColeccionEntity({
      usuarioId: dto.usuarioId,
      titulo: dto.titulo,
      descripcion: dto.descripcion,
      imagenUrl: dto.imagenUrl,
      esPublica: dto.esPublica ?? true,
      esEditorial: false,
      totalAnimes: 0,
    })

    return this.coleccionRepo.create({
      usuarioId: entidad.usuarioId!,
      titulo: entidad.titulo,
      descripcion: entidad.descripcion,
      imagenUrl: entidad.imagenUrl,
      esPublica: entidad.esPublica,
    })
  }
}

export class EditarColeccion {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(id: string, data: Partial<Coleccion>, usuarioId?: string, esAdmin = false) {
    const existente = await this.coleccionRepo.findById(id)
    if (!existente) throw new DomainError('Colección no encontrada', 404)

    if (data.imagenUrl) {
      new Url(data.imagenUrl)
    }

    const entidad = new ColeccionEntity(existente)
    const actorId = usuarioId || existente.usuarioId || ''
    entidad.actualizarDetalles(actorId, esAdmin, {
      titulo: data.titulo,
      descripcion: data.descripcion,
      imagenUrl: data.imagenUrl,
      esPublica: data.esPublica,
    })

    return this.coleccionRepo.update(id, entidad.toData())
  }
}

export class EliminarColeccion {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(id: string, usuarioId: string, esAdmin = false) {
    const existente = await this.coleccionRepo.findById(id)
    if (!existente) throw new DomainError('Colección no encontrada', 404)

    const entidad = new ColeccionEntity(existente)
    if (!entidad.puedeEliminar(usuarioId, esAdmin)) {
      throw new DomainError('No tienes permisos para eliminar esta colección', 403)
    }

    await this.coleccionRepo.delete(id, usuarioId)
  }
}

export class AgregarAnimeColeccion {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(id: string, animeId: string, posicion = 0, nota?: string) {
    const existente = await this.coleccionRepo.findById(id)
    if (!existente) throw new DomainError('Colección no encontrada', 404)

    const entidad = new ColeccionEntity(existente)
    entidad.incrementarAnimes()

    await this.coleccionRepo.agregarAnime(id, animeId, posicion, nota)
  }
}

export class QuitarAnimeColeccion {
  constructor(private readonly coleccionRepo: IColeccionRepository) {}
  async execute(id: string, animeId: string) {
    const existente = await this.coleccionRepo.findById(id)
    if (!existente) throw new DomainError('Colección no encontrada', 404)

    const entidad = new ColeccionEntity(existente)
    entidad.decrementarAnimes()

    await this.coleccionRepo.quitarAnime(id, animeId)
  }
}
