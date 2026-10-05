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
  logroDestacado?: {
    id: string
    nombre: string
    descripcion: string
    icono: string
    rareza: 'COMUN' | 'RARO' | 'EPICO' | 'LEGENDARIO'
  }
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

export interface UsuarioPerfil {
  id:            string
  username:      string
  nombreDisplay: string
  avatarUrl?:    string
  bannerUrl?:    string
  bio?:          string
  sitioWeb?:     string
  creadoEn:      string
  totalSeguidores: number
  totalSiguiendo:  number
  totalAnimesLista: number
  totalResenas:    number
  marcoUrl?: string
  logroDestacado?: {
    id: string
    nombre: string
    icono: string
  }
  role?: 'USER' | 'MOD' | 'ADMIN'
  isPlus?: boolean
  nameStyleConfig?: {
    color?: string
    gradient?: string
    animation?: string
  }
  // Privacy settings (populated when user views their own profile/settings)
  perfilPrivado?:   boolean
  resenasPublicas?: boolean
  listasPublicas?:  boolean
}

export interface StatsLista {
  viendo:     number
  completados: number
  pendientes:  number
  enPausa:    number
  abandonados: number
  total:       number
  calificacionPromedioUsuario: number
}
