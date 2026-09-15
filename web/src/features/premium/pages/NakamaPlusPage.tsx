import React, { useState } from 'react'
import { Layout } from '../../../components/shared/Layout'
import { useAuth } from '../../../hooks/useAuth'
import { useNavigate } from 'react-router-dom'
import styles from './NakamaPlusPage.module.css'
import {
  Sparkles,
  ShieldCheck,
  Palette,
  BellOff,
  Trophy,
  Check,
  Crown,
  CreditCard,
  Lock,
  Library,
} from 'lucide-react'

const BENEFICIOS = [
  {
    icon: <BellOff size={28} />,
    titulo: 'Experiencia inmersiva',
    desc: 'Navega por toda la plataforma sin interrupciones. Cero anuncios, 100% anime.',
    color: '#43b581',
    className: 'bentoWide'
  },
  {
    icon: <ShieldCheck size={28} />,
    titulo: 'Status verificado',
    desc: 'Luce el badge ✦ Premium en tu perfil y reseñas.',
    color: '#ffc107',
    className: 'bentoSquare'
  },
  {
    icon: <Library size={28} />,
    titulo: 'Colecciones sin límite',
    desc: 'Crea todas las listas personalizadas que quieras (Gratis: 10 listas).',
    color: '#ff6b81',
    className: 'bentoSquare'
  },
  {
    icon: <Trophy size={28} />,
    titulo: 'Insights avanzados',
    desc: 'Descubre tus géneros más vistos y analiza tus hábitos con estadísticas.',
    color: '#4fc3f7',
    className: 'bentoWide'
  },
  {
    icon: <Palette size={28} />,
    titulo: 'Identidad única',
    desc: 'Personaliza tu nombre con colores, gradientes y un marco para tu avatar.',
    color: '#9c88ff',
    className: 'bentoFull'
  },
]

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
  const [procesando, setProcesando] = useState(false)

  const handleSuscribirse = async () => {
    if (!estaAutenticado) {
      navigate('/auth', { state: { message: 'Debes iniciar sesión para suscribirte a Nakama Plus' } })
      return
    }
    setProcesando(true)
    // TODO: integrar con Stripe Checkout
    setTimeout(() => {
      setProcesando(false)
      alert('Integración con Stripe próximamente disponible.')
    }, 1200)
  }

  const esPremium = (usuario as any)?.esPremium || (usuario as any)?.isPlus

  return (
    <Layout>
      <div className={styles.page}>
        {/* ── Hero ── */}
        <div className={styles.hero}>
          <h1 className={styles.heroTitle}>
            Nakama Plus
          </h1>
          <p className={styles.heroSubtitle}>
            Disfruta de una experiencia sin límites. Navega sin anuncios, personaliza tu perfil y apoya el desarrollo de la plataforma.
          </p>

          {esPremium && (
            <div className={styles.yaPremium}>
              <ShieldCheck size={18} />
              Ya eres miembro · Gracias 🎉
            </div>
          )}
        </div>

        {/* ── Beneficios (Zen Editorial) ── */}
        <section className={styles.zenSection}>
          <div className={styles.zenHeader}>
            <span className={styles.zenLabel}>LA EXPERIENCIA</span>
            <h2 className={styles.zenHeading}>Más anime, menos ruido.</h2>
          </div>

          <div className={styles.zenList}>
            {BENEFICIOS.map((b, i) => (
              <div 
                key={i} 
                className={`${styles.zenItem} ${i % 2 !== 0 ? styles.zenItemOffset : ''}`}
                style={{ '--zen-color': b.color } as React.CSSProperties}
              >
                <div className={styles.zenItemNumber}>0{i + 1}</div>
                <div className={styles.zenItemMain}>
                  <div className={styles.zenItemIcon}>{b.icon}</div>
                  <h3 className={styles.zenItemTitle}>{b.titulo}</h3>
                  <p className={styles.zenItemDesc}>{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Comparación ── */}
        <section className={styles.comparacionSection}>
          <h2 className={styles.sectionTitle}>Comparativa</h2>
          <div className={styles.tabla}>
            <div className={styles.tablaHeader}>
              <span className={styles.tablaFeature}>Función</span>
              <span className={styles.tablaPlan}>Gratis</span>
              <span className={`${styles.tablaPlan} ${styles.tablaPlanPlus}`}>
                <Crown size={13} /> Premium
              </span>
            </div>
            {[
              { feature: 'Acceso a la plataforma', gratis: true, plus: true },
              { feature: 'Límite de Favoritos', gratis: '10 máx.', plus: '10 máx.' },
              { feature: 'Anuncios', gratis: 'Sí', plus: 'No' },
              { feature: 'Listas personalizadas', gratis: '10 máx.', plus: 'Ilimitadas' },
              { feature: 'Badge Premium', gratis: false, plus: true },
              { feature: 'Nombre personalizado', gratis: false, plus: true },
              { feature: 'Estadísticas avanzadas', gratis: false, plus: true },
            ].map((row, i) => (
              <div key={i} className={styles.tablaRow}>
                <span className={styles.tablaFeature}>{row.feature}</span>
                <span className={styles.tablaValue}>
                  {typeof row.gratis === 'boolean' ? (
                    row.gratis ? <Check size={15} className={styles.checkOk} /> : <span className={styles.checkNo}>—</span>
                  ) : (
                    <span className={styles.tablaText}>{row.gratis}</span>
                  )}
                </span>
                <span className={`${styles.tablaValue} ${styles.tablaValuePlus}`}>
                  {typeof row.plus === 'boolean' ? (
                    row.plus ? <Check size={15} className={styles.checkOkPlus} /> : <span className={styles.checkNo}>—</span>
                  ) : (
                    <span className={styles.tablaTextPlus}>{row.plus}</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* ── Planes y Pago ── */}
        {!esPremium && (
          <section className={styles.planesSection}>
            <h2 className={styles.sectionTitle}>Elige tu plan</h2>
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
                    <Check size={16} className={styles.planCheck} />
                  )}
                </button>
              ))}
            </div>

            <button
              className={styles.btnSuscribirse}
              onClick={handleSuscribirse}
              disabled={procesando}
            >
              <CreditCard size={18} />
              {procesando ? 'Procesando...' : 'Suscribirse ahora'}
            </button>

            <p className={styles.pagoSeguro}>
              <Lock size={12} /> Pago seguro · Cancela cuando quieras
            </p>
          </section>
        )}
      </div>
    </Layout>
  )
}
