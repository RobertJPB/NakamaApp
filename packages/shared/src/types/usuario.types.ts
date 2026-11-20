export interface Usuario {
  id: string
  email: string
  username: string
  nombreDisplay: string
  avatarUrl?: string | null
  bannerUrl?: string | null
  marcoUrl?: string | null
  /** Marco de la tarjeta del perfil (id del catálogo de cosméticos) */
  marcoPerfil?: string | null
  bio?: string | null
  sitioWeb?: string | null
  perfilPrivado: boolean
  resenasPublicas: boolean
  listasPublicas: boolean
  creadoEn: Date
  actualizadoEn: Date
  ultimoAcceso?: Date
  logroDestacadoId?: string | null
  logroDestacado?: {
    id: string
    nombre: string
    descripcion: string
    icono: string
    rareza: 'COMUN' | 'RARO' | 'EPICO' | 'LEGENDARIO'
  } | null
  role: 'USER' | 'MOD' | 'ADMIN'
  esPremium: boolean
  plusExpiresAt?: Date
  nameStyleConfig?: {
    color?: string
    gradient?: string
    animation?: string
  } | null
  terminosVersion?: string | null
  terminosAceptadosEn?: Date | null
  edadConfirmada?: boolean
  necesitaReaceptarTerminos?: boolean
}

export interface UsuarioPerfil {
  id:            string
  username:      string
  nombreDisplay: string
  avatarUrl?:    string | null
  bannerUrl?:    string | null
  bio?:          string | null
  sitioWeb?:     string | null
  creadoEn:      string
  totalSeguidores: number
  totalSiguiendo:  number
  totalAnimesLista: number
  totalResenas:    number
  marcoUrl?: string | null
  marcoPerfil?: string | null
  logroDestacado?: {
    id: string
    nombre: string
    icono: string
  } | null
  role?: 'USER' | 'MOD' | 'ADMIN'
  esPremium?: boolean
  nameStyleConfig?: {
    color?: string
    gradient?: string
    animation?: string
  } | null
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
