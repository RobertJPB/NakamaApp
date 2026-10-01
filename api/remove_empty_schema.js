const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

let files = execSync('powershell -Command "(Get-ChildItem -Path c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/presentation/routes -Filter *.ts).FullName"').toString().split('\r\n').map(f => f.trim()).filter(f => f);

for (const file of files) {
  if (!fs.existsSync(file)) continue;
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Remove validate(emptySchema), 
  content = content.replace(/validate\(emptySchema\),\s*/g, '');
  content = content.replace(/validate\(emptySchema\)/g, '');

  // Remove emptySchema from imports
  content = content.replace(/,\s*emptySchema/g, '');
  content = content.replace(/emptySchema,\s*/g, '');
  content = content.replace(/import\s*\{\s*emptySchema\s*\}\s*from\s*'[^']+'/g, '');
  
  // If the import is now empty like import { validate } from '../middlewares/validate.middleware', but it doesn't use validate anymore, we can leave it.
  
  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log('Cleaned routes in', file);
  }
}

// remove emptySchema from validate.middleware.ts
let midPath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/presentation/middlewares/validate.middleware.ts';
let midContent = fs.readFileSync(midPath, 'utf8');
midContent = midContent.replace(/export const emptySchema = z\.any\(\);/g, '');
midContent = midContent.replace(/import \{ z, ZodSchema \} from 'zod'/g, "import { ZodSchema, z } from 'zod'");
fs.writeFileSync(midPath, midContent);
console.log('Removed emptySchema from middleware');
