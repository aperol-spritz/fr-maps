// A location page in Foundry's journal shows what the card on the map shows:
// the text in the reader's language, for the GM the notes, and related places.
// The notes stay on their own closed page, so owners of a location never get them.
import {ID} from './id.mjs';
import {isMapJournal,readPages} from './storage.mjs';
import {textFor,notesFor} from './records.mjs';
import {hideWiki} from './rich-text.mjs';

const words={ru:{notes:'Заметки ведущего',edit:'Изменить заметки',related:'Связанные локации'},uk:{notes:'Нотатки ведучого',edit:'Змінити нотатки',related:'Пов’язані локації'}};
const enrich=(html,page)=>foundry.applications.ux.TextEditor.implementation.enrichHTML(foundry.utils.cleanHTML(html),{secrets:page.isOwner,relativeTo:page});

async function decorate(page,element) {
  const language=game.settings.get(ID,'language'),t=words[language],content=element.querySelector('.journal-page-content');
  if(!content)return;
  const {points,notes}=readPages(page.parent,page.parent.flags[ID].map.image);
  const heading=element.querySelector('.journal-page-header :is(h1,h2,h3)');
  const guide=page.flags[ID].notesFor,own=[...points.values()].find(point=>point.page===page);
  if(guide) {
    if(language==='uk' && page.flags[ID].uk)content.innerHTML=await enrich(page.flags[ID].uk,page);
    return;
  }
  if(!own)return;
  const {record}=own;
  if(language==='uk') {
    if(heading)heading.textContent=record.uk.name;
    if(record.uk.text){content.innerHTML=await enrich(textFor(record,language),page);hideWiki(content);}
  }
  const extra=document.createElement('div');extra.className='nw-journal-extra';
  const notesPage=game.user.isGM?notes.get(record.id)?.find(item=>item.type==='text'):undefined;
  if(notesPage && record.notes) {
    const section=document.createElement('section'),title=document.createElement('h3'),edit=document.createElement('button'),body=document.createElement('div');
    section.dataset.locationNotes=record.id;title.textContent=t.notes;
    edit.type='button';edit.className='icon fa-solid fa-edit';edit.title=t.edit;edit.setAttribute('aria-label',t.edit);
    edit.onclick=event=>{event.preventDefault();event.stopPropagation();notesPage.sheet.render({force:true});};
    title.append(edit);body.innerHTML=await enrich(notesFor(record,language),notesPage);section.append(title,body);extra.append(section);
  }
  const related=(record.related ?? []).concat(record.district ?? []).map(id=>points.get(id)).filter(point=>point?.page.testUserPermission(game.user,'OBSERVER'));
  if(related.length) {
    const line=document.createElement('p'),title=document.createElement('strong');title.textContent=t.related+': ';line.className='nw-journal-related';line.append(title);
    related.forEach((point,index)=>{if(index)line.append(' · ');line.append(point.page.toAnchor({name:point.record[language]?.name || point.page.name}));});
    extra.append(line);
  }
  // The page may have been drawn again while the texts were being prepared.
  element.querySelector('.nw-journal-extra')?.remove();
  if(extra.childElementCount)content.after(extra);
}
// The contents list the locations of the map. Notes are read and edited on the
// page of their location, so they do not repeat it in the list.
function contents(sheet,element) {
  const journal=sheet.document;
  const language=game.settings.get(ID,'language'),{points,notes}=readPages(journal,journal.flags[ID].map.image);
  const row=page=>element.querySelector(`.toc [data-page-id="${page.id}"]`);
  for(const [id,{page,record}]of points) {
    const title=row(page)?.querySelector('.page-title');
    if(title && language==='uk')title.textContent=record.uk.name;
    const own=notes.get(id)?.find(item=>item.type==='text');
    if(own && game.user.isGM)row(own)?.classList.add('nw-notes-row');
  }
  const rows=[...element.querySelectorAll('.toc [data-page-id]:not(.nw-notes-row)')];
  rows.forEach((item,index)=>{const number=item.querySelector('.page-index');if(number)number.textContent=index;});
  // The arrows turn to the neighbouring location, past the notes pages.
  for(const [action,step]of [['previousPage',-1],['nextPage',1]]) {
    const button=element.querySelector(`[data-action="${action}"]`);
    if(!button || sheet.isMultiple)continue;
    const target=rows[rows.findIndex(item=>item.dataset.pageId===sheet.pageId)+step];
    button.disabled=!target;
    button.onclick=event=>{event.preventDefault();event.stopPropagation();if(target)sheet.goToPage(target.dataset.pageId);};
  }
}
function refresh(journal) {
  if(isMapJournal(journal) && journal.sheet?.rendered)journal.sheet.render();
}
export function registerJournalView() {
  Hooks.on('renderJournalEntryPageSheet',(sheet,element)=>{
    const page=sheet.document;
    // Pages of the library too, once a GM has shared them. The editor of an
    // owner keeps the links: it saves what it shows.
    if(sheet.isView && page?.flags?.[ID])hideWiki(element);
    if(sheet.isView && isMapJournal(page?.parent) && page.flags?.[ID])decorate(page,element).catch(error=>console.error(ID,error));
  });
  Hooks.on('renderJournalEntrySheet',(sheet,element)=>{if(isMapJournal(sheet.document))contents(sheet,element);});
  // The notes are drawn inside another page: draw that page again as well.
  for(const action of ['create','update','delete'])Hooks.on(action+'JournalEntryPage',page=>{if(page.flags?.[ID]?.notesFor)refresh(page.parent);});
}
export const refreshJournals=()=>game.journal.forEach(refresh);
