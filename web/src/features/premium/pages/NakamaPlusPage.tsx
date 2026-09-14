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
  Star,
  Trophy,
  Zap,
  Check,
  Crown,
  CreditCard,
  Lock,
} from 'lucide-react'

const BENEFICIOS = [
  {
    icon: <BellOff size={22} />,
    titulo: 'Sin anuncios',
    desc: 'Navega por Nakama sin ningún tipo de publicidad o interrupción.',
    color: '#43b581',
  },
  {
    icon: <Palette size={22} />,
    titulo: 'Nombre exclusivo',
    desc: 'Personaliza tu nombre con colores, gradientes y animaciones únicas.',
    color: '#9c88ff',
  },
  {
    icon: <ShieldCheck size={22} />,
    titulo: 'Badge verificado',
    desc: 'Muestra el ícono ✦ Plus junto a tu nombre en toda la plataforma.',
    color: '#ffc107',
  },
  {
    icon: <Star size={22} />,
    titulo: 'Hasta 10 favoritos',
    desc: 'Añade hasta 10 animes a tu sección de favoritos del perfil (vs 4 en el plan gratuito).',
    color: '#ff6b81',
  },
  {
    icon: <Trophy size={22} />,
    titulo: 'Estadísticas avanzadas',
    desc: 'Accede a gráficos detallados sobre tus hábitos de consumo y géneros favoritos.',
    color: '#4fc3f7',
  },
  {
    icon: <Zap size={22} />,
    titulo: 'Acceso prioritario',
    desc: 'Sé el primero en probar nuevas funciones y betas de la plataforma.',
    color: '#ff9800',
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
          <div className={styles.heroBadge}>
            <Crown size={14} />
            <span>Nakama Plus</span>
          </div>
          <h1 className={styles.heroTitle}>
            Eleva tu experiencia<br />
            <span className={styles.heroGradient}>al siguiente nivel</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Desbloquea funciones exclusivas, personalización total y una experiencia
            sin interrupciones por menos de lo que cuesta un café al mes.
          </p>

          {esPremium && (
            <div className={styles.yaPremium}>
              <ShieldCheck size={18} />
              Ya eres miembro de Nakama Plus · Gracias por tu apoyo 🎉
            </div>
          )}
        </div>

        {/* ── Beneficios ── */}
        <section className={styles.beneficiosSection}>
          <h2 className={styles.sectionTitle}>¿Qué incluye?</h2>
          <div className={styles.beneficiosGrid}>
            {BENEFICIOS.map((b, i) => (
              <div key={i} className={styles.beneficioCard}>
                <div className={styles.beneficioIcon} style={{ color: b.color, background: b.color + '18' }}>
                  {b.icon}
                </div>
                <div>
                  <h3 className={styles.beneficioTitulo}>{b.titulo}</h3>
                  <p className={styles.beneficioDesc}>{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Comparación ── */}
        <section className={styles.comparacionSection}>
          <h2 className={styles.sectionTitle}>Gratuito vs Plus</h2>
          <div className={styles.tabla}>
            <div className={styles.tablaHeader}>
              <span className={styles.tablaFeature}>Función</span>
              <span className={styles.tablaPlan}>Gratis</span>
              <span className={`${styles.tablaPlan} ${styles.tablaPlanPlus}`}>
                <Crown size={13} /> Plus
              </span>
            </div>
            {[
              { feature: 'Acceso a la plataforma', gratis: true, plus: true },
              { feature: 'Reseñas y listas', gratis: true, plus: true },
              { feature: 'Animes favoritos', gratis: '4 máx.', plus: '10 máx.' },
              { feature: 'Anuncios', gratis: 'Sí', plus: 'No' },
              { feature: 'Badge Plus', gratis: false, plus: true },
              { feature: 'Nombre personalizado', gratis: false, plus: true },
              { feature: 'Estadísticas avanzadas', gratis: false, plus: true },
              { feature: 'Acceso anticipado', gratis: false, plus: true },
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
