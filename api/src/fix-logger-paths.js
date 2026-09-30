const fs = require('fs'), path = require('path')
const walk = d => fs.readdirSync(d, { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])
for (const f of walk('.').filter(f => f.endsWith('.ts') && !f.includes('scripts'))) {
  const s = fs.readFileSync(f, 'utf8')
  const r = s.replace(/from '(?:\.\.\/)+utils\/logger'/, () => {
    let rel = path.relative(path.dirname(f), 'utils/logger')
    if (!rel.startsWith('.')) rel = './' + rel
    return `from '${rel.replace(/\\/g, '/')}'`
  })
  if (r !== s) fs.writeFileSync(f, r)
}
