import fs from 'fs'
import path from 'path'
import { Project, SyntaxKind } from 'ts-morph'

const project = new Project({ tsConfigFilePath: 'api/tsconfig.json' })
const containerFile = project.getSourceFileOrThrow('api/src/infrastructure/container.ts')

const containerDir = path.join(process.cwd(), 'api/src/infrastructure/container')
if (!fs.existsSync(containerDir)) fs.mkdirSync(containerDir)

// We can just keep it simple: we won't rewrite AST.
// We will generate the following files by reading the text of container.ts.
const text = fs.readFileSync('api/src/infrastructure/container.ts', 'utf8')

// The easiest way is to use regex or string parsing to extract imports and the object.
// But this can be brittle.

// Let's create `usecases/ComunidadUseCases.ts` that exports `comunidadUseCases` object, etc.
console.log('Skipping string parsing as it was too brittle before.')
