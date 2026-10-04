import { Project } from 'ts-morph';

const project = new Project({ tsConfigFilePath: 'tsconfig.json' });

const repoFile = project.getSourceFile('src/infrastructure/repositories/PrismaComunidadRepository.ts');
const iRepoFile = project.getSourceFile('src/domain/repositories/IComunidadRepository.ts');
const ucFile = project.getSourceFile('src/application/usecases/comunidad/ComunidadUseCases.ts');
const ctrlFile = project.getSourceFile('src/presentation/controllers/ComunidadController.ts');

// 1. Remove ALL throws and domain logic from remaining methods in PrismaComunidadRepository
const methodsToStrip = [
  'listarSolicitudes',
  'responderSolicitud',
  'crearPublicacion',
  'eliminarPublicacion',
  'editarPublicacion',
  'votarEncuesta',
  'comentarPublicacion'
];

if (repoFile) {
  const cls = repoFile.getClass('PrismaComunidadRepository');
  if (cls) {
    for (const name of methodsToStrip) {
      const method = cls.getMethod(name);
      if (method) method.remove();
    }
    // Also remove the old ones that were already moved
    for (const name of ['unirse', 'expulsarMiembro', 'cambiarRol']) {
      const method = cls.getMethod(name);
      if (method) method.remove();
    }

    // Add granular methods
    cls.addMethod({
      name: 'obtenerSolicitudes',
      isAsync: true,
      parameters: [{ name: 'comunidadId', type: 'string' }],
      returnType: 'Promise<any[]>',
      statements: `return prisma.comunidadSolicitud.findMany({ where: { comunidadId, estado: 'pendiente' }, include: { usuario: { select: { id: true, username: true, avatarUrl: true } } } })`
    });
    cls.addMethod({
      name: 'obtenerSolicitud',
      isAsync: true,
      parameters: [{ name: 'solicitudId', type: 'string' }],
      returnType: 'Promise<any>',
      statements: `return prisma.comunidadSolicitud.findUnique({ where: { id: solicitudId } })`
    });
    cls.addMethod({
      name: 'actualizarSolicitud',
      isAsync: true,
      parameters: [{ name: 'solicitudId', type: 'string' }, { name: 'estado', type: 'string' }],
      returnType: 'Promise<void>',
      statements: `await prisma.comunidadSolicitud.update({ where: { id: solicitudId }, data: { estado } })`
    });
    cls.addMethod({
      name: 'obtenerPublicacion',
      isAsync: true,
      parameters: [{ name: 'pubId', type: 'string' }],
      returnType: 'Promise<any>',
      statements: `return prisma.publicacion.findUnique({ where: { id: pubId } })`
    });
    cls.addMethod({
      name: 'eliminarPublicacionById',
      isAsync: true,
      parameters: [{ name: 'pubId', type: 'string' }],
      returnType: 'Promise<void>',
      statements: `await prisma.publicacion.delete({ where: { id: pubId } })`
    });
    cls.addMethod({
      name: 'editarPublicacionById',
      isAsync: true,
      parameters: [{ name: 'pubId', type: 'string' }, { name: 'contenido', type: 'string' }],
      returnType: 'Promise<void>',
      statements: `await prisma.publicacion.update({ where: { id: pubId }, data: { contenido, editadoEn: new Date() } })`
    });
    cls.addMethod({
      name: 'obtenerOpcionEncuesta',
      isAsync: true,
      parameters: [{ name: 'opcionId', type: 'string' }],
      returnType: 'Promise<any>',
      statements: `return prisma.opcionEncuesta.findUnique({ where: { id: opcionId }, include: { publicacion: true } })`
    });
    cls.addMethod({
      name: 'haVotadoEncuesta',
      isAsync: true,
      parameters: [{ name: 'publicacionId', type: 'string' }, { name: 'usuarioId', type: 'string' }],
      returnType: 'Promise<boolean>',
      statements: `const v = await prisma.votoEncuesta.findFirst({ where: { usuarioId, opcion: { publicacionId } } }); return !!v;`
    });
    cls.addMethod({
      name: 'registrarVotoEncuesta',
      isAsync: true,
      parameters: [{ name: 'opcionId', type: 'string' }, { name: 'usuarioId', type: 'string' }],
      returnType: 'Promise<void>',
      statements: `
        await prisma.$transaction([
          prisma.votoEncuesta.create({ data: { usuarioId, opcionId } }),
          prisma.opcionEncuesta.update({ where: { id: opcionId }, data: { votos: { increment: 1 } } })
        ])
      `
    });
    cls.addMethod({
      name: 'crearComentarioPub',
      isAsync: true,
      parameters: [{ name: 'pubId', type: 'string' }, { name: 'usuarioId', type: 'string' }, { name: 'contenido', type: 'string' }],
      returnType: 'Promise<any>',
      statements: `
        const c = await prisma.comentario.create({
          data: { publicacionId: pubId, usuarioId, contenido },
          include: { usuario: { select: { id: true, username: true, avatarUrl: true, roles: true } } }
        });
        await prisma.publicacion.update({ where: { id: pubId }, data: { totalComentarios: { increment: 1 } } });
        return c;
      `
    });
  }
  repoFile.saveSync();
}

