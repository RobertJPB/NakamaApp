import React from 'react'
import { Layout } from '../../../components/shared/Layout'
import styles from './LegalPages.module.css'

export const PrivacidadPage: React.FC = () => {
  return (
    <Layout>
      <div className={styles.container}>
        <div className={styles.content}>
          <h1 className={styles.title}>Política de Privacidad</h1>
          <p className={styles.lastUpdated}>Última actualización: 24 de Septiembre de 2026</p>

          <section className={styles.section}>
            <h2>1. Información que Recopilamos</h2>
            <p>En Nakama, recopilamos diferentes tipos de información para proporcionarle y mejorar nuestro servicio:</p>
            <ul>
              <li><strong>Información de la Cuenta:</strong> Nombre de usuario, dirección de correo electrónico, contraseña cifrada e imagen de perfil.</li>
              <li><strong>Contenido Generado (UGC):</strong> Las reseñas, comentarios, listas, progreso de episodios e interacción que usted genera voluntariamente en la plataforma.</li>
              <li><strong>Datos de Uso y Dispositivo:</strong> Tokens para notificaciones Push (Firebase Cloud Messaging), tipo de dispositivo (App Móvil vs Web) y métricas de uso generales para asegurar el buen funcionamiento de la app.</li>
            </ul>
          </section>

          <section className={styles.section}>
            <h2>2. Uso de la Información</h2>
            <p>Utilizamos la información recopilada para varios propósitos:</p>
            <ul>
              <li>Proporcionar, mantener y mejorar la Aplicación.</li>
              <li>Permitirle participar en funciones interactivas y comunidades.</li>
              <li>Proporcionar atención al cliente y herramientas de moderación.</li>
              <li>Enviar notificaciones relevantes (como respuestas a sus comentarios o recordatorios de episodios).</li>
              <li>Monitorizar el uso de la Aplicación y prevenir problemas técnicos o de seguridad.</li>
            </ul>
          </section>

          <section className={styles.section}>
            <h2>3. Retención y Eliminación de Datos</h2>
            <p>Retendremos su información personal solo durante el tiempo necesario para los fines establecidos en esta Política de Privacidad.</p>
            <p><strong>Derecho al Olvido (Eliminación de Cuenta):</strong> Usted tiene el derecho a eliminar su cuenta en cualquier momento. Esto puede hacerlo directamente desde la sección "Ajustes -&gt; Cuenta" en la aplicación. Al solicitar la eliminación de su cuenta, todos sus datos personales, credenciales, tokens de notificación y contenido asociado serán eliminados de nuestras bases de datos de forma permanente e irreversible.</p>
          </section>

          <section className={styles.section}>
            <h2>4. Compartir Información</h2>
            <p>No vendemos, alquilamos ni compartimos su información personal con terceros, excepto en los siguientes casos:</p>
            <ul>
              <li>Para procesar pagos de suscripciones (ej. Stripe).</li>
              <li>Para cumplir con una obligación legal o requerimiento de autoridades competentes.</li>
              <li>Para proteger y defender los derechos o propiedad de Nakama o la seguridad de nuestros usuarios.</li>
            </ul>
          </section>

          <section className={styles.section}>
            <h2>5. Seguridad de los Datos</h2>
            <p>La seguridad de sus datos es importante para nosotros, pero recuerde que ningún método de transmisión a través de Internet o método de almacenamiento electrónico es 100% seguro. Aunque nos esforzamos por utilizar medios comercialmente aceptables para proteger su información personal, no podemos garantizar su seguridad absoluta.</p>
          </section>

          <section className={styles.section}>
            <h2>6. Privacidad de los Menores</h2>
            <p>Nuestra Aplicación no está dirigida a menores de 13 años. No recopilamos a sabiendas información personal de menores de 13 años. Si descubrimos que un menor de 13 años nos ha proporcionado información personal, la eliminaremos inmediatamente de nuestros servidores.</p>
          </section>

          <section className={styles.section}>
            <h2>7. Cambios en esta Política</h2>
            <p>Podemos actualizar nuestra Política de Privacidad de vez en cuando. Le notificaremos de cualquier cambio publicando la nueva Política de Privacidad en esta página y/o enviándole una notificación en la app.</p>
          </section>
        </div>
      </div>
    </Layout>
  )
}
