// Draws the picture of Baldur's Gate: node tools/baldurs-gate/render.mjs output.webp
// Needs GEM_PLAYWRIGHT_PATH and GEM_BROWSER_EXECUTABLE, like the browser tests.
// The drawing is seeded: the same source gives the same streets.
import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const output=process.argv[2];if(!output)throw Error('Give the output file');
const {chromium}=createRequire(import.meta.url)(process.env.GEM_PLAYWRIGHT_PATH ?? 'playwright-core');
const browser=await chromium.launch({executablePath:process.env.GEM_BROWSER_EXECUTABLE}),page=await browser.newPage();
try {
  for(const name of ['plan.js','draw.js'])await page.addScriptTag({path:fileURLToPath(new URL(name,import.meta.url))});
  const data=await page.evaluate(()=>window.draw());
  await fs.writeFile(output,Buffer.from(data.split(',')[1],'base64'));
} finally {await browser.close();}
