import { Prisma } from '@prisma/client'
import { prisma } from '../database/prisma/client'
import {
  IBibliotecaRepository,
  BibliotecaListaItemDTO,
  ColumnaDTO,
  ListaComunidadDTO,
  ListaPublicaDetalleDTO,
} from '../../domain/repositories/IBibliotecaRepository'
import { DomainError } from '../../domain/errors/DomainError'
import { env } from '../../config/env'

// Listas que se crean solas para cada usuario: no se muestran como listas de la comunidad
const LISTAS_POR_DEFECTO = ['Me gusta', 'Por ver', 'Viendo', 'Terminado']

interface FilaListaComunidad {
  id: string
  nombre: string
  descripcion: string | null
  imagen_url: string | null
  usuario_id: string
  username: string
  nombre_display: string
  avatar_url: string | null
  total_animes: number
  total_guardados: number
  portadas: string[] | null
  guardada_por_mi: boolean
}

export class PrismaBibliotecaRepository implements IBibliotecaRepository {
  async obtenerLista(
    targetUserId: string
  ): Promise<{ usuarioId: string; lista: BibliotecaListaItemDTO[] }> {
    // Las tres consultas base no dependen entre sí: van en paralelo
    const [listaPropia, colaboraciones, guardadas] = await Promise.all([
      prisma.listaUsuario.findMany({
        where: { usuarioId: targetUserId },
        include: { anime: true },
      }),
      prisma.colaboradorLista.findMany({
        where: { usuarioId: targetUserId },
        include: { columna: true },
      }),
      prisma.listaGuardada.findMany({
        where: { usuarioId: targetUserId },
        include: { columna: true },
      }),
    ])

    // Animes de las listas colaborativas y de las listas públicas guardadas (una consulta por grupo, en paralelo)
    const [listasAjenas, listasGuardadas]: BibliotecaListaItemDTO[][] = await Promise.all([
      colaboraciones.length > 0
        ? prisma.listaUsuario.findMany({
            where: {
              OR: colaboraciones.map((c) => ({
                usuarioId: c.columna.usuarioId,
                estados: { has: c.columna.nombre },
              })),
            },
            include: { anime: true },
          })
        : Promise.resolve([]),
      guardadas.length > 0
        ? prisma.listaUsuario.findMany({
            where: {
              esPrivada: false,
              OR: guardadas.map((g) => ({
                usuarioId: g.columna.usuarioId,
                estados: { has: g.columna.nombre },
              })),
            },
            include: { anime: true },
          })
        : Promise.resolve([]),
    ])
    return {
      usuarioId: targetUserId,
      lista: [...listaPropia, ...listasAjenas, ...listasGuardadas],
    }
  }

