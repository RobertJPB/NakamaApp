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

const files = [...walk('api/src'), ...walk('web/src')]
let totalReplaced = 0

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8')
  let modified = false

  // 1. .map((r: any) =>  --->  .map((r) =>
  const mapRegex = /\.map\(\s*\(\s*([a-zA-Z0-9_]+)\s*:\s*any\s*\)\s*=>/g
  if (mapRegex.test(content)) {
    content = content.replace(mapRegex, '.map((tit$1) =>'.replace('tit', ''))
    modified = true
  }
  
  // 1b. .filter((r: any) => ---> .filter((r) =>
  const filterRegex = /\.filter\(\s*\(\s*([a-zA-Z0-9_]+)\s*:\s*any\s*\)\s*=>/g
  if (filterRegex.test(content)) {
    content = content.replace(filterRegex, '.filter((tit$1) =>'.replace('tit', ''))
    modified = true
  }
  
  // 1c. .some((r: any) => ---> .some((r) =>
  const someRegex = /\.some\(\s*\(\s*([a-zA-Z0-9_]+)\s*:\s*any\s*\)\s*=>/g
  if (someRegex.test(content)) {
    content = content.replace(someRegex, '.some((tit$1) =>'.replace('tit', ''))
    modified = true
  }

  // 2. (req as any).userId ---> (req as any).userId  (wait, better to leave this or use AuthRequest)
  // Let's just fix `(req as any).userId` to `(req as AuthRequest).userId`
  if (content.includes('(req as any).userId')) {
    content = content.replace(/\(req as any\)\.userId/g, 'req.userId') // assuming req is already AuthRequest, or we let it fail typecheck and fix it
    modified = true
  }
  
  // 3. catch (err: any) ---> catch (err)
  // Wait, if we change to catch (err) and then err.message is used, TS will complain.
  // Instead: catch (e: any) ---> catch (e: any) is actually better left alone for now unless we cast.

  // 4. const where: any = {} ---> const where: Record<string, unknown> = {} or leave it.
  
  if (modified) {
    fs.writeFileSync(file, content, 'utf8')
    totalReplaced++
  }
}

console.log(`Modified ${totalReplaced} files.`)
