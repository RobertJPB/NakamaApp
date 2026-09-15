const { image_search } = require('duckduckgo-images-api');

async function testDDGImage() {
  try {
    const results = await image_search({ query: "attack on titan figure good smile", moderate: true });
    console.log(results.slice(0, 3));
  } catch (err) {
    console.error(err);
  }
}

testDDGImage();
