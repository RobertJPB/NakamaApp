import React from 'react'
import { Layout } from '../../../components/shared/Layout'
import styles from './LegalPages.module.css'

export const ReembolsoPage: React.FC = () => {
  return (
    <Layout>
      <div className={styles.container}>
        <div className={styles.content}>
          <h1 className={styles.title}>Política de Reembolso</h1>
          <p className={styles.lastUpdated}>Última actualización: 26 de Septiembre de 2026</p>

          <section className={styles.section}>
            <h2>1. Condiciones Generales</h2>
            <p>En Nakama, nos esforzamos por ofrecer la mejor experiencia a nuestros usuarios premium. Si no está satisfecho con su suscripción a Nakama Plus, puede solicitar un reembolso sujeto a las siguientes condiciones.</p>
          </section>

          <section className={styles.section}>
            <h2>2. Elegibilidad para Reembolsos</h2>
            <p>Los reembolsos solo se otorgan bajo las siguientes circunstancias:</p>
            <ul>
              <li>Solicitudes realizadas dentro de los primeros 14 días posteriores a la compra inicial de la suscripción.</li>
              <li>El servicio ha presentado fallos técnicos documentados que impiden su uso durante un tiempo prolongado.</li>
              <li>Cobros duplicados o erróneos atribuibles a nuestro sistema de pago.</li>
            </ul>
          </section>

          <section className={styles.section}>
            <h2>3. Excepciones</h2>
            <p>No se otorgarán reembolsos en los siguientes casos:</p>
            <ul>
              <li>Renovaciones automáticas de suscripciones si no se cancelaron antes de la fecha de facturación.</li>
              <li>Usuarios cuyas cuentas hayan sido suspendidas o terminadas por violar nuestros Términos y Condiciones.</li>
              <li>Cambios de opinión después del período de 14 días.</li>
            </ul>
          </section>

          <section className={styles.section}>
            <h2>4. Proceso de Solicitud</h2>
            <p>Para solicitar un reembolso, póngase en contacto con nuestro equipo de soporte proporcionando los detalles de su cuenta y el motivo de la solicitud. Evaluaremos su caso y responderemos en un plazo de 3 a 5 días hábiles.</p>
          </section>
        </div>
      </div>
    </Layout>
  )
}
