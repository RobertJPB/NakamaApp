/**
 * Catálogo de cosméticos del perfil: fondos (cabecera) y marcos (tarjeta del perfil).
 *
 * Lo comparten la API (valida qué se puede guardar) y la web (los dibuja). El dibujo de
 * cada uno vive en la web; aquí solo están los ids, nombres y si son de Nakama Plus.
 */

/**
 * Mientras la app esté en beta todos los cosméticos son gratis, también los de Plus.
 * Al salir de la beta basta con ponerlo a false: la API rechazará los de Plus a quien
 * no tenga la suscripción y la web los mostrará con candado.
 */
export const COSMETICOS_PLUS_GRATIS_EN_BETA = true

export interface Cosmetico {
  id: string
  nombre: string
  descripcion: string
  /** Forma parte de Nakama Plus (gratis mientras dure la beta) */
  premium: boolean
}

export const MARCOS_PERFIL = [
  { id: 'neon', nombre: 'Neón', descripcion: 'Borde de luz que cambia de color', premium: false },
  { id: 'dorado', nombre: 'Dorado', descripcion: 'Doble filo dorado con esquinas talladas', premium: false },
  { id: 'estrellas', nombre: 'Polvo de estrellas', descripcion: 'Destellos que titilan en las esquinas', premium: false },
  { id: 'sakura', nombre: 'Sakura', descripcion: 'Ramas de cerezo en flor con pétalos al viento', premium: true },
  { id: 'neko', nombre: 'Neko', descripcion: 'Orejas de gato, bigotes y huellas', premium: true },
  { id: 'cristales', nombre: 'Amatista', descripcion: 'Racimo de cristales que brillan', premium: true },
  { id: 'llamas', nombre: 'Fuego espiritual', descripcion: 'Llamas azules que no se apagan', premium: true },
  { id: 'oni', nombre: 'Oni', descripcion: 'Cuernos, cuerda sagrada y ofuda', premium: true },
  { id: 'olas', nombre: 'Gran ola', descripcion: 'Olas japonesas rompiendo en las esquinas', premium: true },
  { id: 'rayo', nombre: 'Tormenta', descripcion: 'Rayos que recorren el borde', premium: true },
] as const satisfies readonly Cosmetico[]

export const FONDOS_PERFIL = [
  { id: 'atardecer', nombre: 'Atardecer', descripcion: 'Sol poniente sobre las montañas', premium: false },
  { id: 'seigaiha', nombre: 'Seigaiha', descripcion: 'Patrón tradicional de olas', premium: false },
  { id: 'noche', nombre: 'Noche estrellada', descripcion: 'Estrellas que titilan y una estrella fugaz', premium: true },
  { id: 'hanami', nombre: 'Hanami', descripcion: 'Lluvia de pétalos de cerezo', premium: true },
  { id: 'neon-city', nombre: 'Ciudad neón', descripcion: 'Rascacielos con luces de neón', premium: true },
  { id: 'aurora', nombre: 'Aurora', descripcion: 'Luces del norte en movimiento', premium: true },
  { id: 'luna-carmesi', nombre: 'Luna carmesí', descripcion: 'Luna roja entre nubes y torii', premium: true },
] as const satisfies readonly Cosmetico[]

export type IdMarcoPerfil = (typeof MARCOS_PERFIL)[number]['id']
export type IdFondoPerfil = (typeof FONDOS_PERFIL)[number]['id']

/** Los fondos se guardan en bannerUrl con este prefijo (bannerUrl también admite colores e imágenes) */
export const PREFIJO_FONDO = 'fondo:'

export const IDS_MARCOS_PERFIL = MARCOS_PERFIL.map((m) => m.id) as [IdMarcoPerfil, ...IdMarcoPerfil[]]

export const buscarMarcoPerfil = (id?: string | null): Cosmetico | undefined =>
  id ? MARCOS_PERFIL.find((m) => m.id === id) : undefined

/** Devuelve el fondo si el valor del banner es un `fondo:<id>` del catálogo */
export const buscarFondoPerfil = (bannerUrl?: string | null): Cosmetico | undefined =>
  bannerUrl?.startsWith(PREFIJO_FONDO)
    ? FONDOS_PERFIL.find((f) => f.id === bannerUrl.slice(PREFIJO_FONDO.length))
    : undefined

/** Si el usuario no puede equiparse este cosmético */
export const cosmeticoBloqueado = (c: Cosmetico, esPremium: boolean): boolean =>
  c.premium && !esPremium && !COSMETICOS_PLUS_GRATIS_EN_BETA
