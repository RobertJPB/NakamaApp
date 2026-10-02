const fs = require('fs');
const glob = require('glob');
const path = require('path');
const { execSync } = require('child_process');

// Find all tsx files
let files = [];
try {
  const output = execSync('npx glob "src/**/*.tsx"').toString();
  files = output.split('\\n').map(f => f.trim()).filter(f => f);
} catch (e) {
  // fallback for basic find if glob fails
  files = execSync('git ls-files src/*.tsx').toString().split('\\n').map(f => f.trim()).filter(f => f);
}

let changedCount = 0;

for (const file of files) {
  if(!fs.existsSync(file)) continue;
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Split by <div to avoid breaking other elements
  const parts = content.split('<div');
  for (let i = 1; i < parts.length; i++) {
    const endIdx = parts[i].indexOf('>');
    if (endIdx === -1) continue;
    const attrs = parts[i].substring(0, endIdx);
    
    if (attrs.includes('role="button"') && attrs.includes('tabIndex={0}') && attrs.includes('onClick=') && !attrs.includes('onKeyDown=')) {
      parts[i] = attrs + ' onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }}' + parts[i].substring(endIdx);
    } else if (attrs.includes("role='button'") && attrs.includes("tabIndex={0}") && attrs.includes("onClick=") && !attrs.includes("onKeyDown=")) {
      parts[i] = attrs + ' onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }}' + parts[i].substring(endIdx);
    }
  }
  content = parts.join('<div');

  if (content !== original) {
    fs.writeFileSync(file, content);
    changedCount++;
  }
}

console.log('Fixed accessibility in ' + changedCount + ' files.');
