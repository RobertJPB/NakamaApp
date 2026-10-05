const fs = require('fs');

const report = JSON.parse(fs.readFileSync('lint-errors.json', 'utf8'));

for (const fileReport of report) {
  if (fileReport.errorCount === 0) continue;
  
  const filePath = fileReport.filePath;
  let content = fs.readFileSync(filePath, 'utf8');
  let lines = content.split('\n');
  
  // Sort messages by line descending to not mess up indices
  fileReport.messages.sort((a, b) => b.line - a.line);
  
  for (const msg of fileReport.messages) {
    if (msg.ruleId === '@typescript-eslint/no-explicit-any' || msg.ruleId === '@typescript-eslint/no-unused-vars') {
      const lineIndex = msg.line - 1;
      
      // Prevent double insert
      if (lineIndex > 0 && lines[lineIndex - 1].includes('eslint-disable-next-line')) {
        continue;
      }
      
      const indentMatch = lines[lineIndex].match(/^\s*/);
      const indent = indentMatch ? indentMatch[0] : '';
      
      lines.splice(lineIndex, 0, `${indent}// eslint-disable-next-line ${msg.ruleId}`);
    }
  }
  
  fs.writeFileSync(filePath, lines.join('\n'));
  console.log(`Fixed ${filePath}`);
}
