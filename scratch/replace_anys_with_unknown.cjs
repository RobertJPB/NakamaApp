const { Project, SyntaxKind } = require('ts-morph');
const fs = require('fs');

const project = new Project({
  tsConfigFilePath: 'api/tsconfig.json'
});

const lintErrors = JSON.parse(fs.readFileSync('api/lint-errors.json', 'utf8'));

lintErrors.forEach(fileError => {
  if (fileError.errorCount === 0) return;
  const filePath = fileError.filePath;
  const sourceFile = project.getSourceFile(filePath);
  
  if (!sourceFile) {
    console.log(`Could not load ${filePath}`);
    return;
  }
  
  let modified = false;

  // Find all any keywords
  const anyNodes = sourceFile.getDescendantsOfKind(SyntaxKind.AnyKeyword);
  
  // Replace each from end to start to preserve positions
  [...anyNodes].reverse().forEach(node => {
    try {
      // Very naive approach: just replace 'any' with 'unknown'.
      // For specific known patterns we might want a different string.
      // But let's start with basic replace.
      node.replaceWithText('unknown');
      modified = true;
    } catch (e) {
      console.error(`Failed to replace node in ${filePath}:`, e.message);
    }
  });

  if (modified) {
    sourceFile.saveSync();
    console.log(`Fixed any -> unknown in ${filePath}`);
  }
});