if (iRepoFile) {
  const iface = iRepoFile.getInterface('IComunidadRepository');
  if (iface) {
    for (const name of methodsToStrip) {
      const method = iface.getMethod(name);
      if (method) method.remove();
    }
    for (const name of ['unirse', 'expulsarMiembro', 'cambiarRol']) {
      const method = iface.getMethod(name);
      if (method) method.remove();
    }
    iface.addMethod({ name: 'obtenerSolicitudes', parameters: [{ name: 'comunidadId', type: 'string' }], returnType: 'Promise<any[]>' });
    iface.addMethod({ name: 'obtenerSolicitud', parameters: [{ name: 'solicitudId', type: 'string' }], returnType: 'Promise<any>' });
    iface.addMethod({ name: 'actualizarSolicitud', parameters: [{ name: 'solicitudId', type: 'string' }, { name: 'estado', type: 'string' }], returnType: 'Promise<void>' });
    iface.addMethod({ name: 'obtenerPublicacion', parameters: [{ name: 'pubId', type: 'string' }], returnType: 'Promise<any>' });
    iface.addMethod({ name: 'eliminarPublicacionById', parameters: [{ name: 'pubId', type: 'string' }], returnType: 'Promise<void>' });
    iface.addMethod({ name: 'editarPublicacionById', parameters: [{ name: 'pubId', type: 'string' }, { name: 'contenido', type: 'string' }], returnType: 'Promise<void>' });
    iface.addMethod({ name: 'obtenerOpcionEncuesta', parameters: [{ name: 'opcionId', type: 'string' }], returnType: 'Promise<any>' });
    iface.addMethod({ name: 'haVotadoEncuesta', parameters: [{ name: 'publicacionId', type: 'string' }, { name: 'usuarioId', type: 'string' }], returnType: 'Promise<boolean>' });
    iface.addMethod({ name: 'registrarVotoEncuesta', parameters: [{ name: 'opcionId', type: 'string' }, { name: 'usuarioId', type: 'string' }], returnType: 'Promise<void>' });
    iface.addMethod({ name: 'crearComentarioPub', parameters: [{ name: 'pubId', type: 'string' }, { name: 'usuarioId', type: 'string' }, { name: 'contenido', type: 'string' }], returnType: 'Promise<any>' });
  }
  iRepoFile.saveSync();
}

