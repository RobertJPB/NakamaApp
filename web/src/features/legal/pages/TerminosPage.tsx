import React from 'react'
import { Layout } from '../../../components/shared/Layout'
import styles from './LegalPages.module.css'

export const TerminosPage: React.FC = () => {
  return (
    <Layout>
      <div className={styles.container}>
        <div className={styles.content}>
          <h1 className={styles.title}>Términos y Condiciones de Uso</h1>
          <p className={styles.lastUpdated}>Última actualización: 24 de Septiembre de 2026</p>

          <section className={styles.section}>
            <h2>1. Aceptación de los Términos</h2>
            <p>Al acceder y utilizar Nakama (la "Aplicación"), usted acepta estar sujeto a estos Términos y Condiciones de Uso. Si no está de acuerdo con alguna parte de estos términos, no podrá acceder a la Aplicación.</p>
          </section>

          <section className={styles.section}>
            <h2>2. Contenido Generado por el Usuario (UGC)</h2>
            <p>Nakama permite a los usuarios publicar reseñas, listas, comentarios y participar en comunidades. Usted es el único responsable del contenido que publique.</p>
            <ul>
              <li><strong>Cero Tolerancia a Contenido Ofensivo:</strong> Está estrictamente prohibido publicar contenido que sea difamatorio, obsceno, abusivo, acosador, o que incite al odio o violencia.</li>
              <li><strong>Moderación y Reportes:</strong> Nakama proporciona herramientas para reportar contenido inapropiado y bloquear usuarios abusivos. Nuestro equipo de moderación revisará los reportes y tomará las medidas necesarias, incluyendo la eliminación del contenido y la suspensión permanente de la cuenta, en un plazo no mayor a 24 horas tras la detección.</li>
              <li>Nos reservamos el derecho de eliminar cualquier contenido que consideremos inapropiado sin previo aviso.</li>
            </ul>
          </section>

          <section className={styles.section}>
            <h2>3. Cuentas de Usuario</h2>
            <p>Para utilizar ciertas características de la Aplicación, debe crear una cuenta. Usted es responsable de salvaguardar su contraseña y de todas las actividades que ocurran bajo su cuenta.</p>
            <p><strong>Eliminación de Cuenta:</strong> Puede eliminar su cuenta en cualquier momento desde la sección de Configuración de la Aplicación. Al eliminar su cuenta, se borrarán sus datos personales, reseñas y contenido asociado de acuerdo con nuestra Política de Privacidad.</p>
          </section>

          <section className={styles.section}>
            <h2>4. Propiedad Intelectual</h2>
            <p>La Aplicación y su contenido original (excluyendo el contenido proporcionado por los usuarios y la metadata de animes proveniente de fuentes públicas como Jikan API u Open Library), características y funcionalidad son y seguirán siendo propiedad exclusiva de Nakama y sus licenciantes.</p>
          </section>

          <section className={styles.section}>
            <h2>5. Pagos y Suscripciones (Nakama Plus)</h2>
            <p>Ciertas partes de la Aplicación pueden facturarse mediante suscripción ("Nakama Plus"). Las suscripciones se renuevan automáticamente a menos que se cancelen. Utilizamos Stripe como procesador de pagos seguro y no almacenamos los datos de su tarjeta de crédito en nuestros servidores.</p>
          </section>

          <section className={styles.section}>
            <h2>6. Cambios en los Términos</h2>
            <p>Nos reservamos el derecho, a nuestra sola discreción, de modificar o reemplazar estos Términos en cualquier momento. Si una revisión es material, intentaremos proporcionar un aviso de al menos 30 días antes de que los nuevos términos entren en vigor.</p>
          </section>

          <section className={styles.section}>
            <h2>7. Contacto</h2>
            <p>Si tiene alguna pregunta sobre estos Términos, comuníquese con nosotros a través de los canales oficiales de soporte en la plataforma.</p>
          </section>
        </div>
      </div>
    </Layout>
  )
}
