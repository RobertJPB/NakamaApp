const https = require('https');
https.get('https://www.amazon.com/s?k=attack+on+titan+figure', {headers: {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const matches = [...data.matchAll(/src=\"(https:\/\/m\.media-amazon\.com\/images\/I\/[^"]+\.jpg)\"/g)];
    console.log(matches.slice(0,5).map(m => m[1]));
  });
});
