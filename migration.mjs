import {ID,OLD_ID} from './id.mjs';
// One-time copy of data saved under the package ID used before 0.21.0.
// Old records are only read: an existing new record always wins, so repeated
// starts change nothing and the previous module version can still be restored.
const worldKeys=['atlasState','controlIds','baseMap','evernightMap','undergroundMap'];
const userKeys=['drawings','legacyBackup'];
const clientKeys=['activeLayer','layerViews','language','design','window','view','sidebarCollapsed','rulerPreferences','periodFilter'];
// Map records are keyed by image path, so paths inside the data move as well.
export const renamePaths=text=>text.replaceAll('modules/'+OLD_ID+'/','modules/'+ID+'/').replaceAll('Compendium.'+OLD_ID+'.','Compendium.'+ID+'.');
export function migrateClient(storage=game.settings.storage.get('client')) {
  for(const key of clientKeys){
    const old=storage.getItem(OLD_ID+'.'+key);
    if(old!==null && storage.getItem(ID+'.'+key)===null)storage.setItem(ID+'.'+key,renamePaths(old));
  }
}
async function copySettings(keys,user) {
  let copied=0;const storage=game.settings.storage.get('world');
  for(const key of keys){
    const old=storage.getSetting(OLD_ID+'.'+key,user);
    if(!old || storage.getSetting(ID+'.'+key,user))continue;
    await game.settings.set(ID,key,JSON.parse(renamePaths(old._source.value)));copied++;
  }
  return copied;
}
async function copyFlags() {
  const updates=game.journal.filter(journal=>journal.flags[OLD_ID] && !journal.flags[ID]).map(journal=>({_id:journal.id,flags:{[ID]:JSON.parse(renamePaths(JSON.stringify(journal.flags[OLD_ID])))}}));
  if(updates.length)await JournalEntry.updateDocuments(updates);
  return updates.length;
}
// World records are written by one GM; every GM copies their own drawings.
export async function migrateWorld(primary) {
  if(!game.user.isGM)return 0;
  let copied=0;
  if(primary)copied+=await copySettings(worldKeys,null)+await copyFlags();
  return copied+await copySettings(userKeys,game.user.id);
}
