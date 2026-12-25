// Names written on the map itself: streets, bridges, gates and road signs. They
// have no card and take no clicks. A caption is [ru, uk, x, y, angle, size]: the
// middle in percent of the sheet, the turn in degrees, the letter size in percent
// of the sheet width, so the names grow with the map like painted ones.
const STREET=.95,PLACE=1.1;
const captions={everlund:[
  ['улица Алустриэль','вулиця Алустріель',56.4,27.7,-76,STREET],
  ['Дозорная улица','Дозорна вулиця',44.7,29.9,-26,STREET],
  ['улица Луносвета','вулиця Срібного Місяця',37.8,38.3,44.5,STREET],
  ['Башенная улица','Баштова вулиця',48.9,41.5,73,STREET],
  ['Чистая','Чиста',62.3,34.7,23,STREET],
  ['Мостовая','Мостова',61.3,46.2,-36,STREET],
  ['Рыночная','Ринкова',63.8,51.8,-38.5,STREET],
  ['набережная Раувина','набережна Раувіну',39.7,50.9,32,STREET],
  ['улица Павшего гиганта','вулиця Полеглого велетня',40,59.1,28.5,STREET],
  ['улица Тружеников','вулиця Трударів',35.4,65.5,0,STREET],
  ['Эвервей','Евервей',50.4,66.5,-83,STREET],
  ['улица Справедливости','вулиця Справедливості',75.1,55.2,-65.6,STREET],
  ['Верхняя улица','Верхня вулиця',82.1,36.5,-26.6,STREET],
  ['Рыцарский мост','Лицарський міст',57.2,58.6,0,PLACE],
  ['Дварфийский мост','Дварфійський міст',70.4,45.4,0,PLACE],
  ['Горные врата','Гірська брама',58.9,12.6,0,PLACE],
  ['Врата Луносвета','Брама Срібного Місяця',28.5,24.8,0,PLACE],
  ['Верхние врата','Верхня брама',92.6,29.9,0,PLACE],
  ['Нижние врата','Нижня брама',18.4,57.7,0,PLACE],
  ['Мостовые врата','Мостова брама',50.8,75.6,0,PLACE],
  ['Вниз по течению:\nпороги Шагающего\nВеликана','Униз за течією:\nпороги Крокуючого\nВелетня',8.2,36,0,STREET],
  ['Вверх по течению:\nСандабар, около 274 км','Угору за течією:\nСандабар, близько 274 км',90.4,21.6,0,STREET]
]};
export const captionsOf=layer=>captions[layer] ?? [];
// Players get only the names of what they have explored.
export function renderCaptions(stage,layer,language,explored=()=>true) {
  stage.querySelector('.nw-captions')?.remove();
  const box=document.createElement('div');box.className='nw-captions';box.dataset.noTranslate='';
  for(const [ru,uk,x,y,angle,size] of captionsOf(layer)) {
    if(!explored(x,y))continue;
    const caption=document.createElement('span');caption.textContent=language==='uk'?uk:ru;
    Object.assign(caption.style,{left:x+'%',top:y+'%',fontSize:'max(9px,'+size+'cqw)',transform:'translate(-50%,-50%) rotate('+angle+'deg)'});
    box.append(caption);
  }
  // Labels of places share the level and stay on top.
  if(box.childElementCount)stage.prepend(box);
}
