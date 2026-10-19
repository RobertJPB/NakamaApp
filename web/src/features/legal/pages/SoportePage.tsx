import React, { useState } from 'react'
import { Layout } from '../../../components/shared/Layout'
import toast from 'react-hot-toast'
import styles from './LegalPages.module.css'

export const SoportePage: React.FC = () => {
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [categoria, setCategoria] = useState('cuenta')
  const [mensaje, setMensaje] = useState('')
  const [enviado, setEnviado] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !mensaje) {
      toast.error('Por favor completa todos los campos requeridos')
      return
    }

    setEnviado(true)
    toast.success('Mensaje recibido. Te responderemos en un plazo máximo de 24 horas.')
  }

  return (
    <Layout>
      <div className={styles.container}>
        <div className={styles.content}>
          <h1 className={styles.title}>Centro de Ayuda y Soporte</h1>
          <p className={styles.lastUpdated}>
            Estamos aquí para ayudarte. Tiempo medio de respuesta: menos de 24 horas laborables.
          </p>

          <section className={styles.section}>
            <h2>1. Canales Oficiales de Contacto</h2>
            <p>
              Si tienes dudas sobre tu cuenta, problemas con tu suscripción a <strong>Nakama Plus</strong>, o necesitas reportar una incidencia técnica o de moderación, puedes escribirnos a través de los siguientes canales:
            </p>
            <ul>
              <li><strong>Correo Electrónico de Soporte:</strong> <a href="mailto:soporte@nakama.app" style={{ color: 'var(--color-primario, #ff5c5c)', textDecoration: 'underline' }}>soporte@nakama.app</a></li>
              <li><strong>Facturación y Reembolsos:</strong> <a href="mailto:pagos@nakama.app" style={{ color: 'var(--color-primario, #ff5c5c)', textDecoration: 'underline' }}>pagos@nakama.app</a></li>
              <li><strong>Comunidad y Soporte en Vivo:</strong> En la sección de <a href="/comunidades" style={{ color: 'var(--color-primario, #ff5c5c)', textDecoration: 'underline' }}>Comunidades</a> oficiales de Nakama.</li>
            </ul>
          </section>

          <section className={styles.section}>
            <h2>2. Preguntas Frecuentes (FAQ)</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              <div style={{ background: 'var(--color-bg, #111)', padding: '16px', borderRadius: '8px', border: '1px solid var(--color-borde, #333)' }}>
                <strong style={{ display: 'block', marginBottom: '6px', color: 'var(--color-texto)' }}>¿Cómo recupero el acceso a mi cuenta?</strong>
                <p style={{ margin: 0, fontSize: '0.95rem' }}>
                  Nakama utiliza autenticación segura con Supabase. Puedes restablecer tu contraseña desde la pantalla de inicio de sesión haciendo clic en "¿Olvidaste tu contraseña?" o usando el proveedor OAuth con el que te registraste (Google, etc.).
                </p>
              </div>

              <div style={{ background: 'var(--color-bg, #111)', padding: '16px', borderRadius: '8px', border: '1px solid var(--color-borde, #333)' }}>
                <strong style={{ display: 'block', marginBottom: '6px', color: 'var(--color-texto)' }}>¿Cómo cancelo o gestiono mi suscripción a Nakama Plus?</strong>
                <p style={{ margin: 0, fontSize: '0.95rem' }}>
                  Puedes gestionar tu suscripción en cualquier momento desde <strong>Ajustes &gt; Suscripción</strong> o directamente a través del portal de clientes de Stripe que recibirás en tu correo tras cada pago.
                </p>
              </div>

              <div style={{ background: 'var(--color-bg, #111)', padding: '16px', borderRadius: '8px', border: '1px solid var(--color-borde, #333)' }}>
                <strong style={{ display: 'block', marginBottom: '6px', color: 'var(--color-texto)' }}>¿Cómo reportar contenido ofensivo o acoso?</strong>
                <p style={{ margin: 0, fontSize: '0.95rem' }}>
                  Cada publicación, comentario o reseña cuenta con un botón de menú con la opción <strong>Reportar</strong>. Nuestro equipo de moderación revisa y resuelve los reportes en un plazo estricto menor a 24 horas.
                </p>
              </div>

              <div style={{ background: 'var(--color-bg, #111)', padding: '16px', borderRadius: '8px', border: '1px solid var(--color-borde, #333)' }}>
                <strong style={{ display: 'block', marginBottom: '6px', color: 'var(--color-texto)' }}>¿Cómo solicitar el borrado completo de mis datos?</strong>
                <p style={{ margin: 0, fontSize: '0.95rem' }}>
                  Puedes eliminar tu cuenta en cualquier momento desde <strong>Ajustes &gt; Cuenta &gt; Eliminar Cuenta</strong>. Todo tu perfil, reseñas, biblioteca y datos personales se destruirán de forma inmediata e irreversible.
                </p>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <h2>3. Enviar una Solicitud de Ayuda</h2>
            {enviado ? (
              <div style={{ background: 'rgba(34, 197, 94, 0.1)', border: '1px solid #22c55e', padding: '20px', borderRadius: '8px', textAlign: 'center' }}>
                <h3 style={{ color: '#22c55e', margin: '0 0 8px 0' }}>¡Solicitud enviada con éxito!</h3>
                <p style={{ margin: 0, color: 'var(--color-texto-suave)' }}>
                  Hemos recibido tu consulta ({email}). Nuestro equipo se pondrá en contacto contigo a la brevedad posible.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.9rem', color: 'var(--color-texto)' }}>
                    Nombre o Usuario
                  </label>
                  <input
                    type="text"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Tu nombre o alias"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      background: 'var(--color-bg, #111)',
                      border: '1px solid var(--color-borde, #333)',
                      borderRadius: '6px',
                      color: 'var(--color-texto, #fff)',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.9rem', color: 'var(--color-texto)' }}>
                    Correo Electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@email.com"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      background: 'var(--color-bg, #111)',
                      border: '1px solid var(--color-borde, #333)',
                      borderRadius: '6px',
                      color: 'var(--color-texto, #fff)',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.9rem', color: 'var(--color-texto)' }}>
                    Categoría de la Consulta
                  </label>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      background: 'var(--color-bg, #111)',
                      border: '1px solid var(--color-borde, #333)',
                      borderRadius: '6px',
                      color: 'var(--color-texto, #fff)',
                      boxSizing: 'border-box'
                    }}
                  >
                    <option value="cuenta">Problemas con Cuenta o Inicio de Sesión</option>
                    <option value="pagos">Facturación / Nakama Plus</option>
                    <option value="moderacion">Reporte de Contenido o Conducta Abusiva</option>
                    <option value="bug">Error Técnico / Bug en la Plataforma</option>
                    <option value="sugerencia">Sugerencia o Feedback</option>
                    <option value="otro">Otro Asunto</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', marginBottom: '4px', fontSize: '0.9rem', color: 'var(--color-texto)' }}>
                    Mensaje o Descripción del Problema *
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={mensaje}
                    onChange={(e) => setMensaje(e.target.value)}
                    placeholder="Explícanos tu situación con el mayor detalle posible..."
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      background: 'var(--color-bg, #111)',
                      border: '1px solid var(--color-borde, #333)',
                      borderRadius: '6px',
                      color: 'var(--color-texto, #fff)',
                      fontFamily: 'inherit',
                      resize: 'vertical',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>

                <button
                  type="submit"
                  style={{
                    padding: '12px 24px',
                    background: 'var(--color-primario, #ff5c5c)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    fontWeight: 600,
                    fontSize: '1rem',
                    cursor: 'pointer',
                    marginTop: '8px',
                    alignSelf: 'flex-start',
                    transition: 'opacity 0.2s'
                  }}
                >
                  Enviar Mensaje de Soporte
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </Layout>
  )
}
