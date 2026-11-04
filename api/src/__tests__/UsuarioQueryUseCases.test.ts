import { describe, it, expect, vi } from 'vitest'
import {
  ObtenerUsuarioActual,
  ObtenerAvatarUsuario,
  ObtenerPerfilUsuario,
  ListarSeguidores,
  ListarSiguiendo,
  BuscarUsuarios,
  ObtenerUsuariosSugeridos,
  ObtenerActividadUsuario,
  RegistrarDispositivoUsuario,
} from '../application/usecases/usuario/UsuarioQueryUseCases'
import { DomainError } from '../domain/errors/DomainError'

// Los casos de uso solo usan unos pocos métodos de cada repositorio: se mockean esos
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const repo = (metodos: Record<string, unknown>) => metodos as any

const actor = {
  id: 'u1',
  username: 'robert',
  nombreDisplay: 'Robert',
  avatarUrl: 'a.png',
  marcoUrl: null,
}
const anime = { titulo: 'Dragon Ball Z', externalId: '813', imagenUrl: 'dbz.jpg' }

describe('ObtenerUsuarioActual', () => {
  it('devuelve el usuario si existe', async () => {
    const uc = new ObtenerUsuarioActual(repo({ findByIdRaw: vi.fn().mockResolvedValue(actor) }))
    await expect(uc.execute('u1')).resolves.toEqual(actor)
  })

  it('lanza 404 si no existe', async () => {
    const uc = new ObtenerUsuarioActual(repo({ findByIdRaw: vi.fn().mockResolvedValue(null) }))
    await expect(uc.execute('x')).rejects.toBeInstanceOf(DomainError)
  })
})

describe('ObtenerAvatarUsuario', () => {
  it('devuelve el avatar del usuario', async () => {
    const uc = new ObtenerAvatarUsuario(
      repo({ findByUsername: vi.fn().mockResolvedValue({ avatarUrl: 'data:image/png;base64,AA' }) })
    )
    await expect(uc.execute('robert')).resolves.toBe('data:image/png;base64,AA')
  })

  it('devuelve null si el usuario no existe o no tiene avatar', async () => {
    const sinUsuario = new ObtenerAvatarUsuario(repo({ findByUsername: vi.fn().mockResolvedValue(null) }))
    const sinAvatar = new ObtenerAvatarUsuario(repo({ findByUsername: vi.fn().mockResolvedValue({}) }))
    await expect(sinUsuario.execute('x')).resolves.toBeNull()
    await expect(sinAvatar.execute('robert')).resolves.toBeNull()
  })
})

describe('ObtenerPerfilUsuario', () => {
  it('devuelve el perfil y el estado de seguimiento', async () => {
    const r = repo({
      findPerfilPorUsername: vi.fn().mockResolvedValue(actor),
      obtenerEstadoSeguimiento: vi.fn().mockResolvedValue({ sigue: true }),
    })
    const uc = new ObtenerPerfilUsuario(r)
    await expect(uc.execute('robert')).resolves.toEqual(actor)
    await expect(uc.obtenerEstadoSeguimiento('u2', 'u1')).resolves.toEqual({ sigue: true })
    expect(r.obtenerEstadoSeguimiento).toHaveBeenCalledWith('u2', 'u1')
  })

  it('lanza 404 si el perfil no existe', async () => {
    const uc = new ObtenerPerfilUsuario(repo({ findPerfilPorUsername: vi.fn().mockResolvedValue(null) }))
    await expect(uc.execute('x')).rejects.toBeInstanceOf(DomainError)
  })
})

describe('ListarSeguidores / ListarSiguiendo', () => {
  it('extrae los usuarios de la relación', async () => {
    const r = repo({
      findSeguidores: vi.fn().mockResolvedValue([{ seguidor: { id: 'a' } }]),
      findSiguiendo: vi.fn().mockResolvedValue([{ seguido: { id: 'b' } }]),
    })
    await expect(new ListarSeguidores(r).execute('u1')).resolves.toEqual({
      usuarioId: 'u1',
      usuarios: [{ id: 'a' }],
    })
    await expect(new ListarSiguiendo(r).execute('u1')).resolves.toEqual({
      usuarioId: 'u1',
      usuarios: [{ id: 'b' }],
    })
  })
})

