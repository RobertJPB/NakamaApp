const fs = require('fs');
const path = 'src/application/usecases/anime/ObtenerDetalleAnime.ts';
let content = fs.readFileSync(path, 'utf8');

// remove interface AnimeDetalleDTO
content = content.replace(/export interface AnimeDetalleDTO \{[\s\S]*?\}\n/, "");

// add import
content = content.replace(/import \{ IListaRepository \} from '\.\.\/\.\.\/\.\.\/domain\/repositories\/IListaRepository'/, "import { IListaRepository } from '../../../domain/repositories/IListaRepository'\nimport { AnimeDetalleDTO, AnimeDetalleCompletoDTO } from '../../dto/anime/AnimeDetalleDTO'");

// change execute signature
content = content.replace(/async execute\(externalId: string\): Promise<\{ anime: AnimeDetalleDTO; personajes: any\[\] \}> \{/, "async execute(externalId: string): Promise<AnimeDetalleCompletoDTO> {");

// fix object creation
const oldObjectCreation = `    const anime: AnimeDetalleDTO = {
      id: animeModel.id,
      titulo: animeModel.titulo,
      sinopsis: animeModel.sinopsis,
      imagenUrl: animeModel.imagenUrl,
      tipo: animeModel.tipo,
      estado: (animeModel as any).estado || null,
      episodios: animeModel.episodios,
      calificacionPromedio,
      popularidad: (animeModel as any).popularidad || null,
      fechaEstreno: (animeModel as any).fechaEstreno || null,
      externalId: animeModel.externalId,
      generos: generos || [],
      resenas,
      stats: { viendo, porVer, favoritos },
    }`;

const newObjectCreation = `    const anime: AnimeDetalleDTO = {
      id: animeModel.id,
      titulo: animeModel.titulo,
      tituloJapones: animeModel.tituloJapones,
      tituloRomaji: animeModel.tituloRomaji,
      sinopsis: animeModel.sinopsis,
      imagenUrl: animeModel.imagenUrl,
      bannerUrl: animeModel.bannerUrl,
      tipo: animeModel.tipo,
      estadoEmision: animeModel.estadoEmision || null,
      episodios: animeModel.episodios,
      calificacionPromedio,
      fechaEstreno: animeModel.creadoEn || null, // fallback as it's not present natively on Anime
      externalId: animeModel.externalId,
      generos: generos || [],
      resenas,
      stats: { viendo, porVer, favoritos },
    }`;

content = content.replace(oldObjectCreation, newObjectCreation);

// fix "(datos as any)" hacks
content = content.replace(/if \(\(datos as any\)\.traducido === false && localSinopsisValida\) \{/g, "if (datos.sinopsis && !datos.sinopsis.match(/[a-zA-Z]/) && localSinopsisValida) { // fallback heuristic");

content = content.replace(/\} else if \(\(datos as any\)\.calificacionPromedio\) \{/g, "} else if (datos.calificacionPromedio) {");

content = content.replace(/calificacionPromedio = \(datos as any\)\.calificacionPromedio/g, "calificacionPromedio = datos.calificacionPromedio");

content = content.replace(/        \/\/ eslint-disable-next-line @typescript-eslint\/no-explicit-any/g, "");


fs.writeFileSync(path, content);
