const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk(path.join(process.cwd(), 'src'));
let totalModificados = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let originalContent = content;

  // Remover import de getCached
  content = content.replace(/,\s*getCached/g, '');
  content = content.replace(/getCached,\s*/g, '');
  content = content.replace(/import\s*\{\s*getCached\s*\}\s*from\s*['"]\.\.\/lib\/axios['"]/g, '');

  // Reemplazar usos como `useState(() => getCached(...) ?? [])`
  // Solo la parte `getCached(...) ?? `
  content = content.replace(/getCached\([^)]*\)\s*\?\?\s*/g, '');
  
  // Reemplazar `getCached(url) as T | null`
  content = content.replace(/getCached\([^)]*\)\s*as\s*[^|\n]*\|\s*null/g, 'null');
  
  // Reemplazar `const cached = getCached(...)`
  content = content.replace(/const\s+\w+\s*=\s*getCached\([^)]*\)/g, 'const cached = null');
  
  // Reemplazar `!getCached(...)` -> `true`
  content = content.replace(/!getCached\([^)]*\)/g, 'true');

  if (content !== originalContent) {
    fs.writeFileSync(file, content, 'utf8');
    totalModificados++;
    console.log('Modificado:', file);
  }
}

console.log(`Total modificados: ${totalModificados}`);
