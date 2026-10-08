const fs = require('fs');

['scratch_tests.js', 'scratch_tests.mjs'].forEach(f => {
  try { fs.unlinkSync(f); } catch(e){}
});

function replaceAll(p, fn) {
  if (fs.existsSync(p)) {
    const c = fs.readFileSync(p, 'utf8');
    const n = fn(c);
    if (c !== n) fs.writeFileSync(p, n);
  }
}

// 5. Change catch (e: any) to unknown
replaceAll('src/presentation/middlewares/SupabaseAuthMiddleware.ts', c => c.replace(/catch \((e|err|error): any\)/g, 'catch ($1: unknown)'));
replaceAll('src/infrastructure/repositories/PrismaFeedRepository.ts', c => c.replace(/catch \((e|err|error): any\)/g, 'catch ($1: unknown)'));
replaceAll('src/infrastructure/external/stripe/StripeService.ts', c => c.replace(/catch \((e|err|error): any\)/g, 'catch ($1: unknown)'));

// 1. RecomendacionController: as unknown as
replaceAll('src/presentation/controllers/RecomendacionController.ts', c => c.replace(/as unknown as any/g, 'as any')); // wait, what is it casting to?
// 1. PrismaComunidadRepository: as unknown as
// 1. PrismaNotificacionRepository.create(args as any)

