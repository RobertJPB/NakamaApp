const fs = require('fs');

const fixLine = (file, lineNo, search, replace) => {
    let p = 'c:/Users/Administrador/Desktop/nakama-v6-win/nakama-project/api/' + file;
    if (!fs.existsSync(p)) return;
    let lines = fs.readFileSync(p, 'utf8').split('\n');
    let idx = lineNo - 1;
    if (lines[idx] && lines[idx].includes(search)) {
        lines[idx] = lines[idx].replace(search, replace);
        fs.writeFileSync(p, lines.join('\n'));
        console.log('Fixed', p, lineNo);
    } else {
        console.log('Not found string at line', lineNo, 'in', p);
    }
}

fixLine('src/infrastructure/cache/RedisFeedCache.ts', 24, "logger.warn('[RedisFeedCache] Could not init Redis.', err)", "logger.warn({ err }, '[RedisFeedCache] Could not init Redis.')");
fixLine('src/infrastructure/cache/RedisJikanCache.ts', 22, "logger.warn('[RedisJikanCache] Redis error, disabled cache.', err.message)", "logger.warn({ err: err.message }, '[RedisJikanCache] Redis error, disabled cache.')");
fixLine('src/infrastructure/cache/RedisJikanCache.ts', 26, "logger.warn('[RedisJikanCache] Could not init Redis.', err)", "logger.warn({ err }, '[RedisJikanCache] Could not init Redis.')");

fixLine('src/infrastructure/external/kitsu/KitsuAnimeFetcher.ts', 270, "logger.warn('Jikan character fallback error:', error)", "logger.warn({ err: error }, 'Jikan character fallback error:')");

fixLine('src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts', 83, "logger.debug('DEBUG: busquedaEsAnime =', busquedaEsAnime)", "logger.debug({ busquedaEsAnime }, 'DEBUG: busquedaEsAnime =')");
fixLine('src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts', 97, "logger.info('DEBUG: busquedaEsAnime =', busquedaEsAnime)", "logger.info({ busquedaEsAnime }, 'DEBUG: busquedaEsAnime =')");
fixLine('src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts', 249, "logger.warn('Shikimori character fallback error in search:', error)", "logger.warn({ err: error }, 'Shikimori character fallback error in search:')");
fixLine('src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts', 253, "logger.error('Error fetching anime characters:', error)", "logger.error({ err: error }, 'Error fetching anime characters:')");
fixLine('src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts', 325, "logger.warn('General Jikan character search fallback error:', error)", "logger.warn({ err: error }, 'General Jikan character search fallback error:')");
fixLine('src/infrastructure/external/kitsu/KitsuCharactersFetcher.ts', 333, "logger.error('Error fetching characters from Kitsu:', error)", "logger.error({ err: error }, 'Error fetching characters from Kitsu:')");

fixLine('src/infrastructure/external/kitsu/KitsuUtils.ts', 82, "logger.warn('Translation error (POST gtx):', error)", "logger.warn({ err: error }, 'Translation error (POST gtx):')");
fixLine('src/infrastructure/external/kitsu/KitsuUtils.ts', 100, "logger.warn('Translation error (clients5):', error)", "logger.warn({ err: error }, 'Translation error (clients5):')");
fixLine('src/infrastructure/external/kitsu/KitsuUtils.ts', 134, "logger.warn('Translation error (MyMemory):', error)", "logger.warn({ err: error }, 'Translation error (MyMemory):')");

fixLine('src/infrastructure/services/NewsScraperService.ts', 43, "logger.warn('No se pudo obtener imagen para', titulo)", "logger.warn({ titulo }, 'No se pudo obtener imagen para')");
fixLine('src/infrastructure/services/NewsScraperService.ts', 64, "logger.error('Error recolectando noticias:', error)", "logger.error({ err: error }, 'Error recolectando noticias:')");
