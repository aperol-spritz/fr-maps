// Read and replace the composed state of a map from a browser test.
export const readMap=(page,map)=>page.evaluate(async map=>(await import('/modules/gem-maps/state.mjs')).mapState(map),map);
export const replaceMap=(page,map,value)=>page.evaluate(async({map,value})=>{
  const {updateMap}=await import('/modules/gem-maps/state.mjs');
  await updateMap(map,current=>{for(const key of Object.keys(current))delete current[key];Object.assign(current,value);});
},{map,value});
// Every map journal without timestamps: detects any write to map content.
export const mapJournals=page=>page.evaluate(()=>game.journal.filter(j=>j.flags['gem-maps']?.map).map(j=>{const {_stats,...data}=j.toObject();for(const page of data.pages)delete page._stats;return data;}));
export const waitForPoint=(page,map,id,test,data)=>page.waitForFunction(async({map,id,test,data})=>{
  const state=(await import('/modules/gem-maps/state.mjs')).mapState(map);return new Function('point','map','data','return '+test)(state.points[id],state,data);
},{map,id,test,data});
