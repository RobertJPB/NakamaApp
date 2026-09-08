const jsdom = require('jsdom');
const { JSDOM } = jsdom;

(async () => {
  try {
    const html = await fetch('https://nakama-app-web.vercel.app/').then(r => r.text());
    
    const virtualConsole = new jsdom.VirtualConsole();
    virtualConsole.on("error", () => {
      console.log('JSDOM Uncaught Error', arguments);
    });
    virtualConsole.on("log", function (msg) {
      console.log("Console log:", msg);
    });
    virtualConsole.on("jsdomError", function (err) {
      console.error("JSDOM Error:", err);
    });

    const dom = new JSDOM(html, {
      url: 'https://nakama-app-web.vercel.app/',
      runScripts: 'dangerously',
      resources: 'usable',
      virtualConsole
    });

    console.log('JSDOM loaded. Waiting for scripts...');
    
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    console.log('Finished waiting. Document HTML length:', dom.window.document.body.innerHTML.length);
  } catch (err) {
    console.error('Script Error:', err);
  }
})();
