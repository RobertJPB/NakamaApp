import { prisma } from '../database/prisma/client'
import { DomainError } from '../../domain/errors/DomainError'

/** true si existe un bloqueo en cualquier dirección entre ambos usuarios. */
export async function existeBloqueoEntre(a: string, b: string): Promise<boolean> {
  if (a === b) return false
  const bloqueo = await prisma.usuarioBloqueo.findFirst({
    where: {
      OR: [
        { bloqueadorId: a, bloqueadoId: b },
        { bloqueadorId: b, bloqueadoId: a },
      ],
    },
    select: { bloqueadorId: true },
  })
  return bloqueo !== null
}

/** Lanza 403 si hay bloqueo entre los usuarios. */
export async function asegurarSinBloqueo(a: string, b: string): Promise<void> {
  if (await existeBloqueoEntre(a, b)) {
    throw new DomainError('No puedes interactuar con este usuario', 403)
  }
}
