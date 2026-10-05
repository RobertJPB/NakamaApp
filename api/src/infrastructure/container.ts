// This file is kept for backward compatibility.
// The container has been split into:
//   container/repositories.ts — all Prisma repository singletons
//   container/services.ts     — all service & cache singletons
//   container/index.ts        — DI composition root (use-case wiring)
export { container } from './container/index'
