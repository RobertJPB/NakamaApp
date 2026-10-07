const fs=require('fs');
let content=fs.readFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/presentation/controllers/__tests__/ResenaController.test.ts', 'utf8');
content = content.replace("let mockResenaRepo: import('../../../domain/repositories/IResenaRepository').IResenaRepository", "let mockResenaRepo: import('vitest').Mocked<import('../../../domain/repositories/IResenaRepository').IResenaRepository>");
content = content.replace("      findByUsuarioPublicas: vi.fn(),\n    }", "      findByUsuarioPublicas: vi.fn(),\n    } as unknown as import('vitest').Mocked<import('../../../domain/repositories/IResenaRepository').IResenaRepository>");
fs.writeFileSync('c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/src/presentation/controllers/__tests__/ResenaController.test.ts', content);
