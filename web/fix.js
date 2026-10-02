const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

let files = [];
try {
  const output = execSync('git ls-files "src/**/*.tsx"').toString();
  files = output.split('\n').map(f => f.trim()).filter(f => f);
} catch (e) {
  // fallback
}

let changedCount = 0;

for (const file of files) {
  if(!fs.existsSync(file)) continue;
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if ((lines[i].includes('role="button"') || lines[i].includes("role='button'")) && lines[i].includes('tabIndex={0}')) {
      if (lines[i].includes('onClick={') && !lines[i].includes('onKeyDown=')) {
        lines[i] = lines[i].replace('onClick={', 'onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick={');
      } else if (lines[i].includes('onClick=') && !lines[i].includes('onKeyDown=')) {
        // Just in case it's onClick={fn}
        lines[i] = lines[i].replace('onClick=', 'onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }} onClick=');
      }
    }
  }
  content = lines.join('\n');

  if (content !== original) {
    fs.writeFileSync(file, content);
    changedCount++;
  }
}

console.log('Fixed accessibility in ' + changedCount + ' files.');
