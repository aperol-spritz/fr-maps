import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {linkNames,wikiAddress,wikiArticles} from '../../wiki.mjs';
import {composeText,composeNotes,guideText,pageText,plainText,textHash,knownTexts} from '../../records.mjs';
const read=async name=>JSON.parse(await fs.readFile(new URL('../../data/'+name+'.json',import.meta.url),'utf8'));
const places=[...await read('places'),...await read('underground')],history=await read('text-history');
const prose=html=>html.replace(/<ul>[\s\S]*<\/ul>/,''),links=html=>[...prose(html).matchAll(/<a href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map(([,url,name])=>({url,name}));
test('the first mention of a canon name becomes a link',()=>{
  const link=(article,name)=>'<a href="'+wikiAddress(article)+'" target="_blank" rel="noopener noreferrer">'+name+'</a>';
  assert.equal(linkNames('<p>Харраг был пиратом. Харрага боялись на Побережье Мечей.</p>','ru'),'<p>'+link('Harrag','Харраг')+' был пиратом. Харрага боялись на '+link('Sword_Coast','Побережье Мечей')+'.</p>');
  assert.equal(linkNames('<p>Гарраґ і Лен-джес.</p>','uk'),'<p>'+link('Harrag','Гарраґ')+' і '+link('Len-jes','Лен-джес')+'.</p>');
  const seen=new Set();linkNames('<p>Неверембер</p>','ru',seen);
  assert.equal(linkNames('<p>Неверембера ждут.</p>','ru',seen),'<p>Неверембера ждут.</p>');
  assert.equal(linkNames('<p>Неверембера ждут.</p>','ru'),'<p>'+link('Dagult_Neverember','Неверембера')+' ждут.</p>','Another page starts anew');
});
test('titles, attributes and ordinary words stay plain',()=>{
  for(const html of ['<h3>Харраг</h3>','<p><strong>Харраг:</strong></p>','<a href="x">Харраг</a>','<img alt="Харраг">','<p>Стены гладкие. Маскарад, стена, личина, корона.</p>'])assert.equal(linkNames(html,'ru'),html);
});
test('every page links each article once and keeps its words',()=>{
  const used=new Set();
  for(const place of places)for(const language of ['ru','uk']) {
    const text=pageText(place,language),notes=guideText(place,language) ?? '',all=[...links(text),...links(notes)];
    assert.equal(new Set(all.map(link=>link.url)).size,all.length,place.id+' '+language);
    assert.equal(plainText(text),plainText(composeText(place[language],language)));
    assert.ok(plainText(notes).startsWith(plainText(composeNotes(place[language],language))),place.id);
    for(const {url}of all){assert.match(url,/^https:\/\/forgottenrealms\.fandom\.com\/wiki\/[\w%().\/-]+$/);used.add(url);}
  }
  assert.ok(used.size>150);assert.ok(wikiArticles.length>=used.size);
});
test('both languages lead to the same articles',()=>{
  for(const place of places) {
    const set=language=>[...links(pageText(place,language)),...links(guideText(place,language) ?? '')].map(link=>link.url).sort();
    assert.deepEqual(set('ru'),set('uk'),place.id);
  }
});
test('an untouched text receives links, a link of the GM is a change',()=>{
  const known=knownTexts(history);
  for(const place of places)for(const language of ['ru','uk']) {
    const plain=composeText(place[language],language),linked=pageText(place,language);
    assert.ok(known(place.id,language,plain) && known(place.id,language,linked),place.id);
    if(linked!==plain)assert.notEqual(textHash(plain),textHash(linked));
    assert.ok(!known(place.id,language,plain.replace(/(\S+)<\/p>/,'<a href="https://example.com/">$1</a></p>')),place.id);
  }
});
