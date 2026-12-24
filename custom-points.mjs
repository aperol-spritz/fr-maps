import {updateMap,mapState,copy} from './state.mjs';
import {locationPage} from './storage.mjs';
import {showFloatingDialog} from './window.mjs';
import {textEditor} from './rich-text.mjs';

// Create or edit a GM-owned location. Its notes live on a closed journal page;
// the text for players is edited in the settings of the location.
export function editPoint({point,map,x,y,language,categories,districts=[]}) {
  const ua=language==='uk';
  const dialog=document.createElement('dialog');
  dialog.className='nw-point-editor nw-custom-editor nw-wide-editor';
  dialog.innerHTML=`<form>
    <h2>${ua?'Власна локація':'Своя локация'}</h2>
    <label>${ua?'Назва':'Название'}<input name="name" required maxlength="160"></label>
    <label>${ua?'Англійська назва (за наявності)':'Английское название (если есть)'}<input name="en" maxlength="160"></label>
    <label>${ua?'Категорія':'Категория'}<select name="category"></select></label>
    <label>${ua?'Район':'Район'}<select name="district"></select></label>
    <span data-editor="notes"></span>
    <p class="nw-form-error" role="alert"></p>
    <div class="nw-form-actions"><button type="button" data-cancel>${ua?'Скасувати':'Отмена'}</button><button type="submit">${ua?'Зберегти':'Сохранить'}</button></div>
  </form>`;
  const form=dialog.querySelector('form');
  const field=name=>form.elements.namedItem(name);
  for(const [value,label] of Object.entries(categories)) field('category').add(new Option(label,value));
  field('district').add(new Option(ua?'Без району':'Без района',''));
  for(const district of districts) field('district').add(new Option(district.name,district.id));
  if(point?.district && !districts.some(d=>d.id===point.district)) field('district').add(new Option(ua?'Попередній район недоступний':'Ранее выбранный район недоступен',point.district));
  field('district').value=point?.district ?? '';
  field('name').value=point?.ru.name ?? '';
  field('en').value=point?.en ?? '';
  field('category').value=point?.category ?? 'landmark';
  const notes=textEditor(form,'notes',ua?'Нотатки ведучого — гравці їх не бачать':'Заметки ведущего — игроки их не видят',point?mapState(map).points[point.id]?.notes:'',{page:point && locationPage(map,point.id)});
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  form.onsubmit=async event=>{
    event.preventDefault();
    const name=field('name').value.trim();
    if(!name) {field('name').focus();return;}
    const metadata={en:field('en').value.trim(),category:field('category').value,district:field('district').value || null,notes:notes()};
    form.querySelector('[type=submit]').disabled=true;
    try {
      await updateMap(map,current=>{
        const id=point?.id ?? 'custom-'+foundry.utils.randomID();
        if(point && !current.points[id])throw Error('Локация уже удалена');
        const record=current.points[id] ?? {id,custom:true,map,x,y,aliases:[],related:[],ownership:{default:0},ru:{name,text:''},uk:{name,text:''}};
        current.points[id]={...record,...copy(metadata),ru:{...record.ru,name},uk:{...record.uk,name}};
      });
      dialog.close();
    } catch(error) {
      dialog.querySelector('[role=alert]').textContent=error.message;
      form.querySelector('[type=submit]').disabled=false;
    }
  };
  showFloatingDialog(dialog);
  field('name').focus();
}
