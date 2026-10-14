import { ILogger, NoopLogger } from '../ports/ILogger'
import nodemailer from 'nodemailer'

// Configuración genérica SMTP.
// En producción, el usuario configurará estas variables en el archivo .env
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
  port: parseInt(process.env.SMTP_PORT || '2525'),
  auth: {
    user: process.env.SMTP_USER || 'test_user',
    pass: process.env.SMTP_PASS || 'test_pass',
  },
})

export class EmailService {
  private readonly logger: ILogger

  constructor(logger?: ILogger) {
    this.logger = logger || new NoopLogger()
  }

  /**
   * Envía un correo electrónico general.
   */
  async enviarCorreo(to: string, subject: string, html: string) {
    try {
      const info = await transporter.sendMail({
        from: `"Nakama App" <${process.env.EMAIL_FROM || 'no-reply@nakama.com'}>`,
        to,
        subject,
        html,
      })
      this.logger.info(`[EmailService] Correo enviado a ${to}: ${info.messageId}`)
    } catch (error) {
      this.logger.error({ err: error }, `[EmailService] Error enviando correo a ${to}:`)
    }
  }

  /**
   * Template específico para alertar que un anime ha sido estrenado.
   */
  async notificarEstreno(to: string, tituloAnime: string, linkAnime: string) {
    const subject = `¡El estreno de "${tituloAnime}" ya está aquí! 🎉`
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #111; color: #fff; padding: 20px; border-radius: 8px;">
        <h2 style="color: #ff4757;">¡Hora de ver anime!</h2>
        <p style="font-size: 16px; color: #ddd;">
          Hola Nakama,<br/><br/>
          Te recordamos que el estreno de <strong>${tituloAnime}</strong> ya está disponible según tu lista de recordatorios.
        </p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${linkAnime}" style="background: #ff4757; color: #fff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold; font-size: 16px;">
            Ver Anime
          </a>
        </div>
        <p style="font-size: 12px; color: #888; text-align: center;">
          Recibes este correo porque activaste la campana de recordatorio en Nakama.
        </p>
      </div>
    `
    await this.enviarCorreo(to, subject, html)
  }
}
