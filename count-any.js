const fs = require('fs');
const path = require('path');

const countAny = (dir) => {
  let count = 0;
  let filesWithAny = [];
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    const files = fs.readdirSync(d);
    for (const f of files) {
      const full = path.join(d, f);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        walk(full);
      } else if (f.endsWith('.ts') || f.endsWith('.tsx')) {
        const content = fs.readFileSync(full, 'utf8');
        const matches = content.match(/: any|any\[\]|\<any\>/g);
        if (matches) {
          count += matches.length;
          filesWithAny.push({ file: full, count: matches.length });
        }
      }
    }
  };
  walk(dir);
  return { count, filesWithAny };
};

const api = countAny('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src');
console.log('API any count:', api.count);
api.filesWithAny.sort((a,b) => b.count - a.count).slice(0, 10).forEach(x => console.log('  ', x.file.replace(/\\/g, '/'), x.count));

const web = countAny('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/web/src');
console.log('Web any count:', web.count);
web.filesWithAny.sort((a,b) => b.count - a.count).slice(0, 10).forEach(x => console.log('  ', x.file.replace(/\\/g, '/'), x.count));
