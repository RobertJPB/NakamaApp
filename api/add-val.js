const fs = require('fs');
const path = require('path');
const dir = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/presentation/routes';

const valPath = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/presentation/middlewares/validate.middleware.ts';
let valContent = fs.readFileSync(valPath, 'utf8');
if (!valContent.includes('emptySchema')) {
  valContent = valContent.replace("import { ZodSchema } from 'zod'", "import { z, ZodSchema } from 'zod'\n\nexport const emptySchema = z.any();");
  fs.writeFileSync(valPath, valContent);
}

const files = fs.readdirSync(dir).filter(f => f.endsWith('.routes.ts'));

for (const file of files) {
  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  const lines = content.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.match(/router\.(post|put|patch|delete)\(/) && !line.includes('validate') && !line.includes('validador') && !line.includes('uploadMiddleware')) {
      const parts = line.split(',');
      if (parts.length > 1) {
        const lastPart = parts.pop();
        lines[i] = parts.join(',') + ', validate(emptySchema),' + lastPart;
        changed = true;
      }
    }
  }

  if (changed) {
    let newContent = lines.join('\n');
    if (!newContent.includes("import { validate")) {
      newContent = "import { validate, emptySchema } from '../middlewares/validate.middleware'\n" + newContent;
    } else if (newContent.includes("import { validate }")) {
      newContent = newContent.replace("import { validate }", "import { validate, emptySchema }");
    } else if (newContent.includes("import { validate") && !newContent.includes("emptySchema")) {
      newContent = newContent.replace("import { validate", "import { validate, emptySchema");
    }
    fs.writeFileSync(filePath, newContent);
    console.log('Updated ' + file);
  }
}
