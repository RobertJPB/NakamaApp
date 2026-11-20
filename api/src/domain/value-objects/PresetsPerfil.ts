/**
 * Banners y marcos predefinidos que ofrece el editor de perfil (además de URLs https).
 *
 * El banner se inserta tal cual en el CSS del perfil, así que solo se aceptan estos
 * formatos exactos: nada de url(...) ni texto libre. Los fondos del catálogo de
 * cosméticos (`fondo:<id>`) no se insertan en el CSS: la web los dibuja por su id.
 */
export const BANNER_PRESET =
  /^(linear-gradient\(\d{1,3}deg, #[0-9a-fA-F]{6} 0%, #[0-9a-fA-F]{6} 100%\)|#[0-9a-fA-F]{6}|\/banners\/[a-z0-9_-]+\.png|fondo:[a-z0-9-]{1,30})$/

export const MARCO_PRESET = /^\/marcos\/marco\d{1,3}\.png$/

export const esBannerPreset = (valor: string) => BANNER_PRESET.test(valor)
export const esMarcoPreset = (valor: string) => MARCO_PRESET.test(valor)
