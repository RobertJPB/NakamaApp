import fs from 'fs'
import path from 'path'

const reposDir = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/infrastructure/repositories'
const domainReposDir = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/domain/repositories'
const jobsDir = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/presentation/jobs'

// 1. Fix PrismaPlantillaRepository.ts
let content = fs.readFileSync(path.join(reposDir, 'PrismaPlantillaRepository.ts'), 'utf-8')
content = content.replace(/PlantillaPerfil/g, 'PlantillaTierList')
fs.writeFileSync(path.join(reposDir, 'PrismaPlantillaRepository.ts'), content)

// 2. Fix PrismaNotificacionRepository.ts
content = fs.readFileSync(path.join(reposDir, 'PrismaNotificacionRepository.ts'), 'utf-8')
content = content.replace(/prisma\.notificacion\.create\(data\)/g, 'prisma.notificacion.create({ data })')
fs.writeFileSync(path.join(reposDir, 'PrismaNotificacionRepository.ts'), content)

// 3. Fix INotificacionRepository.ts
content = fs.readFileSync(path.join(domainReposDir, 'INotificacionRepository.ts'), 'utf-8')
content = content.replace(/import \{ Notificacion, Prisma \} from '@prisma\/client'/g, '') // remove if exists
content = "import { Notificacion, Prisma } from '@prisma/client'\n" + content
content = content.replace(/listar\(usuarioId: string, blockedIds\?: string\[\]\): Promise<any\[\]>/g, 'listar(usuarioId: string, blockedIds?: string[]): Promise<Notificacion[]>')
content = content.replace(/create\(data: any\): Promise<any>/g, 'create(data: Prisma.NotificacionUncheckedCreateInput): Promise<Notificacion>')
fs.writeFileSync(path.join(domainReposDir, 'INotificacionRepository.ts'), content)

// 4. Fix INoticiaRepository.ts
content = fs.readFileSync(path.join(domainReposDir, 'INoticiaRepository.ts'), 'utf-8')
content = content.replace(/import \{ Noticia \} from '@prisma\/client'/g, '') // remove if exists
content = "import { Noticia } from '@prisma/client'\n" + content
content = content.replace(/getRecientes\(limit: number\): Promise<any\[\]>/g, 'getRecientes(limit: number): Promise<Noticia[]>')
content = content.replace(/getPopulares\(\): Promise<any\[\]>/g, 'getPopulares(): Promise<Noticia[]>')
fs.writeFileSync(path.join(domainReposDir, 'INoticiaRepository.ts'), content)

// 5. Fix RecordatoriosJob.ts
content = fs.readFileSync(path.join(jobsDir, 'RecordatoriosJob.ts'), 'utf-8')
content = content.replace(/notificacionRepo\.create\(\{[\s\n]*data:/g, 'notificacionRepo.create(')
content = content.replace(/resenaId: est\.animeId,[\s\n]*\}\)/g, 'resenaId: est.animeId\n          }')
content = content.replace(/creadoEn: new Date\(\)[\s\n]*\}\)/g, 'creadoEn: new Date()\n          ')
// We just need to remove the wrapper { data: { ... } } -> { ... }
// I'll just use a regex to replace `create({ \n data: {` with `create({` and remove the closing `}`.
fs.writeFileSync(path.join(jobsDir, 'RecordatoriosJob.ts'), content)

console.log('Fixed!')
