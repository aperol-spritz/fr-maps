import {ID} from './id.mjs';
import {groupedPlaces} from './list-groups.mjs';
import {unrollAtlas} from './unroll.mjs';
import {layerIds,cityIds,currentLayer,layerMap,layerName,layerHint,layerIcon,layerCity,cityLayers,cityName,cityYear,cityEntry,isRegion,bundledMaps} from './layers.mjs';
import {watchUI,tr,confirmUI} from './i18n.mjs';
import {configureWindow,configureMap,showFloatingDialog} from './window.mjs';
import {editPoint} from './custom-points.mjs';
import {mapPath,canViewMap,canMove,accessiblePlaces,visibility,mapSettings,pointSettings,locationAccess,cycleLocationAccess,movePoint} from './access.mjs';
import {actionHistory} from './history.mjs';
import {mapSettingsOf,registerState,removePoint,patchPoint,fillJournal,syncTerritoryDefaults,copy} from './state.mjs';
import {isMapJournal,mapJournal,locationPage,notesPages,collectJournals} from './storage.mjs';
import {textFor,proseFor,guideText,notesFor} from './records.mjs';
import {registerJournalView,refreshJournals} from './journal-view.mjs';
import {fogControls,fogTools,renderFog,playerFog,placeRevealed,isRevealed} from './fog.mjs';
import {showText,forgetTexts} from './rich-text.mjs';
import {renderTerritories,renderDrawings,draggablePin,drawingTools} from './map-art.mjs';
import {renderCaptions} from './captions.mjs';
import {regionEditor,ruler} from './geometry.mjs';
import {inViewport} from './viewport.mjs';
import {stillMarker} from './pin-media.mjs';
import {registerCharacters,characterTools,renderCharacters,changeCharacter} from './characters.mjs';
import {canEditLocation,primaryGM} from './state.mjs';
import {migrateClient,migrateWorld,migrateStorage,migrateLegacy,syncReferenceTexts,bundledPlaces} from './migration.mjs';
const labels={
  ru:{search:'Поиск локации',all:'Все локации',landmark:'Ориентиры',temple:'Храмы',water:'Водоёмы',inn:'Заведения',full:'Открыть журнал',none:'Локаций не найдено',close:'Закрыть',map:'Карта города',add:'Добавить локацию',place:'Нажмите на карте, чтобы поставить точку',edit:'Изменить',remove:'Удалить',confirm:'Удалить эту локацию вместе с её текстом и заметками?',notes:'Заметки ведущего',maximize:'Развернуть / восстановить',resize:'Изменить размер окна'},
  uk:{search:'Пошук локації',all:'Усі локації',landmark:'Орієнтири',temple:'Храми',water:'Водойми',inn:'Заклади',full:'Відкрити журнал',none:'Локацій не знайдено',close:'Закрити',map:'Мапа міста',add:'Додати локацію',place:'Натисніть на мапі, щоб поставити точку',edit:'Змінити',remove:'Видалити',confirm:'Видалити цю локацію разом з її текстом і нотатками?',notes:'Нотатки ведучого',maximize:'Розгорнути / відновити',resize:'Змінити розмір вікна'}
};
const icons={landmark:'landmark',temple:'place-of-worship',water:'water',inn:'wine-glass',district:'map',shop:'store',service:'handshake',settlement:'house-chimney',ruin:'archway',nature:'mountain'};
labels.ru.district='Районы';
labels.uk.district='Райони';
labels.ru.shop='Магазины и мастерские';
labels.uk.shop='Крамниці й майстерні';
labels.ru.service='Городские услуги';
labels.uk.service='Міські послуги';
Object.assign(labels.ru,{settlement:'Города и поселения',ruin:'Руины и подземелья',nature:'Горы, рощи и урочища'});
Object.assign(labels.uk,{settlement:'Міста та поселення',ruin:'Руїни та підземелля',nature:'Гори, гаї та урочища'});
Object.assign(labels.ru,{back:'Назад',related:'Связанные локации',districtPlaces:'Локации района',districtLabel:'Район',periodLabel:'Период сведений',periodAll:'Все сведения',periodHide:'Без исторических объектов',periodHistorical:'Только исторические',own:'Своя точка кампании'});
Object.assign(labels.uk,{back:'Назад',related:'Пов’язані локації',districtPlaces:'Локації району',districtLabel:'Район',periodLabel:'Період відомостей',periodAll:'Усі відомості',periodHide:'Без історичних об’єктів',periodHistorical:'Лише історичні',own:'Власна точка кампанії'});
// Wild country has regions where a city has districts.
const regionLabels={ru:{district:'Области леса',districtPlaces:'Места этой области',districtLabel:'Область'},uk:{district:'Області лісу',districtPlaces:'Місця цієї області',districtLabel:'Область'}};
const normalize=value=>value.toLocaleLowerCase().replaceAll('ё','е').replaceAll('’',"'").trim();
// These maps are crowded: their captions leave the English name to the tooltip, list and card.
const shortCaptions=['underground','baldurs-gate','everlund','high-forest'];
const captionFor=(place,language)=>shortCaptions.includes(currentLayer())?place[language].name:nameFor(place,language);
const nameFor=(place,language)=>place.en && !place.omitEnglish ? place[language].name+' ('+place.en+')' : place[language].name;
const cityTarget=city=>cityEntry(city,game.settings.get(ID,'cityLayers')[city],id=>canViewMap(layerMap(id)));
let atlas,loading,migrated=Promise.resolve(true);
const TYPING='input, textarea, select, [contenteditable="true"], prose-mirror';
const isOpenKey=event=>game.keybindings.get(ID,'openAtlas').some(binding=>{
  const held=[['Control',event.ctrlKey || event.metaKey],['Shift',event.shiftKey],['Alt',event.altKey]];
  return binding.key===event.code && held.every(([name,down])=>Boolean(down)===(binding.modifiers ?? []).some(key=>key===name || key.startsWith(name)));
});
async function openAtlas() {
  if(!await migrated){ui.notifications.error(tr('Данные карты не перенесены в журналы. Перезагрузите Foundry; прежние записи сохранены.'));return;}
  if(!canViewMap()){const fallback=layerIds.find(id=>canViewMap(layerMap(id)));if(!fallback)return;await game.settings.set(ID,'activeLayer',fallback);}
  if(atlas?.isConnected){if(atlas.open){atlas.querySelector('.nw-viewport').focus({preventScroll:true});return;}await new Promise(resolve=>atlas.addEventListener('close',resolve,{once:true}));}
  if(loading) return loading;
  loading=createAtlas().catch(error=>{
    console.error(ID,error);ui.notifications.error('Атлас: '+error.message);
  }).finally(()=>{loading=null;});
  return loading;
}
async function createAtlas() {
  forgetTexts();
  let basePlaces=[];
  if(game.user.isGM)basePlaces=[...(await bundledPlaces()).values()];
  const layerId=currentLayer(),cityId=layerCity(layerId),baseMap=mapPath(),bundledMap=bundledMaps[layerId];
  basePlaces=basePlaces.filter(place=>(place.layer ?? 'city')===layerId);
  if(game.user.isGM) {
    await migrateLegacy();
    // One order for every map: its journal holds a page for each location.
    if(await fillJournal(basePlaces,baseMap))ui.notifications.info(tr('GEM — Maps: локации карты записаны в журнал')+' «'+mapJournal(baseMap).name+'».');
    if(baseMap===bundledMap)await syncTerritoryDefaults(basePlaces,baseMap);
  }
  const el=document.createElement('dialog');
  el.className='nw-atlas';el.dataset.layer=layerId;
  el.innerHTML=`<header><h2></h2><span>${cityYear(layerCity(layerId))} ЛД</span><div class="nw-tools"><details class="nw-drawing-tools"><summary title="Рисование" aria-label="Рисование"><i class="fas fa-pencil-alt"></i></summary><div><strong>Рисование</strong><button data-draw aria-pressed="false" title="Карандаш" aria-label="Карандаш"><i class="fas fa-pencil-alt"></i></button><input name="drawColor" type="color" value="#b12e21" aria-label="Цвет рисунка"><input name="drawWidth" type="number" min="1" max="12" value="3" aria-label="Толщина линии"><button data-undo title="Отменить штрих — Ctrl+Z" aria-label="Отменить штрих"><i class="fas fa-undo"></i></button><button data-clear title="Очистить рисунки" aria-label="Очистить рисунки"><i class="fas fa-trash"></i></button><section class="nw-stroke-list" data-stroke-list></section></div></details>${fogControls}<button class="nw-territory-tools" data-territories title="Территории" aria-label="Территории"><i class="fas fa-draw-polygon"></i></button><details class="nw-ruler-tools"><summary title="Линейка" aria-label="Линейка"><i class="fas fa-ruler"></i></summary><div><button data-ruler aria-pressed="false">Измерять</button><select name="rulerMode" aria-label="Способ измерения"><option value="line">Прямая</option><option value="free">Свободный маршрут</option></select><button data-calibrate>Калибровка</button><button data-ruler-clear>Сбросить</button><output data-distance>0 ft · 0 м</output></div></details><button data-settings title="Настройки карты" aria-label="Настройки карты"><i class="fas fa-cog"></i></button><button data-lang="ru">RU</button><button data-lang="uk">UA</button><button data-maximize aria-pressed="false">⛶</button><button data-close>×</button></div></header>
    <div class="nw-body"><section class="nw-viewport"><div class="nw-map-space"><div class="nw-stage"><img draggable="false"></div></div></section>
    <aside><input type="search"><select data-category></select><select data-period-filter></select><div class="nw-sidebar-tools"><button data-back></button><button data-add></button></div><article></article><nav></nav></aside></div>
    <footer><small></small><div><button data-zoom="-1" aria-label="−">−</button><output>100%</output><button data-zoom="1" aria-label="+">+</button></div></footer><span class="nw-resize"></span><div class="nw-tooltip" role="tooltip" hidden></div>`;
  const rail=document.createElement('div');rail.className='nw-layer-switch';rail.setAttribute('role','group');el.querySelector('.nw-body').prepend(rail);
  async function changeLayer(id) {
    if(!id || id===layerId || !canViewMap(layerMap(id)))return;
    if(regions?.active() || document.querySelector('.nw-point-editor[open]')){ui.notifications.warn(tr('Завершите или закройте редактор перед сменой карты'));return;}
    await new Promise(resolve=>{el.addEventListener('close',resolve,{once:true});el.close();});
    await game.settings.set(ID,'cityLayers',{...game.settings.get(ID,'cityLayers'),[cityId]:layerId});
    await game.settings.set(ID,'activeLayer',id);
    await openAtlas();
  }
  for(const id of cityLayers(cityId)) {
    const button=document.createElement('button');button.type='button';button.dataset.layer=id;
    button.innerHTML='<span class="nw-lever-dot"><i class="fas fa-'+layerIcon(id)+'" aria-hidden="true"></i></span><span data-layer-name></span>';
    button.onclick=()=>changeLayer(id);rail.append(button);
  }
  rail.hidden=rail.childElementCount<2;
  // The cities the user may open; with a single one there is nothing to choose.
  const cityMenu=document.createElement('details');cityMenu.className='nw-city-tools';
  cityMenu.innerHTML='<summary><i class="fas fa-city" aria-hidden="true"></i><span data-city-name></span><i class="fas fa-caret-down" aria-hidden="true"></i></summary><div></div>';
  for(const id of cityIds) {
    const button=document.createElement('button');button.type='button';button.dataset.city=id;
    button.onclick=()=>{cityMenu.open=false;if(id!==cityId)changeLayer(cityTarget(id));};
    cityMenu.querySelector('div').append(button);
  }
  el.querySelector('.nw-tools').prepend(cityMenu);
  cityMenu.addEventListener('keydown',event=>{if(event.key==='Escape' && cityMenu.open){event.preventDefault();event.stopPropagation();cityMenu.open=false;cityMenu.querySelector('summary').focus({preventScroll:true});}});
  const dismissCities=event=>{if(!cityMenu.contains(event.target))cityMenu.open=false;};
  document.addEventListener('pointerdown',dismissCities,true);
  el.addEventListener('close',()=>document.removeEventListener('pointerdown',dismissCities,true),{once:true});
  const manager=document.createElement('dialog');manager.className='nw-point-editor nw-territory-manager';
  const sidebarButton=document.createElement('button');sidebarButton.dataset.sidebar='';sidebarButton.setAttribute('aria-label','Скрыть панель');sidebarButton.innerHTML='<i class="fas fa-sidebar"></i>';el.querySelector('aside').before(sidebarButton);
  const characterButton=document.createElement('button');characterButton.dataset.characters='';characterButton.title='Персонажи';characterButton.innerHTML='<i class="fas fa-users"></i>';el.querySelector('[data-settings]').before(characterButton);
  const designMenu=document.createElement('details');designMenu.className='nw-design-tools';
  designMenu.innerHTML='<summary data-design title="Выбрать дизайн" aria-label="Выбрать дизайн" aria-haspopup="menu" aria-expanded="false"><i class="fas fa-palette" aria-hidden="true"></i></summary><div role="menu" aria-label="Дизайн"><strong>Дизайн</strong><button type="button" role="menuitemradio" data-design-choice="classic"><span class="nw-design-swatch nw-design-classic" aria-hidden="true"></span><span>Классический</span><i class="fas fa-check" aria-hidden="true"></i></button><button type="button" role="menuitemradio" data-design-choice="aged"><span class="nw-design-swatch nw-design-aged" aria-hidden="true"></span><span>Старый пергамент</span><i class="fas fa-check" aria-hidden="true"></i></button></div>';
  el.querySelector('[data-settings]').after(designMenu);
  const designButton=designMenu.querySelector('[data-design]');
  const designChoices=[...designMenu.querySelectorAll('[data-design-choice]')];
  function closeDesign(){designMenu.open=false;designButton.setAttribute('aria-expanded','false');}
  function applyDesign(value) {
    const aged=value==='aged';el.dataset.design=aged?'aged':'classic';
    for(const choice of designChoices)choice.setAttribute('aria-checked',String(choice.dataset.designChoice===el.dataset.design));
  }
  applyDesign(game.settings.get(ID,'design'));
  for(const choice of designChoices)choice.onclick=async()=>{
    designChoices.forEach(button=>{button.disabled=true;});
    try {await game.settings.set(ID,'design',choice.dataset.designChoice);applyDesign(choice.dataset.designChoice);closeDesign();designButton.focus({preventScroll:true});}
    catch(error){ui.notifications.error(tr(error.message));}
    finally {designChoices.forEach(button=>{button.disabled=false;});}
  };
  designMenu.addEventListener('toggle',()=>designButton.setAttribute('aria-expanded',String(designMenu.open)));
  designMenu.addEventListener('keydown',event=>{
    if(event.key==='Escape' && designMenu.open){event.preventDefault();event.stopPropagation();closeDesign();designButton.focus({preventScroll:true});return;}
    const keys=['ArrowDown','ArrowUp','Home','End'];if(!keys.includes(event.key))return;
    event.preventDefault();event.stopPropagation();designMenu.open=true;
    const current=designChoices.indexOf(document.activeElement);
    const index=event.key==='Home'?0:event.key==='End'?designChoices.length-1:current<0?designChoices.findIndex(button=>button.getAttribute('aria-checked')==='true'):(current+(event.key==='ArrowDown'?1:-1)+designChoices.length)%designChoices.length;
    designChoices[index].focus({preventScroll:true});
  });
  designMenu.addEventListener('focusout',event=>{if(!designMenu.contains(event.relatedTarget))closeDesign();});
  const dismissDesign=event=>{if(!designMenu.contains(event.target))closeDesign();};
  document.addEventListener('pointerdown',dismissDesign,true);
  el.addEventListener('close',()=>document.removeEventListener('pointerdown',dismissDesign,true),{once:true});
  const accuracy=document.createElement('select');accuracy.dataset.positionFilter='';el.querySelector('[data-period-filter]').after(accuracy);
  const count=document.createElement('small');count.className='nw-list-count';el.querySelector('nav').before(count);
  manager.innerHTML='<h2>Территории</h2><div class="nw-territory-content"><button data-new-region>Создать территорию</button><button data-outline-selected disabled>Контур выбранной локации</button><label class="nw-check"><input data-show-regions type="checkbox" checked>Показать контуры</label><section class="nw-region-list" data-region-list></section><section data-region-editor-host></section></div>';
  Object.assign(manager.style,{inset:'auto',left:Math.max(10,window.innerWidth-450)+'px',top:'80px',margin:'0'});
  const find=selector=>el.querySelector(selector) ?? manager.querySelector(selector);
  const stage=find('.nw-stage'),viewport=find('.nw-viewport'),input=find('input[type=search]'),select=find('[data-category]'),periodFilter=find('[data-period-filter]'),img=find('img');
  viewport.tabIndex=0;
  img.src=foundry.utils.getRoute(baseMap);
  periodFilter.add(new Option('','all'));periodFilter.hidden=true;accuracy.hidden=true;
  let language=game.settings.get(ID,'language'),selectedId,placing=false,map;
  let placingCharacter,listed=[],sidebarCollapsed=game.settings.get(ID,'sidebarCollapsed');
  function sidebar(collapsed){sidebarCollapsed=collapsed;el.classList.toggle('nw-sidebar-collapsed',collapsed);sidebarButton.setAttribute('aria-expanded',String(!collapsed));sidebarButton.setAttribute('aria-label',collapsed?'Показать панель':'Скрыть панель');sidebarButton.innerHTML='<i class="fas '+(collapsed?'fa-angles-left':'fa-angles-right')+'"></i>';game.settings.set(ID,'sidebarCollapsed',collapsed).catch(error=>ui.notifications.error(tr(error.message)));}
  sidebar(sidebarCollapsed);sidebarButton.onclick=()=>sidebar(!sidebarCollapsed);
  const history=[];
  const actions=actionHistory();
  const places=()=>{
    const all=accessiblePlaces(basePlaces,baseMap),fog=playerFog(baseMap);
    return fog?all.filter(place=>canMove(place) || placeRevealed(fog,place)):all;
  };
  const commitLabelMove=(place,x,y)=>actions.perform('label',async()=>{
    if(!game.user.isGM)throw Error('Подписи перемещает только ведущий');
    const live=places().find(item=>item.id===place.id);
    if(!live?.regionLabel?.enabled)throw Error('Подпись больше недоступна');
    const before={x:live.regionLabel.x ?? live.x,y:live.regionLabel.y ?? live.y};
    if(Math.abs(before.x-x)<.00001 && Math.abs(before.y-y)<.00001)return;
    await patchPoint(live,baseMap,{regionLabel:{...copy(live.regionLabel),x,y}});
    return async()=>{
      const current=places().find(item=>item.id===place.id),label=current?.regionLabel;
      if(!label || Math.abs((label.x ?? current.x)-x)>.00001 || Math.abs((label.y ?? current.y)-y)>.00001)throw Error('Положение подписи уже изменено. Отмена этого перемещения пропущена.');
      await patchPoint(current,baseMap,{regionLabel:{...copy(label),...before}});
    };
  });
  const commitMove=(place,x,y)=>actions.perform('move',async()=>{
    const live=places().find(item=>item.id===place.id);
    if(!live)throw Error('Локация больше недоступна');
    const before={x:live.x,y:live.y};
    if(Math.abs(before.x-x)<.00001 && Math.abs(before.y-y)<.00001)return;
    await movePoint(live,baseMap,x,y);
    return async()=>{
      const current=places().find(item=>item.id===place.id);
      if(!current)throw Error('Нельзя отменить перемещение: локация больше недоступна');
      if(Math.abs(current.x-x)>.00001 || Math.abs(current.y-y)>.00001)throw Error('Положение уже изменено другим действием. Отмена этого перемещения пропущена.');
      await movePoint(current,baseMap,before.x,before.y);
    };
  });
  const districtOptions=()=>places().filter(place=>place.category==='district').map(place=>({id:place.id,name:nameFor(place,language)}));
  const tooltip=find('.nw-tooltip');
  function showTooltip(target,place) {
    const show=event=>{
      tooltip.textContent=nameFor(place,language)+(game.user.isGM?' · '+(visibility(place).level>=3?'Владение у игроков':visibility(place).open?'Доступно игрокам':'Скрыто от игроков'):'');
      tooltip.hidden=false;
      const rect=el.getBoundingClientRect();
      const box=target.getBoundingClientRect();
      const x=(event.clientX ?? box.x+box.width/2)-rect.x+12;
      const y=(event.clientY ?? box.y)-rect.y-36;
      tooltip.style.left=Math.max(8,Math.min(rect.width-tooltip.offsetWidth-8,x))+'px';
      tooltip.style.top=Math.max(8,y)+'px';
    };
    target.onpointerenter=show;target.onpointermove=show;
    target.onpointerleave=()=>{tooltip.hidden=true;};
    target.onfocus=show;target.onblur=()=>{tooltip.hidden=true;};
  }
  let stopDrawing=()=>{},stopFog=()=>{};
  let regions,measure,lastPinClick;
  el.addEventListener('pointerdown',event=>{if(!event.target.closest('.nw-pin'))lastPinClick=null;if(!event.target.closest('.nw-region-picker'))el.querySelector('.nw-region-picker')?.remove();},{capture:true});
  viewport.addEventListener('wheel',()=>el.querySelector('.nw-region-picker')?.remove(),{capture:true});
  const regionHint=document.createElement('small');regionHint.className='nw-region-hint';regionHint.textContent='Alt+щелчок или ПКМ по области — выбор перекрывающихся территорий.';manager.querySelector('[data-new-region]').after(regionHint);
  const toolPanels=[...el.querySelectorAll('.nw-tools details')];
  for(const panel of toolPanels) panel.addEventListener('toggle',()=>{
    if(panel.open) for(const other of toolPanels) if(other!==panel) other.open=false;
  });
  const editMarker=place=>pointSettings(place,baseMap).catch(error=>ui.notifications.error(tr(error.message)));
  function accessControl(node,place) {
    const status=visibility(place);
    node.dataset.access=status.access;
    node.classList.add(status.open?'fa-eye':'fa-eye-slash');
    const label={owner:'Владение у всех игроков',view:'Доступно всем игрокам',partial:'Доступно части игроков',none:'Скрыто от игроков'}[status.access];
    node.title=tr(label)+(status.names.length?' — '+status.names.join(', '):'')+'. '+tr('ПКМ: переключить общий доступ. Двойной щелчок: настроить доступ.');
    node.setAttribute('aria-label',tr(node.title));node.setAttribute('role','button');node.tabIndex=0;
    node.onclick=event=>{event.preventDefault();event.stopPropagation();};
    node.ondblclick=event=>{event.preventDefault();event.stopPropagation();locationAccess(place,baseMap);};
    node.oncontextmenu=event=>{event.preventDefault();event.stopPropagation();cycleLocationAccess(place,baseMap).catch(error=>ui.notifications.error(tr(error.message)));};
    node.onpointerdown=event=>event.stopPropagation();
    node.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();event.stopPropagation();locationAccess(place,baseMap);}};
  }
  async function openPage(page) {
    const sheet=page.parent.sheet;await sheet.render({force:true,pageId:page.id,mode:1});sheet.bringToFront();
  }
  async function openLocationJournal(place) {
    // The GM works with the journal itself; players read what the map shows them.
    if(game.user.isGM) {
      // A page deleted while the map was open comes back with the module's text.
      if(!locationPage(baseMap,place.id))await patchPoint(place,baseMap,{});
      return openPage(locationPage(baseMap,place.id));
    }
    const reader=document.createElement('dialog');reader.className='nw-point-editor nw-public-reader nw-wide-editor';
    const heading=document.createElement('h2'),body=document.createElement('div'),close=document.createElement('button');
    close.textContent=labels[language].close;close.onclick=()=>reader.close();reader.append(heading,body,close);
    const fill=()=>{
      const current=canViewMap(baseMap) && places().find(p=>p.id===place.id);if(!current){reader.close();return;}
      heading.textContent=nameFor(current,language);showText(body,current.record?textFor(current,language):proseFor(current,language),locationPage(baseMap,place.id),language);
    };
    // Access and text follow the journal while the reader stays open.
    const watched=['updateJournalEntry','deleteJournalEntry','updateJournalEntryPage','deleteJournalEntryPage'].map(hook=>[hook,Hooks.on(hook,document=>{if(isMapJournal(document.parent ?? document))fill();})]);
    reader.onclose=()=>{watched.forEach(([hook,handle])=>Hooks.off(hook,handle));reader.remove();};fill();showFloatingDialog(reader);
  }
  let listClickTimer;
  const matchesPeriod=()=>true;
  function choose(place,{center=false,reveal=false}={}) {
    clearTimeout(listClickTimer);
    if(sidebarCollapsed)sidebar(false);
    if(selectedId!==place.id) history.push({
      selectedId,query:input.value,category:select.value,period:periodFilter.value,
      view:map.snapshot(),scroll:find('aside').scrollTop
    });
    if(reveal) {
      input.value='';select.value='all';
      if(!matchesPeriod(place)) periodFilter.value='all';
    }
    selectedId=place.id;placing=false;placingCharacter=null;render();
    find('aside').scrollTop=0;
    if(center && (place.isCustom || baseMap===bundledMap)) map.centerOn(place.x,place.y);
  }
  async function removeTerritory(place) {
    const title=place.area?'Удалить территорию':'Убрать контур';
    if(await confirmUI({window:{title},content:'<p>'+title+' «'+nameFor(place,language).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'»?</p>'})) {
      if(regions.activeId()===place.id)regions.stop();
      if(place.area) await removePoint(place.id,baseMap);else await patchPoint(place,baseMap,{shape:null});
    }
  }
  function renderTerritoryList() {
    const list=find('[data-region-list]');list.replaceChildren();
    if(!game.user.isGM) return;
    const areas=places().filter(place=>place.area || place.shape?.points?.length>=3);
    if(!areas.length) {list.textContent='Территорий пока нет';return;}
    for(const place of areas) {
      const row=document.createElement('div');row.className='nw-region-row';row.dataset.regionRow=place.id;
      const chooseButton=document.createElement('button');chooseButton.dataset.selectRegion=place.id;
      chooseButton.textContent=nameFor(place,language);chooseButton.title='Открыть территорию';
      chooseButton.onclick=async()=>{if(!regions.active())choose(place,{center:true,reveal:true});else await regions.start(place,()=>choose(place,{center:true,reveal:true}));};
      const edit=document.createElement('button');edit.dataset.editRegion=place.id;edit.innerHTML='<i class="fas fa-pen"></i>';edit.title='Изменить границу';
      edit.onclick=()=>regions.start(place,()=>choose(place,{center:true,reveal:true}));
      const toggle=document.createElement('button');toggle.dataset.toggleRegion=place.id;toggle.disabled=!place.shape;
      toggle.innerHTML='<i class="fas '+(place.shape?.hidden?'fa-eye-slash':'fa-eye')+'"></i>';toggle.title=place.shape?.hidden?'Показать контур':'Скрыть контур';
      toggle.onclick=()=>patchPoint(place,baseMap,{shape:{...place.shape,hidden:!place.shape.hidden}}).catch(error=>ui.notifications.error(tr(error.message)));
      const remove=document.createElement('button');remove.dataset.removeRegion=place.id;remove.innerHTML='<i class="fas fa-trash"></i>';remove.title=place.area?'Удалить территорию':'Убрать контур';
      remove.onclick=()=>removeTerritory(place).catch(error=>ui.notifications.error(tr(error.message)));
      for(const button of [edit,toggle,remove])button.setAttribute('aria-label',button.title+' — '+nameFor(place,language));
      row.append(chooseButton,edit,toggle,remove);list.append(row);
    }
  }
  function render() {
    if(!canViewMap()) {el.close();return;}
    if(stage.dataset.gesture) return;
    const t=isRegion(cityId)?{...labels[language],...regionLabels[language]}:labels[language];
    tooltip.hidden=true;
    find('[data-settings]').hidden=!game.user.isGM;
    find('[data-add]').hidden=!game.user.isGM;
    find('.nw-drawing-tools').hidden=!game.user.isGM;find('.nw-fog-tools').hidden=!game.user.isGM;
    find('.nw-territory-tools').hidden=!game.user.isGM;
    const title=layerName(layerId,language);find('h2').textContent=title;img.alt=title;
    for(const button of rail.querySelectorAll('button')) {
      const id=button.dataset.layer,name=layerName(id,language);
      button.disabled=!canViewMap(layerMap(id));button.setAttribute('aria-pressed',String(id===layerId));
      button.querySelector('[data-layer-name]').textContent=name;button.setAttribute('aria-label',name);
      button.title=name+' · '+(layerHint(id,language) ?? title);
    }
    const openCities=cityIds.filter(id=>id===cityId || cityTarget(id)),cityHint=language==='uk'?'Вибрати мапу':'Выбрать карту';
    cityMenu.hidden=openCities.length<2;
    cityMenu.querySelector('[data-city-name]').textContent=cityName(cityId,language);
    cityMenu.querySelector('summary').title=cityHint;cityMenu.querySelector('summary').setAttribute('aria-label',cityHint+': '+cityName(cityId,language));
    for(const button of cityMenu.querySelectorAll('[data-city]')) {
      const id=button.dataset.city;button.hidden=!openCities.includes(id);
      button.textContent=cityName(id,language);button.setAttribute('aria-pressed',String(id===cityId));
    }
    find('footer small').textContent=placing ? t.place : title+' · '+cityYear(cityId)+' ЛД';
    input.placeholder=t.search;input.setAttribute('aria-label',t.search);
    for(const [selector,label] of [['[data-close]',t.close],['[data-maximize]',t.maximize],['.nw-resize',t.resize]]) find(selector).setAttribute('aria-label',label);
    el.setAttribute('aria-label',title);
    el.querySelectorAll('[data-lang]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.lang===language)));
    const category=select.value || 'all';
    const present=new Set(places().map(place=>place.category));
    select.replaceChildren(...['all',...Object.keys(icons).filter(key=>key===category || present.has(key))].map(key=>new Option(t[key],key)));
    select.value=category;select.setAttribute('aria-label',t.all);
    const period=periodFilter.value || 'all';
    periodFilter.replaceChildren(...[['all',t.periodAll],['hide',t.periodHide],['historical',t.periodHistorical]].map(([key,text])=>new Option(text,key)));
    periodFilter.value=period;periodFilter.setAttribute('aria-label',t.periodLabel);
    find('[data-back]').textContent='← '+t.back;
    find('[data-back]').disabled=!history.length;
    find('[data-add]').textContent=placing ? (language==='uk'?'Скасувати':'Отмена') : '+ '+t.add;
    find('[data-add]').setAttribute('aria-pressed',String(placing));
    viewport.classList.toggle('nw-placing',placing || Boolean(placingCharacter));
    const nav=find('nav');nav.replaceChildren();
    const selectedAccuracy='all';accuracy.replaceChildren(...[['all',language==='uk'?'Точність: усі':'Точность: все'],['confirmed',language==='uk'?'Підтверджена прив’язка':'Подтверждённая привязка'],['overview',language==='uk'?'Оглядова позначка':'Обзорная метка'],['unverified',language==='uk'?'Потребує звірки':'Требует сверки'],['custom',language==='uk'?'Власні локації':'Свои локации']].map(([key,text])=>new Option(text,key)));accuracy.value=selectedAccuracy;
    stage.querySelectorAll('.nw-pin').forEach(pin=>pin.remove());
    const query=normalize(input.value);
    const visible=places().filter(place=>matchesPeriod(place) && (selectedAccuracy==='all'||(selectedAccuracy==='custom'?place.isCustom:(place.position?.status ?? (place.isCustom?'custom':'unverified'))===selectedAccuracy)) && (category==='all'||place.category===category) &&
      [place.en ?? '',place.ru.name,place.uk.name,place.ru.services ?? '',place.uk.services ?? '',place.ru.organizations ?? '',place.uk.organizations ?? '',place.search?.ru ?? '',place.search?.uk ?? '',...place.aliases,...(place.secretAliases ?? [])].some(text=>normalize(text).includes(query)));
    const selected=visible.find(place=>place.id===selectedId);
    find('[data-outline-selected]').disabled=!selected;
    find('[data-outline-selected]').textContent=selected?'Контур — '+nameFor(selected,language):'Выберите локацию на карте';
    const fog=playerFog(baseMap),explored=fog?(x,y)=>isRevealed(fog,x,y):()=>true;
    renderTerritories(stage,find('[data-show-regions]').checked?visible:[],place=>choose(place),showTooltip,place=>captionFor(place,language),commitLabelMove,explored);
    renderCaptions(stage,layerId,language,explored);
    renderDrawings(stage,baseMap,explored);
    renderFog(stage,baseMap);
    renderCharacters(stage,baseMap,actions,explored);
    stopDrawing.refresh?.();stopFog.refresh?.();
    renderTerritoryList();
    const defaults=mapSettingsOf(baseMap);
    for(const place of visible) {
      const name=nameFor(place,language);
      if((place.keepMarker || !(place.area || place.territoryOnly || place.shape?.points?.length>=3)) && (place.isCustom || baseMap===bundledMap) && Number.isFinite(place.x) && Number.isFinite(place.y)) {
        const pin=document.createElement('button');
        pin.className='nw-pin'+(place.isCustom && !place.area?' nw-custom':'')+(place.period?.status==='historical'?' nw-historical':'');
        pin.dataset.place=place.id;
        pin.style.left=place.x+'%';pin.style.top=place.y+'%';
        const color=/^#[0-9a-f]{6}$/i.test(place.color ?? '')?place.color:defaults.color;
        pin.style.setProperty('--nw-pin-color',color);
        pin.dataset.baseSize=String(Math.max(12,Math.min(96,Number(place.size || defaults.size) || 34)));
        pin.style.setProperty('--nw-pin-size',pin.dataset.baseSize+'px');
        pin.innerHTML='<i class="fas fa-'+(icons[place.category] || icons.landmark)+'" aria-hidden="true"></i>';
        if(place.asset) {
          const asset=document.createElement('img');asset.src=foundry.utils.getRoute(place.asset);asset.alt='';asset.draggable=false;
          asset.onload=()=>pin.classList.add('nw-asset');
          asset.onerror=()=>{pin.classList.remove('nw-asset');asset.remove();};pin.append(asset);stillMarker(pin,asset,asset.src);
        }
        pin.setAttribute('aria-label',name);showTooltip(pin,place);
        if(game.user.isGM) {
          const state=visibility(place);
          const badge=document.createElement('i');badge.className='fas nw-access-icon';accessControl(badge,place);
          pin.dataset.visibility=state.open?'open':'hidden';
          pin.append(badge);
        }
        if(canMove(place)) draggablePin(pin,place,baseMap,error=>ui.notifications.error(tr(error.message)),commitMove);
        pin.setAttribute('aria-pressed',String(place.id===selectedId));
        pin.onclick=event=>{
          event.stopPropagation();
          if(canEditLocation(place) && event.detail>0 && lastPinClick?.id===place.id && performance.now()-lastPinClick.at<400 && Math.hypot(event.clientX-lastPinClick.x,event.clientY-lastPinClick.y)<6) {lastPinClick=null;editMarker(place);return;}
          lastPinClick=event.detail>0?{id:place.id,at:performance.now(),x:event.clientX,y:event.clientY}:null;choose(place);
        };
        pin.ondblclick=event=>{event.stopPropagation();if(canEditLocation(place) && !document.querySelector('.nw-settings'))editMarker(place);};
        stage.append(pin);
      }
    }
    map?.refreshPins();
    listed=visible;refreshList();
    const card=find('article');card.replaceChildren();card.hidden=!selected;card.dataset.selectedPlace=selected?.id ?? '';
    if(!selected) return;
    const heading=document.createElement('h3');heading.textContent=nameFor(selected,language);
    const summary=document.createElement('div');summary.className='nw-summary';
    // A location kept in the map journal shows its page; an untouched bundled
    // place shows the current reference text of the module.
    const saved=selected.record;
    if(saved)showText(summary,textFor(selected,language),locationPage(baseMap,selected.id),language);
    else showText(summary,proseFor(selected,language),undefined,selected.id+'/'+language);
    const button=document.createElement('button');button.textContent=t.full;
    button.onclick=()=>openLocationJournal(selected);
    button.hidden=true;heading.className='nw-location-heading';const titleButton=document.createElement('button');titleButton.dataset.openJournal='';titleButton.textContent=heading.textContent;titleButton.onclick=button.onclick;heading.replaceChildren(titleButton);card.append(heading,summary,button);
    if(game.user.isGM) {
      const state=visibility(selected);
      const access=document.createElement('i');access.className='fas nw-card-access';accessControl(access,selected);
      const settings=document.createElement('button');settings.dataset.pointSettings='';settings.innerHTML='<i class="fas fa-cog"></i>';settings.title='Настройки локации';settings.setAttribute('aria-label',settings.title);settings.onclick=()=>editMarker(selected);
      heading.append(settings,access);
    }
    else if(canEditLocation(selected)){const settings=document.createElement('button');settings.dataset.pointSettings='';settings.innerHTML='<i class="fas fa-cog"></i>';settings.title='Настройки локации';settings.onclick=()=>editMarker(selected);heading.append(settings);}

    // GM notes: a closed page of the journal, next to the page of the location.
    const [notesPage]=game.user.isGM?notesPages(baseMap,selected.id):[],guide=!game.user.isGM?'':notesPage?notesFor(saved,language):selected.isCustom?'':guideText(selected,language);
    if(guide) {
      const section=document.createElement('section'),title=document.createElement('h4'),body=document.createElement('div');section.className='nw-gm-notes'+(selected.isCustom?'':' nw-gm-reference');
      if(notesPage){const open=document.createElement('button');open.type='button';open.dataset.openNotes='';open.textContent=t.notes;open.onclick=()=>openLocationJournal(selected);title.append(open);}
      else title.textContent=t.notes;
      showText(body,guide,notesPage,selected.id+'/notes/'+language);section.append(title,body);card.insertBefore(section,button);
    }
    const allPlaces=places();
    function connections(title,targets,kind) {
      if(!targets.length) return;
      const group=document.createElement('section');group.className='nw-connections';
      group.dataset.connections=kind;
      const heading=document.createElement('h4');heading.textContent=title;group.append(heading);
      for(const target of targets) {
        const link=document.createElement('button');
        link.type='button';link.dataset.go=target.id;link.textContent=nameFor(target,language);
        link.onclick=()=>choose(target,{center:true,reveal:true});
        group.append(link);
      }
      card.append(group);
    }
    const district=allPlaces.find(place=>place.id===selected.district);
    connections(t.districtLabel,district ? [district] : [],'district');
    if(selected.district && !district && game.user.isGM) {
      const missing=document.createElement('p');missing.className='nw-district-missing';
      missing.textContent=language==='uk'?'Обраний район недоступний. Змініть його в редакторі локації.':'Выбранный район недоступен. Измените его в редакторе локации.';card.append(missing);
    }
    const related=allPlaces.filter(place=>(selected.related ?? []).includes(place.id) && place.id!==selected.district && matchesPeriod(place));
    connections(t.related,related,'related');
    if(selected.category==='district') connections(t.districtPlaces,allPlaces.filter(place=>place.district===selected.id && matchesPeriod(place)),'members');
    if(selected.isCustom && !selected.area && game.user.isGM) {
      const edit=document.createElement('button');edit.textContent=t.edit;edit.dataset.edit='';
      edit.onclick=()=>editPoint({point:selected,map:baseMap,language,categories:Object.fromEntries(Object.keys(icons).map(key=>[key,t[key]])),districts:districtOptions()});
      const remove=document.createElement('button');remove.textContent=t.remove;remove.dataset.delete='';
      remove.onclick=async()=>{
        if(await confirmUI({window:{title:t.remove},content:'<p>'+t.confirm+'</p>'})) {
          try {await removePoint(selected.id,baseMap);} catch(error) {ui.notifications.error(tr(error.message));}
        }
      };
      card.append(edit,remove);
    }

  }
  function refreshList(){
    const nav=find('nav');nav.replaceChildren();const global=Boolean(input.value.trim()),inFrame=global?listed:listed.filter(place=>inViewport(place,stage,viewport));
    for(const group of groupedPlaces(inFrame,language,isRegion(cityId))){
      const heading=document.createElement('h4');heading.className='nw-list-group';heading.dataset.listGroup=group.id;heading.textContent=group.title;nav.append(heading);
      for(const place of group.places){
      const button=document.createElement('button');button.textContent=nameFor(place,language);button.dataset.listPlace=place.id;button.setAttribute('aria-pressed',String(place.id===selectedId));
      // Keep the row in place until the browser can distinguish a double click
      // from a single click; expanding the card immediately moves its target.
      button.onclick=event=>{clearTimeout(listClickTimer);if(event.detail===0)choose(place,{center:true});else if(event.detail===1)listClickTimer=setTimeout(()=>choose(place,{center:true}),300);};
      button.ondblclick=event=>{event.preventDefault();clearTimeout(listClickTimer);choose(place,{center:true});openLocationJournal(place);};nav.append(button);
    }
    }
    if(!inFrame.length)nav.textContent=language==='uk'?'У цій області локацій немає':'В этой области локаций нет';
    count.textContent=global?(language==='uk'?'Пошук на всій мапі: ':'Поиск по всей карте: ')+inFrame.length:(language==='uk'?'У кадрі: ':'В кадре: ')+inFrame.length+' / '+listed.length;
  }
  // The list follows the visible part of the map once the movement ends.
  let listTimer=null;
  viewport.addEventListener('nw-view-change',()=>{measure?.refresh();clearTimeout(listTimer);listTimer=setTimeout(()=>{if(viewport.isConnected)refreshList();},120);});
  viewport.addEventListener('nw-redraw',render);
  el.querySelectorAll('[data-lang]').forEach(button=>button.onclick=async()=>{
    language=button.dataset.lang;render();await game.settings.set(ID,'language',language);refreshJournals();applyDesign(el.dataset.design);measure?.refresh();
  });
  select.onchange=accuracy.onchange=periodFilter.onchange=()=>{clearTimeout(listClickTimer);render();};input.oninput=()=>{clearTimeout(listClickTimer);lastPinClick=null;render();};
  find('[data-back]').onclick=()=>{
    const previous=history.pop();
    if(!previous) return;
    selectedId=previous.selectedId;placing=false;placingCharacter=null;input.value=previous.query;select.value=previous.category;periodFilter.value=previous.period;
    render();map.restore(previous.view);find('aside').scrollTop=previous.scroll;
  };
  find('[data-settings]').onclick=()=>mapSettings(baseMap,()=>places().filter(place=>(place.keepMarker || !(place.area || place.territoryOnly || place.shape?.points?.length>=3)) && (place.isCustom || baseMap===bundledMap) && Number.isFinite(place.x) && Number.isFinite(place.y))).catch(error=>ui.notifications.error(tr(error.message)));
  characterButton.onclick=()=>characterTools(baseMap,actorId=>{stopDrawing();stopFog();measure.stop();regions.stop();placing=false;placingCharacter=null;placingCharacter=actorId;viewport.classList.add('nw-placing');find('footer small').textContent=language==='uk'?'Клацніть на мапі, щоб поставити персонажа':'Щёлкните по карте, чтобы поставить персонажа';},record=>{map.centerOn(record.x,record.y);const token=stage.querySelector('[data-character="'+record.actorId+'"]');token?.focus({preventScroll:true});token?.animate([{outline:'4px solid #248fc7'},{outline:'0px solid transparent'}],{duration:1500});});
  find('[data-add]').onclick=()=>{stopDrawing();stopFog();measure.stop();regions.stop();placing=!placing;render();};
  find('[data-territories]').onclick=()=>{
    if(!game.user.isGM)return;
    // Keep the toolbar reachable: open under the header, unless already moved.
    if(!manager.dataset.floatingReady){const header=el.querySelector('header').getBoundingClientRect();manager.style.top=Math.max(0,Math.min(window.innerHeight-200,header.bottom+4))+'px';manager.style.left=Math.max(10,Math.min(window.innerWidth,header.right)-450)+'px';}
    showFloatingDialog(manager);
  };
  find('[data-new-region]').onclick=()=>regions.create();
  find('[data-outline-selected]').onclick=()=>{const place=places().find(p=>p.id===selectedId);if(place)regions.start(place);};
  find('[data-show-regions]').onchange=render;
  stage.onclick=event=>{
    if(placingCharacter && !event.target.closest('button')){const [x,y]=map.point(event.clientX,event.clientY);if(x>=0&&x<=100&&y>=0&&y<=100){const id=placingCharacter;placingCharacter=null;viewport.classList.remove('nw-placing');changeCharacter(baseMap,'place',id,x,y).catch(error=>ui.notifications.error(tr(error.message)));}return;}
    if(!placing || event.target.closest('button')) return;
    const [x,y]=map.point(event.clientX,event.clientY);
    if(x<0 || y<0 || x>100 || y>100) return;
    placing=false;render();
    editPoint({map:baseMap,x,y,language,categories:Object.fromEntries(Object.keys(icons).map(key=>[key,labels[language][key]])),districts:districtOptions()});
  };
  el.querySelectorAll('[data-zoom]').forEach(button=>button.onclick=()=>map.zoomBy(Number(button.dataset.zoom)*.5));
  find('[data-close]').onclick=()=>el.close();
  // The key that opens the map also closes it. Keys pressed in the window do not
  // reach Foundry, so the assigned key is compared here.
  el.addEventListener('nw-toggle',()=>{
    if([...document.querySelectorAll('.nw-point-editor[open]')].some(dialog=>dialog!==manager) || regions?.active()){ui.notifications.warn(tr('Сначала завершите или закройте открытый редактор'));return;}
    el.close();
  });
  el.onkeydown=event=>{
    event.stopPropagation();
    if(isOpenKey(event) && !event.target.closest(TYPING)){event.preventDefault();if(!event.repeat)el.dispatchEvent(new CustomEvent('nw-toggle'));return;}
    if((event.ctrlKey || event.metaKey) && (event.code==='KeyZ' || event.key.toLowerCase()==='z') && !event.target.closest('input,textarea,select,[contenteditable=true]')) {
      event.preventDefault();
      if(regions.active()) regions.undo();else actions.undo().catch(error=>ui.notifications.error(tr(error.message)));
    }
    if(event.key==='Escape') {
      event.preventDefault();
      if(regions.active())regions.stop();else if(measure.active())measure.stop();else if(stopDrawing.active?.())stopDrawing();else if(stopFog.active?.())stopFog();else if(placing || placingCharacter) {placing=false;placingCharacter=null;render();} else el.close();
    }
  };
  // Rebuilding every pin is expensive: react only to documents shown on the map
  // and merge bursts of changes into one redraw.
  let redraw;
  const refresh=()=>{redraw ??= setTimeout(()=>{redraw=null;if(el.isConnected)render();},0);};
  const onMap=actor=>Boolean(mapSettingsOf(baseMap).characters?.[actor.id]);
  const isThisMap=journal=>isMapJournal(journal) && journal.flags[ID].map.image===baseMap;
  const watched={
    // The very first save creates a setting; later saves update it.
    createSetting:setting=>setting.key.startsWith(ID+'.'),updateSetting:setting=>setting.key.startsWith(ID+'.'),
    updateActor:(actor,changes)=>onMap(actor) && ['name','img','prototypeToken','ownership'].some(key=>key in changes),
    createActor:onMap,deleteActor:onMap,
    // Access to the other maps enables their layer buttons.
    createJournalEntry:isMapJournal,updateJournalEntry:isMapJournal,deleteJournalEntry:isMapJournal
  };
  for(const action of ['create','update','delete'])watched[action+'JournalEntryPage']=page=>isThisMap(page.parent);
  const hooks=Object.entries(watched).map(([hook,relevant])=>[hook,Hooks.on(hook,(...args)=>{if(relevant(...args))refresh();})]);
  render();document.body.append(el);watchUI(el,()=>language);atlas=el;el.show();
  const cleanupWindow=configureWindow(el,game.settings.get(ID,'window'),rect=>{
    game.settings.set(ID,'window',rect).catch(error=>ui.notifications.error(tr(error.message)));
  });
  map=configureMap(viewport,stage,img,find('footer output'),layerId==='city'?game.settings.get(ID,'view'):game.settings.get(ID,'layerViews')[layerId]);
  regions=regionEditor(el,stage,viewport,baseMap,()=>map,()=>{stopDrawing();stopFog();measure.stop();placing=false;placingCharacter=null;},manager);
  manager.addEventListener('close',()=>regions.stop());
  manager.addEventListener('keydown',event=>{
    if((event.ctrlKey || event.metaKey) && event.code==='KeyZ' && !event.target.closest('input,textarea,select') && regions.active()) {event.preventDefault();regions.undo();}
  });
  viewport.addEventListener('contextmenu',event=>{event.preventDefault();event.stopPropagation();if(!event.target.closest('[data-zone],.nw-pin,.nw-region-label,.nw-character,.nw-vertex,.nw-midpoint') && !regions.active()){clearTimeout(listClickTimer);selectedId=undefined;lastPinClick=null;render();}});
  measure=ruler(el,stage,viewport,img,baseMap,()=>map,()=>{stopDrawing();stopFog();regions.stop();placing=false;placingCharacter=null;render();});
  if(game.user.isGM) {
    stopDrawing=drawingTools(stage,viewport,baseMap,()=>map,find('.nw-drawing-tools'),actions);
    stopDrawing.refresh();
    stopFog=fogTools(stage,viewport,baseMap,()=>map,find('.nw-fog-tools'),actions,()=>{stopDrawing();measure.stop();regions.stop();placing=false;placingCharacter=null;render();});
    stopFog.refresh();
    find('[data-draw]').addEventListener('click',()=>{stopFog();measure.stop();regions.stop();placing=false;placingCharacter=null;render();});
  }
  el.onclose=()=>{
    clearTimeout(listClickTimer);clearTimeout(redraw);
    (layerId==='city'?game.settings.set(ID,'view',map.snapshot()):game.settings.set(ID,'layerViews',{...game.settings.get(ID,'layerViews'),[layerId]:map.snapshot()})).catch(error=>ui.notifications.error(tr(error.message)));
    game.settings.set(ID,'periodFilter',periodFilter.value).catch(error=>ui.notifications.error(tr(error.message)));
    stopDrawing();stopFog();regions.stop();measure.destroy();manager.close();manager.remove();map.destroy();cleanupWindow();
    hooks.forEach(([hook,handle])=>Hooks.off(hook,handle));
    el.remove();atlas=null;
  };
  // Typing goes to the search only after a click on it.
  viewport.focus({preventScroll:true});
  unrollAtlas(el);
}
Hooks.once('init',()=>{
  migrateClient();
  registerState();
  registerCharacters();
  registerJournalView();
  for(const [key,type,value] of [['activeLayer',String,'city'],['layerViews',Object,{}],['cityLayers',Object,{}],['language',String,'ru'],['design',String,'classic'],['window',Object,{}],['view',Object,{}],['sidebarCollapsed',Boolean,false],['rulerPreferences',Object,{}]]) {
    game.settings.register(ID,key,{scope:'client',config:false,type,default:value});
  }
  game.keybindings.register(ID,'openAtlas',{
    name:tr('GEM — Maps: открыть или закрыть карту'),
    hint:tr('Открыть карту, повторно — закрыть. Клавишу можно изменить здесь.'),
    editable:[{key:'KeyM'}],
    restricted:false,
    repeat:false,
    // Other modules use M too (Hover Distance moves a token): the first action
    // that accepts the key keeps it. Without access to a map M stays theirs.
    precedence:CONST.KEYBINDING_PRECEDENCE.PRIORITY,
    onDown:context=>{
      if(context.event?.target?.closest?.(TYPING)) return false;
      if(atlas?.isConnected && atlas.open){atlas.dispatchEvent(new CustomEvent('nw-toggle'));return true;}
      if(!layerIds.some(id=>canViewMap(layerMap(id)))) return false;
      openAtlas();
      return true;
    }
  });

  game.settings.register(ID,'periodFilter',{scope:'client',config:false,type:String,default:'all'});
  game.settings.register(ID,'controlIds',{scope:'world',config:false,type:Object,default:{}});
  for(const [key,name]of [['evernightMap','Карта Эвернайта'],['undergroundMap','Карта подземелий'],['baldursGateMap','Карта Врат Балдура'],['everlundMap','Карта Эверлунда'],['highForestMap','Карта Высокого леса']])game.settings.register(ID,key,{name:tr(name),hint:tr('Выберите файл в данных Foundry.'),scope:'world',config:true,type:String,filePicker:'image',default:''});
  game.settings.register(ID,'baseMap',{name:tr('Официальная карта Невервинтера'),hint:tr('Выберите файл в данных Foundry.'),scope:'world',config:true,type:String,filePicker:'image',default:''});
});
Hooks.once('ready',()=>{
  const primary=primaryGM()?.id===game.user.id;
  migrated=migrateWorld(primary).then(()=>primary?migrateStorage():0).then(async created=>{
    if(created)ui.notifications.info(tr('GEM — Maps: карты перенесены в журналы. Прежние записи сохранены.'));
    if(primary)await collectJournals().catch(error=>console.error(ID,error));
    // Failing to refresh texts must not keep the map closed.
    const refreshed=primary?await syncReferenceTexts().catch(error=>{console.error(ID,error);return 0;}):0;
    if(refreshed)ui.notifications.info(tr('GEM — Maps: тексты локаций обновлены из новой версии модуля. Тексты, изменённые в мире, сохранены.'));
    return true;
  }).catch(error=>{console.error(ID,error);ui.notifications.error('GEM — Maps: '+error.message);return false;});
});
const launchRoots=new Set();
function launchButton(element) {
  element.querySelector('.nw-launch-row')?.remove();
  if(!layerIds.some(id=>canViewMap(layerMap(id)))) return;
  const button=document.createElement('button');
  button.type='button';button.className='nw-launch';
  button.innerHTML='<i class="fas fa-map"></i> GEM — Maps';
  button.onclick=openAtlas;
  // A row of its own under the native buttons keeps their size and margins.
  const row=document.createElement('div');row.className='header-actions action-buttons flexrow nw-launch-row';row.append(button);
  const actions=element.querySelector('.directory-header .header-actions');
  if(actions)actions.after(row);else (element.querySelector('.directory-header') || element).prepend(row);
}
// Foundry shows the scenes only to the GM; players find the button in the journals.
for(const [hook,forGM] of [['renderSceneDirectory',true],['renderJournalDirectory',false]])Hooks.on(hook,(app,element)=>{
  if(game.user.isGM===forGM){launchRoots.add(element);launchButton(element);}
});
// The button follows access to the maps, which live in journals and settings.
function refreshLaunchButtons() {
  for(const element of launchRoots) {
    if(element.isConnected) launchButton(element);else launchRoots.delete(element);
  }
}
for(const hook of ['createSetting','updateSetting'])Hooks.on(hook,setting=>{if(setting.key.startsWith(ID+'.'))refreshLaunchButtons();});
for(const hook of ['createJournalEntry','updateJournalEntry','deleteJournalEntry'])Hooks.on(hook,journal=>{if(isMapJournal(journal))refreshLaunchButtons();});
