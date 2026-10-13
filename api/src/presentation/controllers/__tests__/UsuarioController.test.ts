import { describe, it, expect, vi, beforeEach } from 'vitest'
import { UsuarioController } from '../UsuarioController'
import { UsuarioSocialController } from '../UsuarioSocialController'

describe('UsuarioController & UsuarioSocialController', () => {
  let controller: UsuarioController
  let socialController: UsuarioSocialController

  beforeEach(() => {
    controller = new UsuarioController(
      {} as never, // obtenerUsuarioActual
      {} as never, // obtenerPerfilUsuario
      {} as never, // comprobarBloqueo
      {} as never, // actualizarPerfil
      {} as never, // eliminarCuentaUseCase
      {} as never, // obtenerActividadUsuario
      {} as never // registrarDispositivoUsuario
    )

    socialController = new UsuarioSocialController(
      {} as never, // toggleSeguirUseCase
      {} as never, // bloquearUsuario
      {} as never, // desbloquearUsuario
      {} as never, // listarBloqueados
      {} as never, // listarSeguidores
      {} as never, // listarSiguiendo
      {} as never, // buscarUsuarios
      {} as never // obtenerUsuariosSugeridos
    )
  })

  it('debería inicializarse UsuarioController correctamente con sus casos de uso', async () => {
    expect(controller).toBeDefined()
  })

  it('debería inicializarse UsuarioSocialController correctamente con sus casos de uso', async () => {
    expect(socialController).toBeDefined()
  })
})
