import { IComunidadRepository } from '../../../domain/repositories/IComunidadRepository'
import { IUsuarioRepository } from '../../../domain/repositories/IUsuarioRepository'
import { DomainError } from '../../../domain/errors/DomainError'

export class UnirseComunidad {
  constructor(private readonly comunidadRepo: IComunidadRepository) {}
  async execute(usuarioId: string, comunidadId: string, conInvitacion = false) {
    const isBanned = await this.comunidadRepo.isBanned(usuarioId, comunidadId)
    if (isBanned) throw new DomainError('Estás baneado de esta comunidad', 403)
    
    const yaEs = await this.comunidadRepo.esMiembro(usuarioId, comunidadId)
    if (yaEs) return { estado: 'unido' }

    const comunidad = await this.comunidadRepo.findById(comunidadId)
    if (!comunidad) throw new DomainError('Comunidad no encontrada', 404)

    if (comunidad.esPrivada && !conInvitacion) {
      await this.comunidadRepo.crearSolicitud(usuarioId, comunidadId)
      return { estado: 'pendiente' }
    }

    await this.comunidadRepo.agregarMiembro(usuarioId, comunidadId)
    return { estado: 'unido' }
  }
}

export class ExpulsarMiembro {
  constructor(private readonly comunidadRepo: IComunidadRepository) {}
  async execute(comunidadId: string, objetivoId: string, adminId: string, banear = false) {
    const yo = await this.comunidadRepo.obtenerRolMiembro(adminId, comunidadId)
    const objetivo = await this.comunidadRepo.obtenerRolMiembro(objetivoId, comunidadId)

    if (!yo || !objetivo) throw new DomainError('Miembro no encontrado', 404)
    if (yo.rol === 'miembro') throw new DomainError('No tienes permisos', 403)
    if (yo.rol === 'moderador' && objetivo.rol !== 'miembro') {
      throw new DomainError('No puedes expulsar a este usuario', 403)
    }
    if (adminId === objetivoId) throw new DomainError('No puedes expulsarte a ti mismo', 400)
    
    const comunidad = await this.comunidadRepo.findById(comunidadId)
    if (comunidad?.creadoPor === objetivoId) {
      throw new DomainError('No puedes expulsar al creador', 403)
    }

    await this.comunidadRepo.eliminarMiembro(objetivoId, comunidadId)
    if (banear) {
      await this.comunidadRepo.banearUsuario(objetivoId, comunidadId)
    }
  }
}

export class CambiarRolMiembro {
  constructor(private readonly comunidadRepo: IComunidadRepository) {}
  async execute(comunidadId: string, objetivoId: string, adminId: string, rol: string) {
    if (!['admin', 'moderador', 'miembro'].includes(rol)) throw new DomainError('Rol inválido', 400)
    
    const yo = await this.comunidadRepo.obtenerRolMiembro(adminId, comunidadId)
    if (yo?.rol !== 'admin') throw new DomainError('Solo admins pueden cambiar roles', 403)
    if (adminId === objetivoId) throw new DomainError('No puedes cambiar tu rol', 400)

    const comunidad = await this.comunidadRepo.findById(comunidadId)
    if (comunidad?.creadoPor === objetivoId) {
      throw new DomainError('No se puede cambiar el rol del creador', 403)
    }

    const objetivo = await this.comunidadRepo.obtenerRolMiembro(objetivoId, comunidadId)
    if (!objetivo) throw new DomainError('Miembro no encontrado', 404)

    await this.comunidadRepo.actualizarRol(objetivoId, comunidadId, rol)
  }
}

// Keep the rest of the usecases but stripped of business logic if needed...
export class BuscarComunidades {
  constructor(private readonly comunidadRepo: IComunidadRepository) {}
  async execute(q: string) { return this.comunidadRepo.buscar(q) }
}
export class ListarPublicacionesComunidadDirecto {
  constructor(private readonly comunidadRepo: IComunidadRepository, private readonly usuarioRepo: IUsuarioRepository) {}
  async execute(comunidadId: string, seccion?: string, page = 1, limit = 20, usuarioId?: string) {
    const blockedIds = usuarioId ? await this.usuarioRepo.getBloqueados(usuarioId) : []
    return this.comunidadRepo.listarPublicaciones(comunidadId, seccion, page, limit, usuarioId, blockedIds)
  }
}
export class CrearPublicacionComunidad {
  constructor(private readonly comunidadRepo: IComunidadRepository) {}
  async execute(dto: any) { return this.comunidadRepo.crearPublicacion(dto) }
}
export class EliminarPublicacionComunidad {
  constructor(private readonly comunidadRepo: IComunidadRepository) {}
  async execute(pubId: string, usuarioId: string) { await this.comunidadRepo.eliminarPublicacion(pubId, usuarioId) }
}
export class EditarPublicacionComunidad {
  constructor(private readonly comunidadRepo: IComunidadRepository) {}
  async execute(pubId: string, usuarioId: string, contenido: string) { return this.comunidadRepo.editarPublicacion(pubId, usuarioId, contenido) }
}
export class VotarEncuestaComunidad {
  constructor(private readonly comunidadRepo: IComunidadRepository) {}
  async execute(opcionId: string, usuarioId: string) { return this.comunidadRepo.votarEncuesta(opcionId, usuarioId) }
}
export class ListarMiembrosComunidad {
  constructor(private readonly comunidadRepo: IComunidadRepository) {}
  async execute(comunidadId: string) { return this.comunidadRepo.listarMiembros(comunidadId) }
}
export class ComentarPublicacionComunidad {
  constructor(private readonly comunidadRepo: IComunidadRepository) {}
  async execute(pubId: string, usuarioId: string, contenido: string) { return this.comunidadRepo.comentarPublicacion(pubId, usuarioId, contenido) }
}
