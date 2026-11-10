interface ColumnaConDueno {
  nombre: string
  usuarioId?: string
  propietarioId?: string
  propietario?: { id: string } | null
}

/**
 * Indica si una entrada de la biblioteca pertenece a la lista dada. En listas compartidas o
 * guardadas los animes son del dueño de la lista, así que además del nombre se compara el dueño
 * (si no, una lista "Favoritos" ajena mezclaría los animes de tu propia lista "Favoritos").
 */
export function perteneceALista(
  entrada: { estados?: string[]; usuarioId?: string },
  columna: ColumnaConDueno
): boolean {
  if (!entrada.estados?.includes(columna.nombre)) return false
  const dueno = columna.propietario?.id ?? columna.usuarioId ?? columna.propietarioId
  return !dueno || !entrada.usuarioId || entrada.usuarioId === dueno
}
