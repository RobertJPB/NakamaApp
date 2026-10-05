import { PlantillaTierList } from '@prisma/client'

export interface IPlantillaRepository {
  listar(): Promise<PlantillaTierList[]>
  crear(dto: { nombre: string; datos: unknown; usuarioId: string }): Promise<PlantillaTierList>
  eliminar(id: string, usuarioId: string): Promise<void>
}
