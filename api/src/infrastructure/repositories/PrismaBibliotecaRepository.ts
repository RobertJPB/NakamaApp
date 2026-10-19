import { prisma } from '../database/prisma/client'
import {
  IBibliotecaRepository,
  BibliotecaListaItemDTO,
  ColumnaDTO,
} from '../../domain/repositories/IBibliotecaRepository'
import { DomainError } from '../../domain/errors/DomainError'
import { env } from '../../config/env'

export class PrismaBibliotecaRepository implements IBibliotecaRepository {
  async obtenerLista(
    targetUserId: string
  ): Promise<{ usuarioId: string; lista: BibliotecaListaItemDTO[] }> {
    const listaPropia = await prisma.listaUsuario.findMany({
      where: { usuarioId: targetUserId },
      include: { anime: true },
    })
    const colaboraciones = await prisma.colaboradorLista.findMany({
      where: { usuarioId: targetUserId },
      include: { columna: true },
    })

    // Una sola consulta para todas las colaboraciones (evita N+1).
    let listasAjenas: BibliotecaListaItemDTO[] = []
    if (colaboraciones.length > 0) {
      const condiciones = colaboraciones.map(
        (colab: { columna: { usuarioId: string; nombre: string } }) => ({
          usuarioId: colab.columna.usuarioId,
          estados: { has: colab.columna.nombre },
        })
      )
      listasAjenas = await prisma.listaUsuario.findMany({
        where: { OR: condiciones },
        include: { anime: true },
      })
    }
    return { usuarioId: targetUserId, lista: [...listaPropia, ...listasAjenas] }
  }

  async obtenerColumnas(
    targetUserId: string
  ): Promise<{ usuarioId: string; columnas: ColumnaDTO[] }> {
    let columnas = await prisma.columnaKanban.findMany({
      where: { usuarioId: targetUserId },
      orderBy: { orden: 'asc' },
    })
    if (columnas.length === 0) {
      const defaultNames = ['Me gusta', 'Por ver', 'Viendo', 'Terminado']
      const inserts = defaultNames.map((nombre, idx) => ({
        usuarioId: targetUserId,
        nombre,
        orden: idx,
      }))
      await prisma.columnaKanban.createMany({ data: inserts })
      columnas = await prisma.columnaKanban.findMany({
        where: { usuarioId: targetUserId },
        orderBy: { orden: 'asc' },
      })
    }
    const colaboraciones = await prisma.colaboradorLista.findMany({
      where: { usuarioId: targetUserId },
      include: { columna: { include: { usuario: true } } },
    })
    const columnasColaboradas = colaboraciones.map((c) => ({
      ...c.columna,
      esColaborativa: true,
      propietario: c.columna.usuario,
    }))

    const guardadas = await prisma.listaGuardada.findMany({
      where: { usuarioId: targetUserId },
      include: { columna: { include: { usuario: true } } },
    })
    const columnasGuardadas = guardadas.map((g) => ({
      ...g.columna,
      esGuardada: true,
      propietario: g.columna.usuario,
    }))

    return {
      usuarioId: targetUserId,
      columnas: [
        ...columnas.map((c) => ({
          ...c,
          propietarioId: c.usuarioId,
          descripcion: c.descripcion ?? undefined,
          imagenUrl: c.imagenUrl ?? undefined,
        })),
        ...columnasColaboradas.map((c) => ({
          ...c,
          propietarioId: c.usuarioId,
          descripcion: c.descripcion ?? undefined,
          imagenUrl: c.imagenUrl ?? undefined,
        })),
        ...columnasGuardadas.map((c) => ({
          ...c,
          propietarioId: c.usuarioId,
          descripcion: c.descripcion ?? undefined,
          imagenUrl: c.imagenUrl ?? undefined,
        })),
      ],
    }
  }

  async guardarColumna(columnaId: string, usuarioId: string): Promise<void> {
    const columna = await prisma.columnaKanban.findUnique({ where: { id: columnaId } })
    if (!columna) throw new DomainError('Lista no encontrada', 404)
    if (columna.usuarioId === usuarioId)
      throw new DomainError('No puedes guardar tu propia lista', 400)
    await prisma.listaGuardada.upsert({
      where: { usuarioId_columnaId: { usuarioId, columnaId } },
      update: {},
      create: { usuarioId, columnaId },
    })
  }

  async quitarColumnaGuardada(columnaId: string, usuarioId: string): Promise<void> {
    await prisma.listaGuardada
      .delete({
        where: { usuarioId_columnaId: { usuarioId, columnaId } },
      })
      .catch(() => {})
  }

  async generarInvite(columnaId: string, usuarioId: string): Promise<string> {
    const columna = await prisma.columnaKanban.findFirst({ where: { id: columnaId, usuarioId } })
    if (!columna) throw new DomainError('Lista no encontrada o no tienes permisos', 404)
    return `${env.FRONTEND_URL}/lista/invite/${columnaId}`
  }

  async aceptarInvite(columnaId: string, usuarioId: string): Promise<void> {
    const columna = await prisma.columnaKanban.findUnique({ where: { id: columnaId } })
    if (!columna) throw new DomainError('Lista no encontrada', 404)
    if (columna.usuarioId === usuarioId)
      throw new DomainError('No puedes colaborar en tu propia lista', 400)
    const existente = await prisma.colaboradorLista.findUnique({
      where: { columnaId_usuarioId: { columnaId, usuarioId } },
    })
    if (!existente) {
      await prisma.colaboradorLista.create({ data: { columnaId, usuarioId } })
    }
  }

