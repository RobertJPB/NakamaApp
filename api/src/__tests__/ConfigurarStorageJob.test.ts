import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ConfigurarStorageJob } from '../infrastructure/jobs/ConfigurarStorageJob'
import { prisma } from '../infrastructure/database/prisma/client'

vi.mock('../infrastructure/database/prisma/client', () => ({
  prisma: {
    $queryRaw: vi.fn(),
    $executeRawUnsafe: vi.fn(),
    usuario: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
    columnaKanban: {
      findMany: vi.fn(),
      update: vi.fn(),
    },
  },
}))

describe('ConfigurarStorageJob', () => {
  const listBuckets = vi.fn()
  const createBucket = vi.fn()
  const updateBucket = vi.fn()
  const upload = vi.fn()
  const getPublicUrl = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(ConfigurarStorageJob, {
      supabaseAdmin: {
        storage: {
          listBuckets,
          createBucket,
          updateBucket,
          from: vi.fn(() => ({ upload, getPublicUrl })),
        },
      },
    })
    createBucket.mockResolvedValue({ error: null })
    updateBucket.mockResolvedValue({ error: null })
    vi.mocked(prisma.columnaKanban.findMany).mockResolvedValue([])
    upload.mockResolvedValue({ error: null })
    getPublicUrl.mockImplementation((ruta: string) => ({
      data: { publicUrl: `https://cdn.test/publicaciones/${ruta}` },
    }))
    vi.mocked(prisma.usuario.findMany).mockResolvedValue([])
  })

  it('crea los buckets y políticas que faltan', async () => {
    listBuckets.mockResolvedValue({ data: [{ id: 'publicaciones' }], error: null })
    vi.mocked(prisma.$queryRaw).mockResolvedValue([{ policyname: 'nakama_subir_en_carpeta_propia' }])

    const r = await ConfigurarStorageJob.execute()

    expect(r.bucketsCreados).toEqual(['plantillas'])
    expect(createBucket).toHaveBeenCalledWith(
      'plantillas',
      expect.objectContaining({ public: true })
    )
    expect(r.politicasCreadas).toEqual([
      'nakama_leer_carpeta_propia',
      'nakama_actualizar_carpeta_propia',
      'nakama_borrar_carpeta_propia',
    ])
    expect(prisma.$executeRawUnsafe).toHaveBeenCalledTimes(3)
  })

  it('no repite nada si ya está configurado', async () => {
    listBuckets.mockResolvedValue({
      data: [{ id: 'publicaciones' }, { id: 'plantillas' }],
      error: null,
    })
    vi.mocked(prisma.$queryRaw).mockResolvedValue([
      { policyname: 'nakama_subir_en_carpeta_propia' },
      { policyname: 'nakama_leer_carpeta_propia' },
      { policyname: 'nakama_actualizar_carpeta_propia' },
      { policyname: 'nakama_borrar_carpeta_propia' },
    ])

    const r = await ConfigurarStorageJob.execute()

    expect(r).toEqual({
      bucketsCreados: [],
      politicasCreadas: [],
      avataresMigrados: 0,
      avataresFallidos: 0,
      imagenesListasMigradas: 0,
      imagenesListasFallidas: 0,
    })
    expect(createBucket).not.toHaveBeenCalled()
    expect(updateBucket).toHaveBeenCalledTimes(2)
    expect(prisma.$executeRawUnsafe).not.toHaveBeenCalled()
  })

  it('sube los avatares base64 a Storage y guarda la URL pública', async () => {
    listBuckets.mockResolvedValue({
      data: [{ id: 'publicaciones' }, { id: 'plantillas' }],
      error: null,
    })
    vi.mocked(prisma.$queryRaw).mockResolvedValue([])
    vi.mocked(prisma.usuario.findMany).mockResolvedValue([
      { id: 'u1', avatarUrl: 'data:image/jpeg;base64,/9j/AA==' },
      { id: 'u2', avatarUrl: 'data:texto-raro' },
      { id: 'u3', avatarUrl: 'data:image/webp;base64,UklGRg==' },
    ] as never)
    upload.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({
      error: { message: 'cuota excedida' },
    })

    const r = await ConfigurarStorageJob.execute()

    expect(r.avataresMigrados).toBe(1)
    expect(r.avataresFallidos).toBe(2)
    const [ruta, buffer, opciones] = upload.mock.calls[0]
    expect(ruta).toMatch(/^u1\/avatar-\d+\.jpg$/)
    expect(Buffer.isBuffer(buffer)).toBe(true)
    expect(opciones).toEqual({ contentType: 'image/jpeg', upsert: true })
    expect(prisma.usuario.update).toHaveBeenCalledTimes(1)
    expect(prisma.usuario.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { avatarUrl: expect.stringMatching(/^https:\/\/cdn\.test\/publicaciones\/u1\//) },
    })
  })

  it('sube las imágenes de listas en base64 a Storage', async () => {
    listBuckets.mockResolvedValue({
      data: [{ id: 'publicaciones' }, { id: 'plantillas' }],
      error: null,
    })
    vi.mocked(prisma.$queryRaw).mockResolvedValue([])
    vi.mocked(prisma.columnaKanban.findMany).mockResolvedValue([
      { id: 'c1', usuarioId: 'u1', imagenUrl: 'data:image/avif;base64,AAAA' },
    ] as never)

    const r = await ConfigurarStorageJob.execute()

    expect(r.imagenesListasMigradas).toBe(1)
    expect(upload.mock.calls[0][0]).toMatch(/^u1\/lista-\d+\.avif$/)
    expect(prisma.columnaKanban.update).toHaveBeenCalledWith({
      where: { id: 'c1' },
      data: { imagenUrl: expect.stringMatching(/^https:\/\/cdn\.test\/publicaciones\/u1\//) },
    })
  })

  it('falla si no se pueden listar los buckets', async () => {
    listBuckets.mockResolvedValue({ data: null, error: { message: 'sin permiso' } })
    await expect(ConfigurarStorageJob.execute()).rejects.toThrow('sin permiso')
  })
})
