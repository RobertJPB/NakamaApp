import { describe, it, expect, vi, beforeEach } from 'vitest'

// Use vi.hoisted() so the mock variable is available before vi.mock() is called.
const { mockSendMail } = vi.hoisted(() => ({ mockSendMail: vi.fn() }))

vi.mock('nodemailer', () => ({
  default: {
    createTransport: vi.fn(() => ({
      sendMail: mockSendMail,
    })),
  },
}))

import { EmailService } from '../../application/services/EmailService'

describe('EmailService', () => {
  let emailService: EmailService
  const mockLogger = {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
    emailService = new EmailService(mockLogger)
  })

  it('envía un correo correctamente y loguea el messageId', async () => {
    mockSendMail.mockResolvedValueOnce({ messageId: 'msg-12345' })

    await emailService.enviarCorreo('luffy@strawhat.com', 'Bienvenido', '<p>Hola</p>')

    expect(mockSendMail).toHaveBeenCalledWith({
      from: '"Nakama App" <no-reply@nakama.com>',
      to: 'luffy@strawhat.com',
      subject: 'Bienvenido',
      html: '<p>Hola</p>',
    })
    expect(mockLogger.info).toHaveBeenCalledWith(
      expect.stringContaining('[EmailService] Correo enviado a luffy@strawhat.com: msg-12345')
    )
  })

  it('captura y loguea errores cuando sendMail falla sin lanzar excepción no controlada', async () => {
    const errorSimulado = new Error('SMTP connection failed')
    mockSendMail.mockRejectedValueOnce(errorSimulado)

    await expect(
      emailService.enviarCorreo('zoro@strawhat.com', 'Aviso', '<p>Test</p>')
    ).resolves.not.toThrow()

    expect(mockLogger.error).toHaveBeenCalledWith(
      { err: errorSimulado },
      expect.stringContaining('[EmailService] Error enviando correo a zoro@strawhat.com:')
    )
  })

  it('notificarEstreno genera el asunto y plantilla html correcta', async () => {
    mockSendMail.mockResolvedValueOnce({ messageId: 'msg-estreno-99' })

    await emailService.notificarEstreno(
      'nami@strawhat.com',
      'One Piece Film Red',
      'https://nakama.tv/anime/one-piece-red'
    )

    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'nami@strawhat.com',
        subject: '¡El estreno de "One Piece Film Red" ya está aquí! 🎉',
        html: expect.stringContaining('One Piece Film Red'),
      })
    )
  })
})
