import React from 'react'
import { Layout } from '../../../components/shared/Layout'
import { NoEncontrado } from '../../../components/shared/NoEncontrado'

/** Página 404 para cualquier ruta que no existe */
export const NotFoundPage: React.FC = () => (
  <Layout>
    <NoEncontrado />
  </Layout>
)
