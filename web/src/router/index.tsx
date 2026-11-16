import React, { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { ErrorBoundary } from '../components/shared/ErrorBoundary'

import { BienvenidaApp, TutorialApp } from '../features/onboarding/components/BienvenidaApp'

const HomePage         = lazy(() => import('../features/anime/pages/HomePage').then(m => ({ default: m.HomePage })))
const AnimePage        = lazy(() => import('../features/anime/pages/AnimePage').then(m => ({ default: m.AnimePage })))
const MangaPage        = lazy(() => import('../features/manga/pages/MangaPage').then(m => ({ default: m.MangaPage })))
const PerfilPage       = lazy(() => import('../features/perfil/pages/PerfilPage').then(m => ({ default: m.PerfilPage })))
const CalendarioPage   = lazy(() => import('../features/anime/pages/CalendarioPage').then(m => ({ default: m.CalendarioPage })))
const EstadisticasPage = lazy(() => import('../features/perfil/pages/EstadisticasPage').then(m => ({ default: m.EstadisticasPage })))
const RankingPage      = lazy(() => import('../features/ranking/pages/RankingPage').then(m => ({ default: m.RankingPage })))
const AuthPage         = lazy(() => import('../features/auth/pages/AuthPage').then(m => ({ default: m.AuthPage })))
const AnimeTiendaPage  = lazy(() => import('../features/anime/pages/AnimeTiendaPage').then(m => ({ default: m.AnimeTiendaPage })))
const DescubrirPage    = lazy(() => import('../features/anime/pages/DescubrirPage').then(m => ({ default: m.DescubrirPage })))
const SearchPage       = lazy(() => import('../features/search/pages/SearchPage').then(m => ({ default: m.SearchPage })))
const BibliotecaPage   = lazy(() => import('../features/biblioteca/pages/BibliotecaPage').then(m => ({ default: m.BibliotecaPage })))
const InvitacionPage   = lazy(() => import('../features/biblioteca/pages/InvitacionPage').then(m => ({ default: m.InvitacionPage })))
const ComunidadPage    = lazy(() => import('../features/comunidad/pages/ComunidadPage').then(m => ({ default: m.ComunidadPage })))
const ColeccionesPage  = lazy(() => import('../features/colecciones/pages/ColeccionesPage').then(m => ({ default: m.ColeccionesPage })))
const FeedPage         = lazy(() => import('../features/feed/pages/FeedPage').then(m => ({ default: m.FeedPage })))
const EditarPerfilPage = lazy(() => import('../features/configuracion/pages/ConfiguracionPage').then(m => ({ default: m.ConfiguracionPage })))
const AjustesPage      = lazy(() => import('../features/configuracion/pages/AjustesPage').then(m => ({ default: m.AjustesPage })))
const RuletaPage       = lazy(() => import('../features/ruleta/pages/RuletaPage').then(m => ({ default: m.RuletaPage })))
const TierListPage     = lazy(() => import('../features/tierlist/pages/TierListPage').then(m => ({ default: m.TierListPage })))
const NakamaPlusPage   = lazy(() => import('../features/premium/pages/NakamaPlusPage').then(m => ({ default: m.NakamaPlusPage })))
const AdminMerchPage   = lazy(() => import('../features/admin/pages/AdminMerchPage').then(m => ({ default: m.AdminMerchPage })))
const AdminModeracionPage = lazy(() => import('../features/admin/pages/AdminModeracionPage').then(m => ({ default: m.AdminModeracionPage })))
const TiendaGeneralPage = lazy(() => import('../features/tienda/pages/TiendaGeneralPage').then(m => ({ default: m.TiendaGeneralPage })))
const TerminosPage     = lazy(() => import('../features/legal/pages/TerminosPage').then(m => ({ default: m.TerminosPage })))
const PrivacidadPage   = lazy(() => import('../features/legal/pages/PrivacidadPage').then(m => ({ default: m.PrivacidadPage })))
const CookiesPage      = lazy(() => import('../features/legal/pages/CookiesPage').then(m => ({ default: m.CookiesPage })))
const ReembolsoPage    = lazy(() => import('../features/legal/pages/ReembolsoPage').then(m => ({ default: m.ReembolsoPage })))
const NotFoundPage     = lazy(() => import('../features/errores/pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })))
const SoportePage      = lazy(() => import('../features/legal/pages/SoportePage').then(m => ({ default: m.SoportePage })))

const PageSkeleton = () => (
  <div style={{ minHeight: '100vh', background: 'var(--color-bg)' }} />
)

// Ruta protegida — redirige al login con aviso si no está autenticado
const RutaPrivada: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { estaAutenticado, cargando } = useAuth()
  const location = useLocation()

  if (cargando) return <PageSkeleton />
  
  if (!estaAutenticado) {
    return (
      <Navigate
        to="/auth"
        state={{ message: 'Debes Iniciar Sesión para acceder a esta función', from: location.pathname }}
        replace
      />
    )
  }
  
  return <>{children}</>
}

// Ruta protegida para administradores
const RutaAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { estaAutenticado, usuario, cargando } = useAuth()
  if (cargando) return <PageSkeleton />
  
  if (!estaAutenticado || usuario?.rol !== 'ADMIN') {
    return <Navigate to="/" replace />
  }
  
  return <>{children}</>
}

// Guard to ensure user completes profile setup (username/name)
const RequireProfile: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { estaAutenticado, usuario, cargando } = useAuth()
  const location = useLocation()

  // Mientras se carga el perfil (la API puede tardar si Render está dormido) se muestran las
  // páginas igualmente; las rutas privadas tienen su propio esqueleto de carga en RutaPrivada.
  // If authenticated but missing username or display name, force redirect to settings
  if (!cargando && estaAutenticado && usuario && (!usuario.username || !usuario.nombreDisplay)) {
    // Only allow them to be on the edit profile page
    if (location.pathname !== '/perfil/editar') {
      return <Navigate to="/perfil/editar" replace />
    }
  }
  
  return <>{children}</>
}

