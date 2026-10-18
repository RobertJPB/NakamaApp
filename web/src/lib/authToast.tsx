import toast from 'react-hot-toast'
import { Lock } from 'lucide-react'

export const AUTH_REQUIRED_MESSAGE = 'Debes Iniciar Sesión para acceder a esta función'

/**
 * Aviso sobrio de "sesión requerida": tarjeta oscura con acento ámbar,
 * icono vectorial (sin emoji) y entrada/salida suave.
 */
export function showAuthRequiredToast(message: string = AUTH_REQUIRED_MESSAGE, duration = 3500) {
  toast.custom(
    (t) => (
      <div
        role="status"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 18px 12px 14px',
          background: '#141414',
          color: '#f1f2f6',
          border: '1px solid rgba(255,255,255,0.08)',
          borderLeft: '3px solid #ffc107',
          borderRadius: 4,
          boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
          fontSize: 14,
          fontWeight: 500,
          maxWidth: 380,
          opacity: t.visible ? 1 : 0,
          transform: t.visible ? 'translateY(0)' : 'translateY(-8px)',
          transition: 'opacity 0.28s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <Lock size={16} color="#ffc107" strokeWidth={2.2} style={{ flexShrink: 0 }} />
        <span>{message}</span>
      </div>
    ),
    { id: 'auth-required-toast', duration }
  )
}
