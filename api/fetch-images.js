const https = require('https');

https.get('https://html.duckduckgo.com/html/?q=attack+on+titan+figure+amazon', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const matches = [...data.matchAll(/src="([^"]+)"/g)];
    console.log("Images:", matches.map(m => m[1]).filter(url => url.includes('http')));
  });
});
