import React from 'react'
import { Layout } from '../../../components/shared/Layout'
import styles from './LegalPages.module.css'

export const CookiesPage: React.FC = () => {
  return (
    <Layout>
      <div className={styles.container}>
        <div className={styles.content}>
          <h1 className={styles.title}>Política de Cookies</h1>
          <p className={styles.lastUpdated}>Última actualización: 26 de Septiembre de 2026</p>

          <section className={styles.section}>
            <h2>1. ¿Qué son las cookies?</h2>
            <p>Las cookies son pequeños archivos de texto que los sitios web almacenan en su ordenador o dispositivo móvil cuando los visita. Permiten que el sitio web recuerde sus acciones y preferencias (como el inicio de sesión, el idioma, el tamaño de la fuente y otras preferencias de visualización) durante un período de tiempo.</p>
          </section>

          <section className={styles.section}>
            <h2>2. ¿Cómo utilizamos las cookies?</h2>
            <p>En Nakama utilizamos cookies para los siguientes propósitos:</p>
            <ul>
              <li><strong>Cookies estrictamente necesarias:</strong> Estas cookies son esenciales para que pueda navegar por el sitio web y utilizar sus funciones, como acceder a áreas seguras del sitio web.</li>
              <li><strong>Cookies de rendimiento:</strong> Estas cookies recopilan información sobre cómo los visitantes utilizan un sitio web, por ejemplo, qué páginas visitan con más frecuencia y si reciben mensajes de error.</li>
              <li><strong>Cookies de funcionalidad:</strong> Estas cookies permiten que el sitio web recuerde las elecciones que usted realiza (como su nombre de usuario o idioma) y proporcionan funciones mejoradas y más personales.</li>
            </ul>
          </section>

          <section className={styles.section}>
            <h2>3. Controlar las cookies</h2>
            <p>Puede controlar y/o eliminar las cookies como desee. Para obtener más detalles, consulte aboutcookies.org. Puede eliminar todas las cookies que ya están en su computadora y puede configurar la mayoría de los navegadores para evitar que se instalen. Sin embargo, si hace esto, es posible que deba ajustar manualmente algunas preferencias cada vez que visite un sitio y es posible que algunos servicios y funcionalidades no funcionen.</p>
          </section>
        </div>
      </div>
    </Layout>
  )
}