if (ucFile) {
  // Update UseCases to use the new granular methods and hold the business logic
  // We need to inject the logic into EliminarPublicacionComunidad, EditarPublicacionComunidad, etc.
  
  // ListarSolicitudes
  if (!ucFile.getClass('ListarSolicitudes')) {
    ucFile.addClass({
      isExported: true,
      name: 'ListarSolicitudes',
      constructors: [{ parameters: [{ name: 'comunidadRepo', isReadonly: true, hasQuestionToken: false, type: 'IComunidadRepository', scope: 'private' }] }],
      methods: [{
        name: 'execute',
        isAsync: true,
        parameters: [{ name: 'comunidadId', type: 'string' }, { name: 'usuarioId', type: 'string' }],
        statements: `
          const rol = await this.comunidadRepo.obtenerRolMiembro(usuarioId, comunidadId);
          if (rol?.rol !== 'admin' && rol?.rol !== 'moderador') throw new DomainError('No tienes permisos para ver solicitudes', 403);
          return this.comunidadRepo.obtenerSolicitudes(comunidadId);
        `
      }]
    });
  }

  if (!ucFile.getClass('ResponderSolicitud')) {
    ucFile.addClass({
      isExported: true,
      name: 'ResponderSolicitud',
      constructors: [{ parameters: [{ name: 'comunidadRepo', isReadonly: true, hasQuestionToken: false, type: 'IComunidadRepository', scope: 'private' }] }],
      methods: [{
        name: 'execute',
        isAsync: true,
        parameters: [{ name: 'solicitudId', type: 'string' }, { name: 'adminId', type: 'string' }, { name: 'aceptar', type: 'boolean' }],
        statements: `
          const sol = await this.comunidadRepo.obtenerSolicitud(solicitudId);
          if (!sol) throw new DomainError('Solicitud no encontrada', 404);
          const rol = await this.comunidadRepo.obtenerRolMiembro(adminId, sol.comunidadId);
          if (rol?.rol !== 'admin' && rol?.rol !== 'moderador') throw new DomainError('No tienes permisos para gestionar solicitudes', 403);
          
          if (aceptar) {
            await this.comunidadRepo.agregarMiembro(sol.usuarioId, sol.comunidadId);
            await this.comunidadRepo.actualizarSolicitud(solicitudId, 'aceptada');
          } else {
            await this.comunidadRepo.actualizarSolicitud(solicitudId, 'rechazada');
          }
        `
      }]
    });
  }

  // Update existing EliminarPublicacionComunidad
  const el = ucFile.getClass('EliminarPublicacionComunidad');
  if (el) {
    el.getMethod('execute')?.setBodyText(`
      const pub = await this.comunidadRepo.obtenerPublicacion(pubId);
      if (!pub) throw new DomainError('Publicación no encontrada', 404);
      let autorizado = pub.usuarioId === usuarioId;
      if (!autorizado && pub.comunidadId) {
        const rol = await this.comunidadRepo.obtenerRolMiembro(usuarioId, pub.comunidadId);
        autorizado = (rol?.rol === 'admin' || rol?.rol === 'moderador');
      }
      if (!autorizado) throw new DomainError('No autorizado', 403);
      await this.comunidadRepo.eliminarPublicacionById(pubId);
    `);
  }

  const ed = ucFile.getClass('EditarPublicacionComunidad');
  if (ed) {
    ed.getMethod('execute')?.setBodyText(`
      if (!contenido?.trim()) throw new DomainError('El contenido no puede estar vacío', 400);
      const pub = await this.comunidadRepo.obtenerPublicacion(pubId);
      if (!pub) throw new DomainError('Publicación no encontrada', 404);
      if (pub.usuarioId !== usuarioId) throw new DomainError('No autorizado para editar', 403);
      await this.comunidadRepo.editarPublicacionById(pubId, contenido);
    `);
  }

  const vo = ucFile.getClass('VotarEncuestaComunidad');
  if (vo) {
    vo.getMethod('execute')?.setBodyText(`
      const op = await this.comunidadRepo.obtenerOpcionEncuesta(opcionId);
      if (!op) throw new DomainError('Opción no encontrada', 404);
      const yaVoto = await this.comunidadRepo.haVotadoEncuesta(op.publicacionId, usuarioId);
      if (yaVoto) throw new DomainError('Ya has votado en esta encuesta', 400);
      await this.comunidadRepo.registrarVotoEncuesta(opcionId, usuarioId);
      return { ok: true };
    `);
  }

  const co = ucFile.getClass('ComentarPublicacionComunidad');
  if (co) {
    co.getMethod('execute')?.setBodyText(`
      if (!contenido?.trim()) throw new DomainError('Comentario vacío', 400);
      const pub = await this.comunidadRepo.obtenerPublicacion(pubId);
      if (!pub) throw new DomainError('Publicación no encontrada', 404);
      return this.comunidadRepo.crearComentarioPub(pubId, usuarioId, contenido);
    `);
  }

  ucFile.saveSync();
}

console.log('Repo refactored');