  async crearColumna(
    usuarioId: string,
    dto: { nombre: string; descripcion?: string; imagenUrl?: string }
  ): Promise<import('../../domain/repositories/IBibliotecaRepository').ColumnaDTO> {
    const user = await prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { esPremium: true },
    })
    const count = await prisma.columnaKanban.count({ where: { usuarioId } })

    // 4 listas por defecto + 5 listas personalizadas = 9
    if (!user?.esPremium && count >= 9) {
      throw new DomainError(
        'Has alcanzado el límite de 5 listas personalizadas. Obtén Premium para crear listas ilimitadas.',
        403
      )
    }

    const nuevaCol = await prisma.columnaKanban.create({
      data: {
        usuarioId,
        nombre: dto.nombre,
        descripcion: dto.descripcion,
        imagenUrl: dto.imagenUrl,
        orden: count,
      },
    })
    return {
      id: nuevaCol.id,
      nombre: nuevaCol.nombre,
      descripcion: nuevaCol.descripcion || undefined,
      imagenUrl: nuevaCol.imagenUrl || undefined,
      propietarioId: nuevaCol.usuarioId,
      creadoEn: nuevaCol.creadoEn,
    }
  }

  async actualizarColumna(
    columnaId: string,
    usuarioId: string,
    dto: Record<string, unknown>
  ): Promise<import('../../domain/repositories/IBibliotecaRepository').ColumnaDTO> {
    const columna = await prisma.columnaKanban.findFirst({ where: { id: columnaId, usuarioId } })
    if (!columna) throw new DomainError('Lista no encontrada o no tienes permisos', 404)
    const col = await prisma.columnaKanban.update({
      where: { id: columnaId },
      data: {
        nombre: typeof dto.nombre === 'string' ? dto.nombre : columna.nombre,
        descripcion:
          typeof dto.descripcion === 'string'
            ? dto.descripcion
            : dto.descripcion === null
              ? null
              : columna.descripcion,
        imagenUrl:
          typeof dto.imagenUrl === 'string'
            ? dto.imagenUrl
            : dto.imagenUrl === null
              ? null
              : columna.imagenUrl,
        esPrivada: typeof dto.esPrivada === 'boolean' ? dto.esPrivada : columna.esPrivada,
      },
    })
    return {
      id: col.id,
      nombre: col.nombre,
      descripcion: col.descripcion || undefined,
      imagenUrl: col.imagenUrl || undefined,
      propietarioId: col.usuarioId,
      creadoEn: col.creadoEn,
    }
  }

  async verificarColaborador(
    usuarioId: string,
    propietarioId: string,
    estado?: string
  ): Promise<void> {
    if (!estado) {
      const esColab = await prisma.colaboradorLista.findFirst({
        where: { usuarioId, columna: { usuarioId: propietarioId } },
      })
      if (!esColab) throw new DomainError('No tienes permisos', 403)
      return
    }
    const esColab = await prisma.colaboradorLista.findFirst({
      where: { usuarioId, columna: { usuarioId: propietarioId, nombre: estado } },
    })
    if (!esColab) throw new DomainError('No tienes permisos para editar esta lista', 403)
  }

  async eliminarColumna(columnaId: string, usuarioId: string): Promise<void> {
    const columna = await prisma.columnaKanban.findUnique({
      where: { id: columnaId },
    })
    if (!columna) throw new DomainError('Columna no encontrada', 404)
    if (columna.usuarioId !== usuarioId)
      throw new DomainError('No autorizado para eliminar esta columna', 403)

    await prisma.columnaKanban.delete({
      where: { id: columnaId },
    })
  }

  async toggleFavorito(
    animeId: string,
    usuarioId: string
  ): Promise<{ mensaje: string; esFavorito: boolean }> {
    let entrada = await prisma.listaUsuario.findUnique({
      where: { usuarioId_animeId: { usuarioId, animeId } },
    })
    if (!entrada) {
      const favsCount = await prisma.listaUsuario.count({ where: { usuarioId, esFavorito: true } })
      if (favsCount >= 10)
        throw new DomainError('Límite de 10 favoritos alcanzado. Elimina uno primero.', 400)
      entrada = await prisma.listaUsuario.create({
        data: { usuarioId, animeId, estados: ['Por ver'], esFavorito: true },
      })
      return { mensaje: 'Añadido a favoritos', esFavorito: true }
    }
    if (!entrada.esFavorito) {
      const favsCount = await prisma.listaUsuario.count({ where: { usuarioId, esFavorito: true } })
      if (favsCount >= 10)
        throw new DomainError('Límite de 10 favoritos alcanzado. Elimina uno primero.', 400)
    }
    const nuevoEstado = !entrada.esFavorito
    await prisma.listaUsuario.update({
      where: { id: entrada.id },
      data: { esFavorito: nuevoEstado },
    })
    return {
      mensaje: nuevoEstado ? 'Añadido a favoritos' : 'Eliminado de favoritos',
      esFavorito: nuevoEstado,
    }
  }
}
