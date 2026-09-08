fetch('https://nakama-app-web.vercel.app/').then(r => r.text()).then(html => {
  const match = html.match(/<script.*?src="(.*?)"/);
  console.log('Script URL:', match ? match[1] : 'No script found');
});
