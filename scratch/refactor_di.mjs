import { Project, SyntaxKind } from 'ts-morph'
import fs from 'fs'
import path from 'path'

const project = new Project({ tsConfigFilePath: 'api/tsconfig.json' })
const containerFile = project.getSourceFileOrThrow('api/src/infrastructure/container.ts')

// Creating container directory
const containerDir = path.join(process.cwd(), 'api/src/infrastructure/container')
if (!fs.existsSync(containerDir)) fs.mkdirSync(containerDir)

console.log("For now, this is a bit too complex to do safely via AST. I will just split container.ts manually but keeping the same exports.")