  async obtenerColumnas(
    targetUserId: string
  ): Promise<{ usuarioId: string; columnas: ColumnaDTO[] }> {
    const propietario = { select: { id: true, username: true, nombreDisplay: true, avatarUrl: true } }
    const [columnasIniciales, colaboraciones, guardadas] = await Promise.all([
      prisma.columnaKanban.findMany({
        where: { usuarioId: targetUserId },
        orderBy: { orden: 'asc' },
      }),
      prisma.colaboradorLista.findMany({
        where: { usuarioId: targetUserId },
        include: { columna: { include: { usuario: propietario } } },
      }),
      prisma.listaGuardada.findMany({
        where: { usuarioId: targetUserId },
        include: { columna: { include: { usuario: propietario } } },
      }),
    ])
    let columnas = columnasIniciales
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
    const columnasColaboradas = colaboraciones.map((c) => ({
      ...c.columna,
      esColaborativa: true,
      propietario: c.columna.usuario,
    }))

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

  async listarListasComunidad(
    viewerId: string | undefined,
    limite: number
  ): Promise<ListaComunidadDTO[]> {
    const filas = await prisma.$queryRaw<FilaListaComunidad[]>`
      SELECT * FROM (
        SELECT
          c.id, c.nombre, c.descripcion, c.imagen_url, c.usuario_id, c.creado_en,
          u.username, u.nombre_display, u.avatar_url,
          (SELECT COUNT(*) FROM social.listas_guardadas g WHERE g.columna_id = c.id)::int AS total_guardados,
          (SELECT COUNT(*) FROM social.lista_usuario l
            WHERE l.usuario_id = c.usuario_id AND c.nombre = ANY(l.estados) AND l.es_privada = false)::int AS total_animes,
          ARRAY(
            SELECT a.imagen_url FROM social.lista_usuario l
            JOIN catalogo.animes a ON a.id = l.anime_id
            WHERE l.usuario_id = c.usuario_id AND c.nombre = ANY(l.estados)
              AND l.es_privada = false AND a.imagen_url IS NOT NULL
            ORDER BY l.actualizado_en DESC LIMIT 4
          ) AS portadas,
          EXISTS(
            SELECT 1 FROM social.listas_guardadas g
            WHERE g.columna_id = c.id AND g.usuario_id = ${viewerId ?? null}
          ) AS guardada_por_mi
        FROM social.columnas_kanban c
        JOIN social.usuarios u ON u.id = c.usuario_id
        WHERE c.es_privada = false AND c.nombre NOT IN (${Prisma.join(LISTAS_POR_DEFECTO)})
      ) listas
      WHERE total_animes > 0
      ORDER BY total_guardados DESC, creado_en DESC
      LIMIT ${limite}
    `
    return filas.map((f) => ({
      id: f.id,
      nombre: f.nombre,
      descripcion: f.descripcion,
      imagenUrl: f.imagen_url,
      propietario: {
        id: f.usuario_id,
        username: f.username,
        nombreDisplay: f.nombre_display,
        avatarUrl: f.avatar_url,
      },
      totalAnimes: f.total_animes,
      totalGuardados: f.total_guardados,
      portadas: f.portadas ?? [],
      guardadaPorMi: f.guardada_por_mi,
    }))
  }

  async obtenerListaPublica(
    columnaId: string,
    viewerId: string | undefined
  ): Promise<ListaPublicaDetalleDTO> {
    const columna = await prisma.columnaKanban.findUnique({
      where: { id: columnaId },
      include: {
        usuario: { select: { id: true, username: true, nombreDisplay: true, avatarUrl: true } },
      },
    })
    if (!columna) throw new DomainError('Lista no encontrada', 404)

    const esDueno = viewerId === columna.usuarioId
    if (columna.esPrivada && !esDueno) {
      const esColaborador = viewerId
        ? await prisma.colaboradorLista.findUnique({
            where: { columnaId_usuarioId: { columnaId, usuarioId: viewerId } },
          })
        : null
      if (!esColaborador) throw new DomainError('Lista no encontrada', 404)
    }

    const [entradas, totalGuardados, guardada] = await Promise.all([
      prisma.listaUsuario.findMany({
        where: {
          usuarioId: columna.usuarioId,
          estados: { has: columna.nombre },
          ...(esDueno ? {} : { esPrivada: false }),
        },
        include: { anime: true },
        orderBy: { actualizadoEn: 'desc' },
      }),
      prisma.listaGuardada.count({ where: { columnaId } }),
      viewerId
        ? prisma.listaGuardada.findUnique({
            where: { usuarioId_columnaId: { usuarioId: viewerId, columnaId } },
          })
        : null,
    ])

    return {
      id: columna.id,
      nombre: columna.nombre,
      descripcion: columna.descripcion,
      imagenUrl: columna.imagenUrl,
      propietario: {
        id: columna.usuario.id,
        username: columna.usuario.username,
        nombreDisplay: columna.usuario.nombreDisplay,
        avatarUrl: columna.usuario.avatarUrl,
      },
      totalAnimes: entradas.length,
      totalGuardados,
      guardadaPorMi: !!guardada,
      animes: entradas.map((e) => ({
        externalId: e.anime.externalId,
        titulo: e.anime.titulo,
        imagenUrl: e.anime.imagenUrl,
        calificacionPromedio: Number(e.anime.calificacionPromedio) || null,
        anio: e.anime.anio,
      })),
    }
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
    dto: { nombre: string; descripcion?: string; imagenUrl?: string; esPrivada?: boolean }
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
        esPrivada: dto.esPrivada ?? false,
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
