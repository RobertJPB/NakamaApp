import { describe, it, expect, beforeEach } from 'vitest'
import { UsuarioController } from '../UsuarioController'
import { UsuarioSocialController } from '../UsuarioSocialController'

import { createMock } from '../../../__tests__/testHelpers'

describe('UsuarioController & UsuarioSocialController', () => {
  let controller: UsuarioController
  let socialController: UsuarioSocialController

  beforeEach(() => {
    controller = new UsuarioController(
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock() // aceptarTerminosUseCase
    )

    socialController = new UsuarioSocialController(
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock(),
      createMock()
    )
  })

  it('debería inicializarse UsuarioController correctamente con sus casos de uso', async () => {
    expect(controller).toBeDefined()
  })

  it('debería inicializarse UsuarioSocialController correctamente con sus casos de uso', async () => {
    expect(socialController).toBeDefined()
  })
})
