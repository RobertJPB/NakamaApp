export interface PlantillaTierListEntity {
  id: string
  nombre: string
  datos: unknown
  usuarioId: string
  creadoEn: Date
}

export interface IPlantillaRepository {
  listar(): Promise<PlantillaTierListEntity[]>
  crear(dto: {
    nombre: string
    datos: unknown
    usuarioId: string
  }): Promise<PlantillaTierListEntity>
  eliminar(id: string, usuarioId: string): Promise<void>
}
