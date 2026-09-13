const fs = require('fs');
const path = require('path');

const files = [
  'web/src/components/shared/Sidebar.module.css',
  'web/src/components/shared/Header.module.css',
  'web/src/components/shared/BottomNav.module.css',
  'web/src/components/shared/Layout.module.css'
];

files.forEach(f => {
  const p = path.join('C:/Users/Administrador/Desktop/nakama-v6-win/nakama-project', f);
  if (!fs.existsSync(p)) return;
  let content = fs.readFileSync(p, 'utf8');

  // Backgrounds
  content = content.replace(/background(-color)?:\s*(#0a0a0a|#0d0d0d|#0b0d12|#000000|#000);/gi, 'background$1: var(--color-bg);');
  content = content.replace(/background(-color)?:\s*(#121212|#1f2124|#0d0c15);/gi, 'background$1: var(--color-surface);');
  content = content.replace(/background(-color)?:\s*rgba\(13,\s*13,\s*13,\s*0\.95\);/gi, 'background$1: var(--color-bg);');
  
  // Text
  content = content.replace(/color:\s*(#ffffff|#fff);/gi, 'color: var(--color-texto);');
  content = content.replace(/color:\s*(#a4b0be|#747d8c|#9ab);/gi, 'color: var(--color-texto-suave);');
  
  // Borders
  content = content.replace(/rgba\(255,\s*255,\s*255,\s*0\.0[3456]\)/g, 'var(--color-borde-suave)');
  content = content.replace(/rgba\(255,\s*255,\s*255,\s*0\.1[05]?\)/g, 'var(--color-borde)');
  
  // Surfaces
  content = content.replace(/rgba\(255,\s*255,\s*255,\s*0\.02\)/g, 'var(--color-surface-2)');
  content = content.replace(/rgba\(255,\s*255,\s*255,\s*0\.08\)/g, 'var(--color-surface-3)');
  
  fs.writeFileSync(p, content);
  console.log('Updated ' + f);
});
