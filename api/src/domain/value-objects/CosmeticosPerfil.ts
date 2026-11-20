/**
 * Fondos y marcos del perfil que acepta la API.
 *
 * Es la copia para el servidor del catálogo de @nakama/shared (cosmeticos.ts): la API en
 * producción corre con `node dist/` y solo puede importar *tipos* del paquete compartido,
 * no valores. Un test comprueba que las dos listas coinciden.
 */
export const COSMETICOS_PLUS_GRATIS_EN_BETA = true

export const PREFIJO_FONDO = 'fondo:'

/** id → nombre y si es de Nakama Plus */
export const MARCOS_PERFIL: Record<string, { nombre: string; premium: boolean }> = {
  neon: { nombre: 'Neón', premium: false },
  dorado: { nombre: 'Dorado', premium: false },
  estrellas: { nombre: 'Polvo de estrellas', premium: false },
  sakura: { nombre: 'Sakura', premium: true },
  neko: { nombre: 'Neko', premium: true },
  cristales: { nombre: 'Amatista', premium: true },
  llamas: { nombre: 'Fuego espiritual', premium: true },
  oni: { nombre: 'Oni', premium: true },
  olas: { nombre: 'Gran ola', premium: true },
  rayo: { nombre: 'Tormenta', premium: true },
}

export const FONDOS_PERFIL: Record<string, { nombre: string; premium: boolean }> = {
  atardecer: { nombre: 'Atardecer', premium: false },
  seigaiha: { nombre: 'Seigaiha', premium: false },
  noche: { nombre: 'Noche estrellada', premium: true },
  hanami: { nombre: 'Hanami', premium: true },
  'neon-city': { nombre: 'Ciudad neón', premium: true },
  aurora: { nombre: 'Aurora', premium: true },
  'luna-carmesi': { nombre: 'Luna carmesí', premium: true },
}

export const IDS_MARCOS_PERFIL = Object.keys(MARCOS_PERFIL) as [string, ...string[]]