describe('BuscarUsuarios', () => {
  it('ignora búsquedas de menos de 2 caracteres', async () => {
    const r = repo({ buscarUsuarios: vi.fn() })
    await expect(new BuscarUsuarios(r).execute(' a ')).resolves.toEqual([])
    expect(r.buscarUsuarios).not.toHaveBeenCalled()
  })

  it('busca con el texto recortado', async () => {
    const r = repo({ buscarUsuarios: vi.fn().mockResolvedValue([actor]) })
    await expect(new BuscarUsuarios(r).execute('  rob ')).resolves.toEqual([actor])
    expect(r.buscarUsuarios).toHaveBeenCalledWith('rob')
  })
})

describe('ObtenerUsuariosSugeridos', () => {
  it('sin sesión pide 4 sugeridos sin exclusiones', async () => {
    const r = repo({ findSugeridos: vi.fn().mockResolvedValue([actor]) })
    await expect(new ObtenerUsuariosSugeridos(r).execute()).resolves.toEqual([actor])
    expect(r.findSugeridos).toHaveBeenCalledWith([], 4)
  })

  it('con sesión excluye al usuario y a quienes sigue; all devuelve 50 envueltos', async () => {
    const r = repo({
      findSeguidoIds: vi.fn().mockResolvedValue(['u3']),
      findSugeridos: vi.fn().mockResolvedValue([actor]),
    })
    await expect(new ObtenerUsuariosSugeridos(r).execute('u2', true)).resolves.toEqual({
      usuarios: [actor],
    })
    expect(r.findSugeridos).toHaveBeenCalledWith(['u2', 'u3'], 50)
  })
})

