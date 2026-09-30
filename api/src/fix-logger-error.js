const fs = require('fs')
const path = require('path')

function walk(dir) {
  let results = []
  const list = fs.readdirSync(dir)
  list.forEach(file => {
    file = path.join(dir, file)
    const stat = fs.statSync(file)
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file))
    } else {
      if (file.endsWith('.ts') || file.endsWith('.tsx')) results.push(file)
    }
  })
  return results
}

const files = walk('api/src')
let totalReplaced = 0

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8')
  let modified = false

  // Pattern 1: logger.error('String', error) -> logger.error({ err: error }, 'String')
  const regex3 = /logger\.error\(\s*(['"`][^'"`]+['"`])\s*,\s*([a-zA-Z0-9_]+)\s*\)/g
  if (regex3.test(content)) {
    content = content.replace(regex3, (match, msg, varName) => {
      return varName === 'err' ? `logger.error({ err }, ${msg})` : `logger.error({ err: ${varName} }, ${msg})`
    })
    modified = true
  }

  // Pattern 2: logger.error(error, 'String') -> logger.error({ err: error }, 'String')
  const regex1 = /logger\.error\(\s*([a-zA-Z0-9_]+)\s*,\s*(['"`][^'"`]+['"`])\s*\)/g
  if (regex1.test(content)) {
    content = content.replace(regex1, (match, varName, msg) => {
      return varName === 'err' ? `logger.error({ err }, ${msg})` : `logger.error({ err: ${varName} }, ${msg})`
    })
    modified = true
  }

  // Pattern 3: logger.error(error) -> logger.error({ err: error })
  const regex2 = /logger\.error\(\s*([a-zA-Z0-9_]+)\s*\)/g
  if (regex2.test(content)) {
    content = content.replace(regex2, (match, varName) => {
      return varName === 'err' ? `logger.error({ err })` : `logger.error({ err: ${varName} })`
    })
    modified = true
  }

  if (modified) {
    fs.writeFileSync(file, content, 'utf8')
    totalReplaced++
  }
}

console.log(`Modified logger in ${totalReplaced} files.`)
