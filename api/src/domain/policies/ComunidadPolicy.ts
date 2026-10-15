export interface PolicyResult {
  permitido: boolean
  motivo?: string
}

export class ComunidadPolicy {
  /**
   * Determina si un usuario puede editar los datos de una comunidad.
   * Permitido si es el creador o si tiene rol de administrador.
   */
  static puedeEditar(
    creadorId: string,
    usuarioId: string,
    rolMiembro?: string | null
  ): boolean {
    if (creadorId === usuarioId) return true
    return rolMiembro === 'admin'
  }

  /**
   * Determina si un usuario puede eliminar la comunidad.
   * Solo el creador original tiene permiso de eliminación total.
   */
  static puedeEliminar(creadorId: string, usuarioId: string): boolean {
    return creadorId === usuarioId
  }

  /**
   * Valida si un usuario tiene rol suficiente de moderación en la comunidad ('admin' o 'moderador').
   */
  static puedeModerar(rol?: string | null): boolean {
    return rol === 'admin' || rol === 'moderador'
  }

  /**
   * Determina si un usuario puede expulsar a otro miembro de la comunidad.
   */
  static puedeExpulsar(
    creadorId: string,
    adminId: string,
    objetivoId: string,
    miRol?: string | null,
    objetivoRol?: string | null
  ): PolicyResult {
    if (adminId === objetivoId) {
      return { permitido: false, motivo: 'No puedes expulsarte a ti mismo' }
    }
    if (!miRol || !objetivoRol) {
      return { permitido: false, motivo: 'Miembro no encontrado' }
    }
    if (miRol === 'miembro') {
      return { permitido: false, motivo: 'No tienes permisos' }
    }
    if (miRol === 'moderador' && objetivoRol !== 'miembro') {
      return { permitido: false, motivo: 'No puedes expulsar a este usuario' }
    }
    if (creadorId === objetivoId) {
      return { permitido: false, motivo: 'No puedes expulsar al creador' }
    }

    return { permitido: true }
  }

  /**
   * Determina si un usuario puede cambiar el rol de otro miembro.
   */
  static puedeCambiarRol(
    creadorId: string,
    adminId: string,
    objetivoId: string,
    miRol?: string | null,
    nuevoRol?: string
  ): PolicyResult {
    const rolesValidos = ['admin', 'moderador', 'miembro']
    if (!nuevoRol || !rolesValidos.includes(nuevoRol)) {
      return { permitido: false, motivo: 'Rol inválido' }
    }
    if (adminId === objetivoId) {
      return { permitido: false, motivo: 'No puedes cambiar tu propio rol' }
    }
    if (miRol !== 'admin') {
      return { permitido: false, motivo: 'Solo admins pueden cambiar roles' }
    }
    if (creadorId === objetivoId) {
      return { permitido: false, motivo: 'No se puede cambiar el rol del creador' }
    }

    return { permitido: true }
  }

  /**
   * Determina si un usuario puede ver o gestionar solicitudes de ingreso.
   */
  static puedeGestionarSolicitudes(miRol?: string | null): boolean {
    return this.puedeModerar(miRol)
  }

  /**
   * Determina si un usuario puede eliminar o moderar una publicación de la comunidad.
   * Permitido si es el autor de la publicación o si es moderador/admin de la comunidad.
   */
  static puedeModerarPublicacion(
    autorPublicacionId: string,
    usuarioId: string,
    miRolEnComunidad?: string | null
  ): boolean {
    if (autorPublicacionId === usuarioId) return true
    return this.puedeModerar(miRolEnComunidad)
  }
}
