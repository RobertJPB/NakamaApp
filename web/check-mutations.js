const fs = require('fs');
const files = require('child_process').execSync('git ls-files "src/**/*.tsx"').toString().split('\n').map(f => f.trim()).filter(Boolean);
let directCalls = [];
for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (line.match(/api\.(post|put|delete|patch)/)) {
      let found = false;
      for (let j = Math.max(0, i - 15); j <= i; j++) {
        if (lines[j].includes('mutationFn')) found = true;
      }
      if (!found) {
        directCalls.push(f + ':' + (i+1) + ' -> ' + line.trim());
      }
    }
  });
}
console.log(directCalls.join('\n'));