describe('ObtenerActividadUsuario', () => {
  it('lanza 404 si el usuario no existe', async () => {
    const uc = new ObtenerActividadUsuario(repo({ findByUsername: vi.fn().mockResolvedValue(null) }))
    await expect(uc.execute('x')).rejects.toBeInstanceOf(DomainError)
  })

  it('mezcla reseñas y publicaciones ordenadas por fecha y respeta el límite', async () => {
    const resenas = [
      {
        id: 'r1',
        usuarioId: 'u1',
        usuario: actor,
        anime,
        calificacion: 9,
        contenido: 'wao',
        etiquetas: ['goku'],
        fechaVisto: new Date('2026-01-01T00:00:00Z'),
        creadoEn: new Date('2026-03-01T00:00:00Z'),
        totalLikes: 2,
        totalComentarios: 0,
        reacciones: [{ id: 'x' }],
        comentarios: [],
      },
      {
        id: 'r2',
        usuarioId: 'u9',
        usuario: actor,
        anime,
        calificacion: 7,
        contenido: null,
        etiquetas: [],
        fechaVisto: '2026-01-02T00:00:00.000Z',
        creadoEn: '2026-01-15T00:00:00.000Z',
        totalLikes: 0,
        totalComentarios: 0,
        comentarios: [],
      },
    ]
    const publicaciones = [
      {
        id: 'p1',
        tipo: 'encuesta',
        usuarioId: 'u1',
        usuario: actor,
        comunidadId: 'c1',
        comunidad: { nombre: 'Shonen', imagenUrl: 'c.png' },
        titulo: '¿Mejor arco?',
        contenido: null,
        imagenUrl: null,
        resena: { id: 'r1', anime, calificacion: 9 },
        resenaPersonaje: {
          id: 'rp1',
          personaje: { nombre: 'Goku', imagenUrl: 'g.png' },
          anime,
          calificacion: 10,
          contenido: 'top',
          contieneSpoiler: false,
        },
        opciones: [
          { id: 'o1', texto: 'Saiyajin', votos: 3, votosUsuarios: [{ usuarioId: 'viewer' }] },
          { id: 'o2', texto: 'Freezer', votos: 1 },
        ],
        creadoEn: new Date('2026-02-01T00:00:00Z'),
        totalLikes: 1,
        totalComentarios: 1,
        reacciones: [],
        comentarios: [],
      },
      {
        id: 'p2',
        tipo: 'texto',
        usuarioId: 'u1',
        usuario: actor,
        comunidadId: null,
        titulo: null,
        contenido: 'hola',
        imagenUrl: null,
        resena: null,
        resenaPersonaje: null,
        creadoEn: '2025-12-01T00:00:00.000Z',
        totalLikes: 0,
        totalComentarios: 0,
        comentarios: [],
      },
    ]
    const r = repo({
      findByUsername: vi.fn().mockResolvedValue({ id: 'u1' }),
      findActividad: vi.fn().mockResolvedValue({ publicaciones, resenas }),
    })

    const actividad = await new ObtenerActividadUsuario(r).execute('robert', 'viewer', undefined, 3)

    expect(r.findActividad).toHaveBeenCalledWith('u1', 'viewer', null, 3)
    expect(actividad.map((a) => a.id)).toEqual(['r1', 'p1', 'r2'])
    expect(actividad[0]).toMatchObject({
      tipo: 'resena',
      animeTitulo: 'Dragon Ball Z',
      fechaVisto: '2026-01-01T00:00:00.000Z',
      hasLiked: true,
      likedByTarget: false,
    })
    expect(actividad[0]).not.toHaveProperty('timestamp')
    expect(actividad[1]).toMatchObject({
      comunidadNombre: 'Shonen',
      resena: { calificacion: 9 },
      resenaPersonaje: { personajeNombre: 'Goku' },
      opciones: [
        { id: 'o1', hasVoted: true },
        { id: 'o2', hasVoted: false },
      ],
      hasLiked: false,
    })
    expect(actividad[2]).toMatchObject({
      fechaVisto: '2026-01-02T00:00:00.000Z',
      creadoEn: '2026-01-15T00:00:00.000Z',
      hasLiked: false,
      likedByTarget: true,
    })
  })

  it('mapea publicaciones sin reseña ni opciones', async () => {
    const r = repo({
      findByUsername: vi.fn().mockResolvedValue({ id: 'u1' }),
      findActividad: vi.fn().mockResolvedValue({
        resenas: [
          {
            id: 'r3',
            usuarioId: 'u1',
            usuario: actor,
            anime,
            calificacion: 5,
            contenido: null,
            etiquetas: [],
            fechaVisto: null,
            creadoEn: '2026-01-01T00:00:00.000Z',
            totalLikes: 0,
            totalComentarios: 0,
            comentarios: [],
          },
        ],
        publicaciones: [
          {
            id: 'p2',
            tipo: 'texto',
            usuarioId: 'u1',
            usuario: actor,
            comunidadId: null,
            titulo: null,
            contenido: 'hola',
            imagenUrl: null,
            resena: null,
            resenaPersonaje: null,
            creadoEn: '2025-12-01T00:00:00.000Z',
            totalLikes: 0,
            totalComentarios: 0,
            comentarios: [],
          },
        ],
      }),
    })

    const [resena, publicacion] = await new ObtenerActividadUsuario(r).execute('robert')

    expect(resena).toMatchObject({ id: 'r3', fechaVisto: null })
    expect(publicacion).toMatchObject({
      id: 'p2',
      resena: null,
      resenaPersonaje: null,
      opciones: [],
      comunidadNombre: undefined,
    })
  })
})

describe('RegistrarDispositivoUsuario', () => {
  it('delega en el repositorio', async () => {
    const r = repo({ upsertDispositivo: vi.fn().mockResolvedValue({ ok: true }) })
    await expect(
      new RegistrarDispositivoUsuario(r).execute('u1', 'tok', 'android', 'Pixel')
    ).resolves.toEqual({ ok: true })
    expect(r.upsertDispositivo).toHaveBeenCalledWith('u1', 'tok', 'android', 'Pixel')
  })
})
