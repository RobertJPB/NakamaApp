const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

const apiPath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api'
const filesToProcess = []

function scanDir(dir) {
  const files = fs.readdirSync(dir)
  for (const f of files) {
    const fullPath = path.join(dir, f)
    if (fs.statSync(fullPath).isDirectory()) {
      if (!f.includes('node_modules') && !f.includes('dist')) {
        scanDir(fullPath)
      }
    } else if (f.endsWith('.ts') || f.endsWith('.tsx')) {
      filesToProcess.push(fullPath)
    }
  }
}
scanDir(path.join(apiPath, 'src'))

console.log('Found', filesToProcess.length, 'files.')

for (const file of filesToProcess) {
  let content = fs.readFileSync(file, 'utf8')
  if (!content.includes('any')) continue

  let originalContent = content
  let modified = false

  const tokens = content.split(/(\bany\b)/)
  
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === 'any') {
      const backup = tokens[i]
      tokens[i] = 'unknown'
      const testContent = tokens.join('')
      fs.writeFileSync(file, testContent)
      
      try {
        execSync('npm run typecheck -w @nakama/api', { stdio: 'ignore' })
        modified = true
      } catch (e) {
        // Failed, revert
        tokens[i] = backup
        fs.writeFileSync(file, tokens.join(''))
      }
    }
  }
  
  if (modified) {
    console.log('Fixed some anys in', file)
  }
}

console.log('Done')
