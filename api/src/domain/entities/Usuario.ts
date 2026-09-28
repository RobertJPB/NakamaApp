export interface Usuario {
  id: string
  email: string
  username: string
  nombreDisplay: string
  avatarUrl?: string
  bannerUrl?: string
  marcoUrl?: string
  bio?: string
  sitioWeb?: string
  perfilPrivado: boolean
  resenasPublicas: boolean
  listasPublicas: boolean
  creadoEn: Date
  actualizadoEn: Date
  ultimoAcceso?: Date
  logroDestacadoId?: string
  logroDestacado?: any
  role: 'USER' | 'MOD' | 'ADMIN'
  isPlus: boolean
  plusExpiresAt?: Date
  nameStyleConfig?: {
    color?: string
    gradient?: string
    animation?: string
  }
  stripeCustomerId?: string
  stripeSubscriptionId?: string
}
