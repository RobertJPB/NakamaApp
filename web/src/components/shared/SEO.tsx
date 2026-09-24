import React from 'react'
import { Helmet } from 'react-helmet-async'

interface SEOProps {
  title?: string
  description?: string
  image?: string
  url?: string
  type?: 'website' | 'article' | 'profile'
}

export const SEO: React.FC<SEOProps> = ({
  title = 'Nakama - Tu plataforma de Anime',
  description = 'Únete a Nakama, lleva un registro de tus animes favoritos, comparte reseñas y descubre qué ver a continuación.',
  image = 'https://nakama-app.com/og-default.jpg', // URL por defecto (puede ser el logo grande)
  url = typeof window !== 'undefined' ? window.location.href : 'https://nakama-app.com',
  type = 'website'
}) => {
  const finalTitle = title.includes('Nakama') ? title : `${title} | Nakama`

  return (
    <Helmet>
      {/* Estándar */}
      <title>{finalTitle}</title>
      <meta name="description" content={description} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={url} />
      <meta property="twitter:title" content={finalTitle} />
      <meta property="twitter:description" content={description} />
      <meta property="twitter:image" content={image} />
    </Helmet>
  )
}
