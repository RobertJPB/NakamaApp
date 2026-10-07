import { initializeApp, cert } from 'firebase-admin/app'
import { getMessaging } from 'firebase-admin/messaging'
import { logger } from '../../config/logger'
import { env } from '../../config/env'

class FirebaseService {
  private initialized = false

  constructor() {
    this.init()
  }

  private init() {
    if (this.initialized) return

    try {
      if (env.FIREBASE_SERVICE_ACCOUNT) {
        let serviceAccount
        try {
          // Si está en Base64
          const decoded = Buffer.from(env.FIREBASE_SERVICE_ACCOUNT, 'base64').toString('utf8')
          serviceAccount = JSON.parse(decoded)
        } catch {
          // Si está en JSON plano
          serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)
        }

        initializeApp({
          credential: cert(serviceAccount),
        })

        this.initialized = true
        logger.info('Firebase Admin inicializado correctamente')
      } else {
        logger.warn(
          'FIREBASE_SERVICE_ACCOUNT no está configurado en .env. Las notificaciones Push no se enviarán.'
        )
      }
    } catch (err) {
      logger.error({ err }, 'Error al inicializar Firebase Admin')
    }
  }

  async sendPushNotificationToUser(
    fcmTokens: string[],
    titulo: string,
    mensaje: string,
    data?: Record<string, string>
  ) {
    if (!this.initialized || fcmTokens.length === 0) return

    try {
      const message = {
        notification: {
          title: titulo,
          body: mensaje,
        },
        data: data,
        tokens: fcmTokens,
      }

      const response = await getMessaging().sendEachForMulticast(message)
      if (response.failureCount > 0) {
        logger.warn(`Push: Fallaron ${response.failureCount} notificaciones`)
        response.responses.forEach((res: any, idx: number) => {
          if (!res.success) {
            logger.error(
              { error: res.error, token: fcmTokens[idx] },
              'Error al enviar Push a un token'
            )
            // Podríamos querer eliminar tokens inválidos de la base de datos aquí (NotRegistered, etc)
          }
        })
      }
    } catch (error) {
      logger.error({ error }, 'Error catastrófico al enviar Firebase Push')
    }
  }
}

export const firebaseService = new FirebaseService()
