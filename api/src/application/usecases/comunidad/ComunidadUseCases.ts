import {
  IComunidadCrudRepository,
  IComunidadEncuestasRepository,
  IComunidadMembresiaRepository,
  IComunidadPublicacionesRepository,
  IComunidadSolicitudesRepository,
} from '../../../domain/repositories/IComunidadRepository'
import { IUsuarioBloqueosRepository } from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'
import { TipoComunidad } from '../../../domain/entities/Comunidad'
import { ComunidadEntity } from '../../../domain/entities/ComunidadEntity'
import { ComunidadPolicy } from '../../../domain/policies/ComunidadPolicy'

// ─── Comunidad CRUD ──────────────────────────────────────────────────────────

export class CrearComunidad {
  constructor(private readonly comunidadRepo: IComunidadCrudRepository) {}

  async execute(data: {
    nombre: string
    descripcion?: string
    imagenUrl?: string
    bannerUrl?: string
    tipo: string
    esPrivada?: boolean
    creadoPor?: string
  }) {
    if (!data.nombre?.trim()) throw new DomainError('El nombre es obligatorio', 400)
    return this.comunidadRepo.create({
      ...data,
      tipo: data.tipo as TipoComunidad,
    })
  }
}

export class EditarComunidad {
  constructor(
    private readonly comunidadRepo: IComunidadCrudRepository & IComunidadMembresiaRepository
  ) {}

  async execute(
    comunidadId: string,
    usuarioId: string,
    data: {
      nombre?: string
      descripcion?: string
      imagenUrl?: string
      bannerUrl?: string
      tipo?: string
      esPrivada?: boolean
    }
  ) {
    const comunidadData = await this.comunidadRepo.findById(comunidadId)
    if (!comunidadData) throw new DomainError('Comunidad no encontrada', 404)

    const comunidad = new ComunidadEntity(comunidadData)
    const rol = await this.comunidadRepo.obtenerRolMiembro(usuarioId, comunidadId)
    if (!ComunidadPolicy.puedeEditar(comunidad.creadoPor ?? '', usuarioId, rol?.rol)) {
      throw new DomainError('No tienes permisos para editar esta comunidad', 403)
    }

    comunidad.actualizarDetalles({
      ...data,
      tipo: data.tipo as TipoComunidad | undefined,
    })

    return this.comunidadRepo.update(comunidadId, {
      ...data,
      tipo: data.tipo as TipoComunidad | undefined,
    })
  }
}

export class EliminarComunidad {
  constructor(private readonly comunidadRepo: IComunidadCrudRepository) {}

  async execute(comunidadId: string, usuarioId: string) {
    const comunidad = await this.comunidadRepo.findById(comunidadId)
    if (!comunidad) throw new DomainError('Comunidad no encontrada', 404)

    if (!ComunidadPolicy.puedeEliminar(comunidad.creadoPor ?? '', usuarioId)) {
      throw new DomainError('Solo el creador puede eliminar esta comunidad', 403)
    }

    await this.comunidadRepo.delete(comunidadId)
  }
}

// ─── Membresía ───────────────────────────────────────────────────────────────

export class UnirseComunidad {
  constructor(
    private readonly comunidadRepo: IComunidadCrudRepository &
      IComunidadMembresiaRepository &
      IComunidadSolicitudesRepository
  ) {}

  async execute(usuarioId: string, comunidadId: string, conInvitacion = false) {
    const isBanned = await this.comunidadRepo.isBanned(usuarioId, comunidadId)
    if (isBanned) throw new DomainError('Estás baneado de esta comunidad', 403)

    const yaEs = await this.comunidadRepo.esMiembro(usuarioId, comunidadId)
    if (yaEs) return { estado: 'unido' }

    const comunidadData = await this.comunidadRepo.findById(comunidadId)
    if (!comunidadData) throw new DomainError('Comunidad no encontrada', 404)

    const comunidad = new ComunidadEntity(comunidadData)

    if (comunidad.requiereSolicitudAprobacion(conInvitacion)) {
      await this.comunidadRepo.crearSolicitud(usuarioId, comunidadId)
      return { estado: 'pendiente' }
    }

    await this.comunidadRepo.agregarMiembro(usuarioId, comunidadId)
    return { estado: 'unido' }
  }
}

export class SalirComunidad {
  constructor(
    private readonly comunidadRepo: IComunidadCrudRepository & IComunidadMembresiaRepository
  ) {}

  async execute(usuarioId: string, comunidadId: string) {
    const comunidadData = await this.comunidadRepo.findById(comunidadId)
    if (!comunidadData) throw new DomainError('Comunidad no encontrada', 404)

    const comunidad = new ComunidadEntity(comunidadData)

    if (!comunidad.puedeSalir(usuarioId)) {
      throw new DomainError('El creador no puede salir de la comunidad', 400)
    }

    const esMiembro = await this.comunidadRepo.esMiembro(usuarioId, comunidadId)
    if (!esMiembro) throw new DomainError('No eres miembro de esta comunidad', 400)

    await this.comunidadRepo.eliminarMiembro(usuarioId, comunidadId)
  }
}

