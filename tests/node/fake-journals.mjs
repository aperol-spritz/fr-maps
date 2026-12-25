// A minimal in-memory Foundry: journals, pages, batches and one setting.
const REPLACE=Symbol('replace');
const plain=value=>value && typeof value==='object' && !Array.isArray(value) && !(REPLACE in value);
function merge(target,source){for(const [key,value]of Object.entries(source)){if(value && typeof value==='object' && REPLACE in value)target[key]=structuredClone(value[REPLACE]);else if(plain(value) && plain(target[key]))merge(target[key],value);else target[key]=structuredClone(value);}}
export function fakeFoundry({users,user,settings={}}) {
  let serial=0;const batches=[],journals=[],values={storageVersion:1,language:'ru',journalFolder:'',...settings};
  const folders=new Map();
  const id=()=>String(++serial).padStart(16,'p');
  const document=(data,parent)=>Object.assign(Object.create({getFlag(scope,key){return this.flags?.[scope]?.[key];},toObject(){const {parent:_,pages,...rest}=this;return structuredClone(rest);}}),{ownership:{default:parent?-1:0},flags:{},sort:0,...structuredClone(data),id:data._id ?? id(),parent});
  const journal=({pages=[],...data})=>{const entry=document(data);entry.pages=pages.map(page=>document(page,entry));entry._stats={createdTime:serial};journals.push(entry);return entry;};
  globalThis.foundry={utils:{getRoute:value=>value,deepClone:value=>structuredClone(value),randomID:id},
    data:{operators:{ForcedReplacement:{create:value=>({[REPLACE]:value})}}},
    documents:{modifyBatch:async operations=>{
      batches.push(operations);
      for(const {action,documentName,parent,updates,data,ids}of operations){
        const list=documentName==='JournalEntry'?journals:parent.pages;
        if(action==='create')list.push(...data.map(page=>document(page,parent)));
        if(action==='update')for(const {_id,...changes}of updates)merge(list.find(item=>item.id===_id),changes);
        if(action==='delete')for(const target of ids)list.splice(list.findIndex(item=>item.id===target),1);
      }
    }}};
  globalThis.JournalEntry={create:async data=>journal(data),updateDocuments:async updates=>{for(const {_id,...changes}of updates)merge(journals.find(entry=>entry.id===_id),changes);}};
  globalThis.Folder={create:async data=>{const folder={...data,id:id()};folders.set(folder.id,folder);return folder;}};
  globalThis.game={user,users,journal:journals,folders,settings:{get:(_id,key)=>values[key],set:async(_id,key,value)=>{values[key]=value;}}};
  return {journals,batches,values,journal,folders};
}
