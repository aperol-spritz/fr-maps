import assert from 'node:assert/strict';

// Shared login/identity helpers of the disposable-Foundry scenarios.
export async function guard(page,server,{user='Gamemaster',gm=true}={}) {
  const marker=await page.evaluate(async()=>{
    const r=await fetch('/gem-integration-marker.txt',{cache:'no-store'});
    if(!r.ok)throw Error('HTTP identity unavailable: '+r.status);
    return r.text();
  });
  assert.equal(marker,server.token,'Wrong server HTTP identity');
  assert.deepEqual(await page.evaluate(()=>({world:game.world.id,gm:game.user.isGM,user:game.user.name})),{world:server.world,gm,user});
}
export async function login(page,server,identity={user:'Gamemaster',gm:true}) {
  const marker=await page.request.get(server.baseURL+'/gem-integration-marker.txt',{headers:{Connection:'close'}});
  assert.equal(await marker.text(),server.token);
  await page.goto(server.baseURL+'/join');
  await page.locator('select[name="userId"]').selectOption({label:identity.user});
  await page.locator('button[name="join"]').click();
  await page.waitForFunction(()=>globalThis.game?.ready);
  await guard(page,server,identity);
}