export class ExpulsarMiembro {
  constructor(
    private readonly comunidadRepo: IComunidadCrudRepository & IComunidadMembresiaRepository
  ) {}

  async execute(comunidadId: string, objetivoId: string, adminId: string, banear = false) {
    const yo = await this.comunidadRepo.obtenerRolMiembro(adminId, comunidadId)
    const objetivo = await this.comunidadRepo.obtenerRolMiembro(objetivoId, comunidadId)
    const comunidad = await this.comunidadRepo.findById(comunidadId)

    const check = ComunidadPolicy.puedeExpulsar(
      comunidad?.creadoPor ?? '',
      adminId,
      objetivoId,
      yo?.rol,
      objetivo?.rol
    )
    if (!check.permitido) {
      const status =
        check.motivo === 'Miembro no encontrado'
          ? 404
          : check.motivo === 'No puedes expulsarte a ti mismo'
            ? 400
            : 403
      throw new DomainError(check.motivo || 'No autorizado', status)
    }

    await this.comunidadRepo.eliminarMiembro(objetivoId, comunidadId)
    if (banear) {
      await this.comunidadRepo.banearUsuario(objetivoId, comunidadId)
    }
  }
}

export class CambiarRolMiembro {
  constructor(
    private readonly comunidadRepo: IComunidadCrudRepository & IComunidadMembresiaRepository
  ) {}

  async execute(comunidadId: string, objetivoId: string, adminId: string, rol: string) {
    const yo = await this.comunidadRepo.obtenerRolMiembro(adminId, comunidadId)
    const comunidad = await this.comunidadRepo.findById(comunidadId)

    const check = ComunidadPolicy.puedeCambiarRol(
      comunidad?.creadoPor ?? '',
      adminId,
      objetivoId,
      yo?.rol,
      rol
    )
    if (!check.permitido) {
      const status =
        check.motivo === 'Rol inválido' || check.motivo === 'No puedes cambiar tu propio rol'
          ? 400
          : 403
      throw new DomainError(check.motivo || 'No autorizado', status)
    }

    const objetivo = await this.comunidadRepo.obtenerRolMiembro(objetivoId, comunidadId)
    if (!objetivo) throw new DomainError('Miembro no encontrado', 404)

    await this.comunidadRepo.actualizarRol(objetivoId, comunidadId, rol)
  }
}

// ─── Solicitudes ─────────────────────────────────────────────────────────────

export class ListarSolicitudes {
  constructor(
    private readonly comunidadRepo: IComunidadMembresiaRepository & IComunidadSolicitudesRepository
  ) {}

  async execute(comunidadId: string, usuarioId: string) {
    const rol = await this.comunidadRepo.obtenerRolMiembro(usuarioId, comunidadId)
    if (!ComunidadPolicy.puedeGestionarSolicitudes(rol?.rol)) {
      throw new DomainError('No tienes permisos para ver solicitudes', 403)
    }
    return this.comunidadRepo.obtenerSolicitudes(comunidadId)
  }
}

export class ResponderSolicitud {
  constructor(
    private readonly comunidadRepo: IComunidadMembresiaRepository & IComunidadSolicitudesRepository
  ) {}

  async execute(solicitudId: string, adminId: string, aceptar: boolean) {
    const sol = await this.comunidadRepo.obtenerSolicitud(solicitudId)
    if (!sol) throw new DomainError('Solicitud no encontrada', 404)

    const comunidadId = sol.comunidadId as string
    const solUsuarioId = sol.usuarioId as string

    const rol = await this.comunidadRepo.obtenerRolMiembro(adminId, comunidadId)
    if (!ComunidadPolicy.puedeGestionarSolicitudes(rol?.rol)) {
      throw new DomainError('No tienes permisos para gestionar solicitudes', 403)
    }

    if (aceptar) {
      await this.comunidadRepo.agregarMiembro(solUsuarioId, comunidadId)
      await this.comunidadRepo.actualizarSolicitud(solicitudId, 'aceptada')
    } else {
      await this.comunidadRepo.actualizarSolicitud(solicitudId, 'rechazada')
    }
  }
}

// ─── Publicaciones ───────────────────────────────────────────────────────────

export class BuscarComunidades {
  constructor(private readonly comunidadRepo: IComunidadCrudRepository) {}
  async execute(q: string) {
    return this.comunidadRepo.buscar(q)
  }
}

export class ListarPublicacionesComunidadDirecto {
  constructor(
    private readonly comunidadRepo: IComunidadPublicacionesRepository,
    private readonly usuarioRepo: IUsuarioBloqueosRepository
  ) {}

