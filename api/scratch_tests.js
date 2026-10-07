const fs = require('fs');
const path = require('path');

function replaceFile(p, replacer) {
  let content = fs.readFileSync(p, 'utf8');
  content = replacer(content);
  fs.writeFileSync(p, content);
}

replaceFile('src/__tests__/infrastructure/repositories/PrismaResenaRepository.test.ts', (c) => c.replace(/vi\.mocked\(prisma\.\.\)/g, 'vi.mocked(prisma.resena.findUnique)'));
replaceFile('src/__tests__/infrastructure/repositories/PrismaUsuarioRepository.test.ts', (c) => c.replace(/vi\.mocked\(prisma\.\.\)/g, 'vi.mocked(prisma.usuario.findUnique)')); // Note: will manually fix transation/seguidor if needed.

// Actually let's just restore them from git and run regex correctly!
