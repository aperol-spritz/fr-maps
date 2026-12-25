import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {ClassicLevel} from 'classic-level';
import {bookOf,journalOperations} from './build-pack.mjs';
import {auditJournals} from './journal-audit.mjs';
// Read only an owned copy, never a database in the installed module.
export async function verifyPackData({manifest,entries}){
  const parent=path.resolve(os.tmpdir()),root=await fs.mkdtemp(path.join(parent,'neverwinter-release-check-'));
  try{
    const packs={};
    for(const pack of manifest.packs){
      const source=JSON.parse(Buffer.from(entries[bookOf(pack).file]).toString());
      for(const [file,bytes]of Object.entries(entries))if(file.startsWith(pack.path+'/')){
        const target=path.resolve(root,...file.split('/'));assert.ok(target.startsWith(root+path.sep));await fs.mkdir(path.dirname(target),{recursive:true});await fs.writeFile(target,bytes);
      }
      const db=new ClassicLevel(path.join(root,pack.path),{createIfMissing:false,valueEncoding:'json'});
      try{await db.open();packs[pack.name]=await db.iterator().all();if(!isDeepStrictEqual(new Map(packs[pack.name]),new Map(journalOperations(source,pack.name).map(r=>[r.key,r.value]))))throw Error('Archived compendium differs from canonical lore');}finally{await db.close();}
    }
    return auditJournals(manifest,packs,entries);
  }finally{assert.equal(path.dirname(root),parent);assert.ok(path.basename(root).startsWith('neverwinter-release-check-'));await fs.rm(root,{recursive:true,force:true});}
}