  async execute(comunidadId: string, seccion?: string, page = 1, limit = 20, usuarioId?: string) {
    const blockedIds = usuarioId ? await this.usuarioRepo.getBloqueados(usuarioId) : []
    return this.comunidadRepo.listarPublicaciones(
      comunidadId,
      seccion,
      page,
      limit,
      usuarioId,
      blockedIds
    )
  }
}

export class CrearPublicacionComunidad {
  constructor(private readonly comunidadRepo: IComunidadPublicacionesRepository) {}

  async execute(dto: {
    comunidadId: string
    usuarioId: string
    tipo: string
    seccion?: string
    titulo?: string
    contenido?: string
    imagenUrl?: string
    resenaId?: string
    opciones?: unknown
  }) {
    return this.comunidadRepo.crearPublicacion(dto as Record<string, unknown>)
  }
}

export class EliminarPublicacionComunidad {
  constructor(
    private readonly comunidadRepo: IComunidadPublicacionesRepository &
      IComunidadMembresiaRepository
  ) {}

  async execute(pubId: string, usuarioId: string) {
    const pub = await this.comunidadRepo.obtenerPublicacion(pubId)
    if (!pub) throw new DomainError('Publicación no encontrada', 404)

    let rol: { rol: string } | null = null
    if (pub.comunidadId && pub.usuarioId !== usuarioId) {
      rol = await this.comunidadRepo.obtenerRolMiembro(usuarioId, pub.comunidadId as string)
    }
    if (!ComunidadPolicy.puedeModerarPublicacion(pub.usuarioId, usuarioId, rol?.rol)) {
      throw new DomainError('No autorizado', 403)
    }

    await this.comunidadRepo.eliminarPublicacionById(pubId)
  }
}

export class EditarPublicacionComunidad {
  constructor(private readonly comunidadRepo: IComunidadPublicacionesRepository) {}

  async execute(pubId: string, usuarioId: string, contenido: string) {
    if (!contenido?.trim()) throw new DomainError('El contenido no puede estar vacío', 400)

    const pub = await this.comunidadRepo.obtenerPublicacion(pubId)
    if (!pub) throw new DomainError('Publicación no encontrada', 404)
    if (pub.usuarioId !== usuarioId) throw new DomainError('No autorizado para editar', 403)

    await this.comunidadRepo.editarPublicacionById(pubId, contenido)
  }
}

export class VotarEncuestaComunidad {
  constructor(private readonly comunidadRepo: IComunidadEncuestasRepository) {}

  async execute(opcionId: string, usuarioId: string) {
    const op = await this.comunidadRepo.obtenerOpcionEncuesta(opcionId)
    if (!op) throw new DomainError('Opción no encontrada', 404)

    const yaVoto = await this.comunidadRepo.haVotadoEncuesta(op.publicacionId as string, usuarioId)
    if (yaVoto) throw new DomainError('Ya has votado en esta encuesta', 400)

    await this.comunidadRepo.registrarVotoEncuesta(opcionId, usuarioId)
    return { ok: true }
  }
}

export class ListarMiembrosComunidad {
  constructor(private readonly comunidadRepo: IComunidadMembresiaRepository) {}
  async execute(comunidadId: string) {
    return this.comunidadRepo.listarMiembros(comunidadId)
  }
}

export class ComentarPublicacionComunidad {
  constructor(private readonly comunidadRepo: IComunidadPublicacionesRepository) {}

  async execute(pubId: string, usuarioId: string, contenido: string) {
    if (!contenido?.trim()) throw new DomainError('Comentario vacío', 400)

    const pub = await this.comunidadRepo.obtenerPublicacion(pubId)
    if (!pub) throw new DomainError('Publicación no encontrada', 404)

    return this.comunidadRepo.crearComentarioPub(pubId, usuarioId, contenido)
  }
}

export class ListarComunidades {
  constructor(private readonly comunidadRepo: IComunidadCrudRepository) {}

  async execute(tipo?: string, page = 1, limit = 20) {
    return this.comunidadRepo.findMany(tipo, page, limit)
  }
}

export class ObtenerDetalleComunidad {
  constructor(private readonly comunidadRepo: IComunidadCrudRepository) {}

  async execute(id: string) {
    const comunidad = await this.comunidadRepo.findById(id)
    if (!comunidad) throw new DomainError('Comunidad no encontrada', 404)
    return comunidad
  }
}

export class ObtenerEstadoMembresia {
  constructor(private readonly comunidadRepo: IComunidadMembresiaRepository) {}

  async execute(usuarioId: string | undefined, comunidadId: string) {
    return this.comunidadRepo.obtenerEstadoMembresia(usuarioId, comunidadId)
  }
}
