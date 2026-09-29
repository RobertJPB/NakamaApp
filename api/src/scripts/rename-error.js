const fs = require('fs')
const path = require('path')

function walkDir(dir) {
  const files = fs.readdirSync(dir)
  for (const file of files) {
    const filePath = path.join(dir, file)
    const stat = fs.statSync(filePath)
    if (stat.isDirectory() && !filePath.includes('node_modules')) {
      walkDir(filePath)
    } else if (filePath.endsWith('.ts') || filePath.endsWith('.tsx')) {
      let content = fs.readFileSync(filePath, 'utf8')
      if (content.includes('AppError')) {
        content = content.replace(/AppError/g, 'DomainError')
        content = content.replace(/domain\/errors\/AppError/g, 'domain/errors/DomainError')
        fs.writeFileSync(filePath, content, 'utf8')
        console.log(`Updated ${filePath}`)
      }
    }
  }
}

walkDir(path.join(__dirname, '../../'))
