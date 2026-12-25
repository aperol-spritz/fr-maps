// Foundry's rich text in the atlas: display with links and secrets, and editing.
import {isBlank} from './records.mjs';
const shown=new Map();
export const forgetTexts=()=>shown.clear();
// The wiki is the GM's reference: players read the same names without links.
// Only the shown copy changes, the saved text keeps its links.
const wiki='a[href*="//forgottenrealms.fandom.com/"]';
export function hideWiki(root) {
  if(game.user.isGM)return;
  for(const link of root.querySelectorAll(wiki))link.closest('.nw-journal-notes p')?.remove();
  for(const link of root.querySelectorAll(wiki))link.replaceWith(...link.childNodes);
}
// Enrichment is asynchronous. The last result is reused at once, so a redraw of
// the map does not make the text blink.
export async function showText(container,html,page,slot='') {
  container.dataset.noTranslate='';container.classList.add('nw-rich-text');
  const owner=Boolean(page?.isOwner),key=(page?.uuid ?? '')+slot,source=owner+html;
  const last=shown.get(key);
  if(last?.source===source){container.innerHTML=last.result;return;}
  const token=container.dataset.textToken=foundry.utils.randomID();
  // Page owners write this text: strip anything active before showing it.
  const ready=document.createElement('template');
  ready.innerHTML=await foundry.applications.ux.TextEditor.implementation.enrichHTML(foundry.utils.cleanHTML(html),{secrets:owner,relativeTo:page});
  hideWiki(ready.content);const result=ready.innerHTML;
  shown.set(key,{source,result});
  if(container.dataset.textToken===token)container.innerHTML=result;
}
export function textEditor(form,name,label,value,{page,height=190}={}) {
  const field=document.createElement('div');field.className='nw-editor-field';
  const title=document.createElement('span');title.textContent=label;
  const config={name,value:value ?? '',height};if(page)config.documentUUID=page.uuid;
  const editor=foundry.applications.elements.HTMLProseMirrorElement.create(config);
  editor.setAttribute('aria-label',label);editor.dataset.noTranslate='';
  field.append(title,editor);form.querySelector('[data-editor="'+name+'"]').replaceWith(field);
  // An empty editor still returns markup.
  return ()=>{const next=editor.value;return next===undefined?value ?? '':isBlank(next)?'':next;};
}
