// Draws the undercity picture: node tools/undercity/render.mjs output.webp
// Needs GEM_PLAYWRIGHT_PATH and GEM_BROWSER_EXECUTABLE, like the browser tests.
// The drawing is seeded: the same source gives the same tunnels.
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const output=process.argv[2];if(!output)throw Error('Give the output file');
const {chromium}=createRequire(import.meta.url)(process.env.GEM_PLAYWRIGHT_PATH ?? 'playwright-core'),file=name=>new URL('../../'+name,import.meta.url);
const places=JSON.parse(await fs.readFile(file('data/places.json'),'utf8')),shapes=Object.fromEntries(['river','lake'].map(id=>[id,places.find(place=>place.id===id).shape.points]));
const browser=await chromium.launch({executablePath:process.env.GEM_BROWSER_EXECUTABLE}),page=await browser.newPage();
try {
  await page.setContent('<img src="data:image/webp;base64,'+(await fs.readFile(file('assets/neverwinter.webp'))).toString('base64')+'">');
  await page.waitForFunction(()=>document.images[0].complete && document.images[0].naturalWidth);
  await page.addScriptTag({path:fileURLToPath(new URL('./draw.js',import.meta.url))});
  const data=await page.evaluate(shapes=>window.draw(shapes,false),shapes);
  await fs.writeFile(output,Buffer.from(data.split(',')[1],'base64'));
} finally {await browser.close();}
