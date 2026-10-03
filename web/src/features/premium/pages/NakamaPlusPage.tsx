import React, { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Layout } from '../../../components/shared/Layout'
import { useAuth } from '../../../hooks/useAuth'
import { useNavigate } from 'react-router-dom'
import { api } from '../../../lib/axios'
import { isNativePlatform } from '../../../lib/capacitor'
import styles from './NakamaPlusPage.module.css'
import {
  ShieldCheck,
  Check,
  Crown,
  CreditCard,
  Lock,
} from 'lucide-react'

const PLANES = [
  {
    id: 'mensual',
    nombre: 'Mensual',
    precio: '$2.99',
    periodo: '/ mes',
    ahorro: null,
    popular: false,
  },
  {
    id: 'anual',
    nombre: 'Anual',
    precio: '$19.99',
    periodo: '/ año',
    ahorro: 'Ahorra 44%',
    popular: true,
  },
]

export const NakamaPlusPage: React.FC = () => {
  const { usuario, estaAutenticado } = useAuth()
  const navigate = useNavigate()
  const [planSeleccionado, setPlanSeleccionado] = useState('anual')

  const suscribirseMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/api/pagos/checkout', {
        planId: planSeleccionado
      })
      return res.data
    },
    onSuccess: (data) => {
      if (data.url) {
        window.location.href = data.url
      }
    },
    onError: () => {
      alert('Error al inicializar el pago con Stripe.')
    }
  })

  const handleSuscribirse = () => {
    if (!estaAutenticado) {
      navigate('/auth', { state: { message: 'Debes iniciar sesión para suscribirte a Premium' } })
      return
    }
    suscribirseMutation.mutate()
  }

  const esPremium = (usuario as { esPremium?: boolean, isPlus?: boolean })?.esPremium || (usuario as { esPremium?: boolean, isPlus?: boolean })?.isPlus

  return (
    <Layout>
      <div className={styles.page}>
        
        {esPremium && (
          <div className={styles.yaPremiumAlert}>
            <ShieldCheck size={20} />
            <h2>Ya eres miembro Premium</h2>
            <p>Gracias por apoyar la plataforma. Disfruta de tu experiencia sin anuncios.</p>
          </div>
        )}

        {/* ── Planes y Pago (Directo al grano) ── */}
        {!esPremium && (
          <section className={styles.planesSection}>
            <div className={styles.planesHeader}>
              <h1 className={styles.mainTitle}>Desbloquea la experiencia definitiva</h1>
              <p className={styles.mainSubtitle}>Sin anuncios, personalización total y estadísticas avanzadas.</p>
            </div>

            <div className={styles.planesGrid}>
              {PLANES.map(plan => (
                <button
                  key={plan.id}
                  className={`${styles.planCard} ${planSeleccionado === plan.id ? styles.planSeleccionado : ''} ${plan.popular ? styles.planPopular : ''}`}
                  onClick={() => setPlanSeleccionado(plan.id)}
                >
                  {plan.popular && (
                    <span className={styles.popularBadge}>Más popular</span>
                  )}
                  <span className={styles.planNombre}>{plan.nombre}</span>
                  <span className={styles.planPrecio}>
                    {plan.precio}
                    <span className={styles.planPeriodo}>{plan.periodo}</span>
                  </span>
                  {plan.ahorro && (
                    <span className={styles.planAhorro}>{plan.ahorro}</span>
                  )}
                  {planSeleccionado === plan.id && (
                    <Check size={18} className={styles.planCheck} />
                  )}
                </button>
              ))}
            </div>

            {isNativePlatform() ? (
              <div className={styles.pagoActionWrap} style={{ background: 'var(--color-surface-2)', padding: '24px', borderRadius: '12px', border: '1px solid var(--color-borde)', textAlign: 'center' }}>
                <Crown size={32} style={{ color: '#ffb347', marginBottom: '12px' }} />
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--color-texto)', marginBottom: '8px' }}>Suscripción a Nakama Premium</h2>
                <p style={{ fontSize: '14px', color: 'var(--color-texto-suave)', margin: '0 auto 12px', maxWidth: '400px' }}>
                  Para suscribirte o gestionar tu plan Premium, visita <strong>nakama.app</strong> desde el navegador de tu computadora o dispositivo.
                </p>
              </div>
            ) : (
              <div className={styles.pagoActionWrap}>
                <button
                  className={styles.btnSuscribirse}
                  onClick={handleSuscribirse}
                  disabled={suscribirseMutation.isPending}
                >
                  <CreditCard size={18} />
                  {suscribirseMutation.isPending ? 'Procesando...' : `Suscribirse al plan ${planSeleccionado === 'anual' ? 'Anual' : 'Mensual'}`}
                </button>
                <p className={styles.pagoSeguro}>
                  <Lock size={12} /> Pago seguro gestionado por Stripe · Cancela cuando quieras
                </p>
              </div>
            )}
          </section>
        )}

        {/* ── Comparación ── */}
        <section className={styles.comparacionSection}>
          <div className={styles.tabla}>
            <div className={styles.tablaHeader}>
              <span className={styles.tablaFeature}>Comparativa de beneficios</span>
              <span className={styles.tablaPlan}>Gratis</span>
              <span className={`${styles.tablaPlan} ${styles.tablaPlanPlus}`}>
                <Crown size={14} /> Premium
              </span>
            </div>
            {[
              { feature: 'Cero Anuncios en toda la plataforma', gratis: false, plus: true },
              { feature: 'Acceso completo al catálogo', gratis: true, plus: true },
              { feature: 'Límite de Listas personalizadas', gratis: '5 máx.', plus: 'Ilimitadas' },
              { feature: 'Badge Premium en perfil y reseñas', gratis: false, plus: true },
              { feature: 'Personalización de nombre y colores', gratis: false, plus: true },
              { feature: 'Fondos y marcos personalizados exclusivos', gratis: false, plus: true },
              { feature: 'Estadísticas avanzadas de visualización', gratis: false, plus: true },
            ].map((row, i) => (
              <div key={i} className={styles.tablaRow}>
                <span className={styles.tablaFeature}>{row.feature}</span>
                <span className={styles.tablaValue}>
                  {typeof row.gratis === 'boolean' ? (
                    row.gratis ? <Check size={16} className={styles.checkOk} /> : <span className={styles.checkNo}>—</span>
                  ) : (
                    <span className={styles.tablaText}>{row.gratis}</span>
                  )}
                </span>
                <span className={`${styles.tablaValue} ${styles.tablaValuePlus}`}>
                  {typeof row.plus === 'boolean' ? (
                    row.plus ? <Check size={16} className={styles.checkOkPlus} /> : <span className={styles.checkNo}>—</span>
                  ) : (
                    <span className={styles.tablaTextPlus}>{row.plus}</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </section>

      </div>
    </Layout>
  )
}
