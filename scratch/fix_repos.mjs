import fs from 'fs'
import path from 'path'

const reposDir = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/repositories'

const files = fs.readdirSync(reposDir).filter(f => f.endsWith('.ts'))

for (const file of files) {
  const filePath = path.join(reposDir, file)
  let content = fs.readFileSync(filePath, 'utf-8')
  
  if (file === 'PrismaNoticiaRepository.ts') {
    content = content.replace(/import \{ INoticiaRepository \} from '\.\.\/\.\.\/domain\/repositories\/INoticiaRepository'/g, "import { INoticiaRepository } from '../../domain/repositories/INoticiaRepository'\nimport { Noticia } from '@prisma/client'")
    content = content.replace(/Promise<any\[\]>/g, 'Promise<Noticia[]>')
  }
  
  if (file === 'PrismaNotificacionRepository.ts') {
    content = content.replace(/import \{ INotificacionRepository \} from '\.\.\/\.\.\/domain\/repositories\/INotificacionRepository'/g, "import { INotificacionRepository } from '../../domain/repositories/INotificacionRepository'\nimport { Notificacion, Prisma } from '@prisma/client'")
    content = content.replace(/Promise<any\[\]>/g, 'Promise<Notificacion[]>')
    content = content.replace(/create\(data: any\): Promise<any>/g, 'create(data: Prisma.NotificacionUncheckedCreateInput): Promise<Notificacion>')
  }
  
  if (file === 'PrismaPlantillaRepository.ts') {
    content = content.replace(/import \{ IPlantillaRepository \} from '\.\.\/\.\.\/domain\/repositories\/IPlantillaRepository'/g, "import { IPlantillaRepository } from '../../domain/repositories/IPlantillaRepository'\nimport { PlantillaPerfil, Prisma } from '@prisma/client'")
    content = content.replace(/Promise<any\[\]>/g, 'Promise<PlantillaPerfil[]>')
    content = content.replace(/Promise<any>/g, 'Promise<PlantillaPerfil>')
    content = content.replace(/datos: dto.datos as any,/g, 'datos: dto.datos as Prisma.InputJsonValue,')
  }
  
  if (file === 'ReporteRepository.ts') {
    content = content.replace(/const where: any = \{\}/g, 'const where: import("@prisma/client").Prisma.ReporteWhereInput = {}')
  }

  if (file === 'PrismaLogroRepository.ts') {
    content = content.replace(/import \{ ILogroRepository \} from '\.\.\/\.\.\/domain\/repositories\/ILogroRepository'/g, "import { ILogroRepository } from '../../domain/repositories/ILogroRepository'\nimport { Logro } from '@prisma/client'")
    content = content.replace(/Promise<any\[\]>/g, 'Promise<Logro[]>')
    content = content.replace(/Promise<any \| null>/g, 'Promise<Logro | null>')
  }

  fs.writeFileSync(filePath, content)
}

console.log('Repositories patched')