export const AppRouter: React.FC = () => (
  <BrowserRouter>
    <ErrorBoundary>
      <Suspense fallback={<PageSkeleton />}>
        <RequireProfile>
          <BienvenidaApp />
          <TutorialApp />
          <Routes>
            {/* Públicas */}
          <Route path="/"                    element={<HomePage />} />
          <Route path="/auth"                element={<AuthPage />} />
          <Route path="/descubrir"           element={<DescubrirPage />} />
          <Route path="/buscar"              element={<SearchPage />} />
          <Route path="/ranking"             element={<RankingPage />} />
          <Route path="/calendario"          element={<CalendarioPage />} />
          <Route path="/tienda"              element={<TiendaGeneralPage />} />
          <Route path="/anime/:id"           element={<AnimePage />} />
          <Route path="/anime/:id/tienda"    element={<AnimeTiendaPage />} />
          <Route path="/manga/:id"           element={<MangaPage />} />
          <Route path="/perfil/:username"    element={<PerfilPage />} />
          <Route path="/perfil/:username/estadisticas" element={<EstadisticasPage />} />
          <Route path="/comunidades"         element={<ComunidadPage />} />
          <Route path="/comunidades/:id"     element={<ComunidadPage />} />
          <Route path="/colecciones"         element={<ColeccionesPage />} />
          <Route path="/colecciones/:id"     element={<ColeccionesPage />} />
          <Route path="/tierlist"            element={<TierListPage />} />
          <Route path="/ruleta"              element={<RutaPrivada><RuletaPage /></RutaPrivada>} />
          <Route path="/premium"             element={<NakamaPlusPage />} />
          <Route path="/terminos"            element={<TerminosPage />} />
          <Route path="/privacidad"          element={<PrivacidadPage />} />
          <Route path="/cookies"             element={<CookiesPage />} />
          <Route path="/reembolso"           element={<ReembolsoPage />} />
          <Route path="/soporte"             element={<SoportePage />} />

          {/* Privadas */}
          <Route path="/feed"           element={<RutaPrivada><FeedPage /></RutaPrivada>} />
          <Route path="/mi-lista"       element={<RutaPrivada><BibliotecaPage /></RutaPrivada>} />
          <Route path="/lista/invite/:columnaId" element={<RutaPrivada><InvitacionPage /></RutaPrivada>} />
          <Route path="/perfil/editar"  element={<RutaPrivada><EditarPerfilPage /></RutaPrivada>} />
          <Route path="/configuracion"  element={<RutaPrivada><AjustesPage /></RutaPrivada>} />

          {/* Admin */}
          <Route path="/admin/merchandising" element={<RutaAdmin><AdminMerchPage /></RutaAdmin>} />
          <Route path="/admin/moderacion" element={<RutaAdmin><AdminModeracionPage /></RutaAdmin>} />

            {/* Fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </RequireProfile>
      </Suspense>
    </ErrorBoundary>
  </BrowserRouter>
)
