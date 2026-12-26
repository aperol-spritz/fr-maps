import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {composeText,composeNotes,composeSources,plainText,textHash,knownTexts,convertRecord,paragraph,noteParts} from '../../records.mjs';
import {addPlaces,addPages,emptyHistory} from '../../tools/text-history.mjs';
import {journalOperations} from '../../tools/build-pack.mjs';
const read=async name=>JSON.parse(await fs.readFile(new URL('../../data/'+name,import.meta.url),'utf8'));
const place=(extra={})=>({id:'inn',en:'Inn',article:'Inn',category:'inn',x:1,y:1,period:{status:'dated',ru:'1492',uk:'1492'},
  ru:{name:'Трактир',lore:'Вступление.',description:'Первый абзац.\n\nВторой <абзац>.',services:'Комнаты',gm:{history:'Хозяин & сын.\n\nПожар.',reconstruction:'Жив.'}},
  uk:{name:'Трактир',lore:'Вступ.',description:'Перший абзац.',gm:{history:'Господар.\n\nПожежа.',reconstruction:'Живий.'}},...extra});

test('a description may hold several paragraphs',()=>{
  assert.equal(composeText(place().ru,'ru'),'<p>Вступление.</p><p>Первый абзац.</p><p>Второй &lt;абзац&gt;.</p><p><strong>Услуги:</strong> Комнаты</p>');
  assert.equal(composeText({lore:'Одна\nстрока'},'ru'),'<p>Одна<br>строка</p>');
});
test('GM notes are prose: the history, then the reconstruction',()=>{
  const html=composeNotes(place().ru,'ru');
  assert.equal(html,'<p><strong>История</strong></p><p>Хозяин &amp; сын.</p><p>Пожар.</p><p><strong>Реконструкция для 1492</strong></p><p>Жив.</p>');
  assert.match(composeNotes(place().uk,'uk'),/Реконструкція для 1492/);
  assert.equal(composeNotes({gm:{reconstruction:''}},'ru'),'');assert.equal(composeNotes({},'ru'),'');
});
test('texts are compared without markup and spacing',()=>{
  assert.equal(plainText('<p>А &amp;  Б</p>\n<p>В&nbsp;Г</p>'),'А & Б В Г');
  assert.equal(textHash('<p>Один</p><p>Два</p>'),textHash('<p>Один</p>\n<p><em>Два</em></p>'));
  assert.notEqual(textHash('<p>Один</p>'),textHash('<p>Одна</p>'));
});
test('a record holding only earlier reference texts follows the current one',()=>{
  const history=addPlaces(emptyHistory(),[place({ru:{name:'Трактир',lore:'Старое вступление.',reconstruction:'Старая реконструкция.'}})]);
  const known=knownTexts(history),check=(language,html)=>known('inn',language,html);
  const old={id:'inn',x:5,ru:{name:'Мой трактир',lore:'Старое вступление.',reconstruction:'Старая реконструкция.'},uk:{name:'Трактир',lore:'Власний текст'}};
  const converted=convertRecord(old,place(),check);
  assert.equal(converted.ru.text,composeText(place().ru,'ru'));assert.equal(converted.ru.name,'Мой трактир');assert.equal(converted.search.ru,'Комнаты');
  assert.equal(converted.uk.text,'<p>Власний текст</p><p>Перший абзац.</p>','A text written in the world is kept');
  assert.ok(!('gm' in converted.ru));assert.ok(!known('other','ru',paragraph('Старое вступление.')),'A history belongs to its place');
  assert.ok(knownTexts(addPages(emptyHistory(),[{html:'<h2>T</h2><p>Старый <em>абзац</em></p>'}]))('other','ru','<p>Старый абзац</p>'));
});
test('the history lists the texts of the current data',async()=>{
  const history=await read('text-history.json'),before=JSON.stringify(history.places);
  addPlaces(history,await read('places.json'));addPlaces(history,await read('underground.json'));
  assert.equal(JSON.stringify(Object.fromEntries(Object.entries(history.places).sort(([a],[b])=>a<b?-1:1))),before,'Run node tools/text-history.mjs');
});
test('compendium pages keep GM notes in a secret block',()=>{
  const pages=journalOperations([place()]).filter(row=>row.key.startsWith('!journal.pages!')),[ru]=pages;
  assert.match(ru.value.text.content,/<p>Второй &lt;абзац&gt;\.<\/p><p><strong>Услуги:<\/strong> Комнаты<\/p><section class="secret" id="secret-[0-9a-f]{16}"><h3>Ведущему<\/h3>/);
  assert.throws(()=>journalOperations([place({uk:{...place().uk,gm:{facts:[]}}})]),/Unequal GM notes/);
});
test('every location is written in both languages alike',async()=>{
  for(const item of [...await read('places.json'),...await read('underground.json')]) {
    for(const language of ['ru','uk']) {
      assert.ok(item[language].lore.trim() && item[language].description?.trim(),item.id+' '+language);
      for(const text of [item[language].lore,item[language].description])assert.ok(!/\s{2}|\s$|^\s/.test(text.replaceAll('\n\n','¶')),'Stray spacing: '+item.id+' '+language);
    }
    assert.equal(Boolean(item.ru.gm),Boolean(item.uk.gm),item.id);assert.equal(Boolean(item.ru.services),Boolean(item.uk.services),item.id);
    assert.equal(item.ru.description.split('\n\n').length,item.uk.description.split('\n\n').length,item.id+' paragraphs');
    for(const part of noteParts)assert.equal(item.ru.gm?.[part]?.split('\n\n').length,item.uk.gm?.[part]?.split('\n\n').length,item.id+' '+part);
  }
});

test('sources are web links only',()=>{
  assert.equal(composeSources([{url:'https://example.org/a?b=1&c',label:'A <b>'},{url:'javascript:alert(1)',label:'x'},{label:'Book <1>'}],'ru'),'<p><strong>Источники</strong></p><ul><li><a href="https://example.org/a?b=1&amp;c" target="_blank" rel="noopener noreferrer">A &lt;b&gt;</a></li><li>Book &lt;1&gt;</li></ul>');
  assert.equal(composeSources(undefined,'uk'),'');
});

test('GM notes are plain statements: no plot hooks and no remarks about the texts themselves',async()=>{
  const remark=/придуман|вигадан|для этой карты|для цієї мапи|на этой карте|на цій мапі|источники (?:не|говорят)|джерела (?:не|кажуть)|по книге|за книгою|на выбор ведущего|решает ведущий|игр[аыеу] Neverwinter|гр[аиі] Neverwinter|сведени[яй] (?:идут|нет)|упомина(?:ет|ют)ся|датируют|згадується|датують|відомост(?:і|ей) (?:походять|немає)/i;
  for(const item of [...await read('places.json'),...await read('underground.json')])for(const language of ['ru','uk']) {
    const local=item[language];
    assert.deepEqual(Object.keys(local.gm).filter(part=>!noteParts.includes(part)),[],item.id);
    assert.ok(local.gm.history.length>40,item.id);
    // Unconfirmed 1492 details are marked; only this islet has none.
    assert.equal(Boolean(local.gm.reconstruction),item.id!=='mask-earthmote',item.id+' reconstruction');
    for(const text of [local.lore,local.description,local.services ?? '',local.gm.history,local.gm.reconstruction ?? '']){assert.doesNotMatch(text,remark,item.id+' '+language);assert.equal(text,text.trim(),item.id);}
  }
});
