'use strict';
const $=id=>document.getElementById(id),KEY='solaria-tien-ich-cdt-p23-v2';
const mobile=()=>matchMedia('(max-width:820px)').matches;
document.body.classList.toggle('embedded',new URLSearchParams(location.search).get('embed')==='1');
let K,DATA,PHOTOS,ITEMS=[],selected=null,hovered=null,cardId=null,cardLocked=false,edit=false,pendingId=null,mapView=null,hideTimer=0,frame=0,hopTimer=0;
let mapPortrait=null;
const portraitMap=()=>matchMedia('(max-width:700px) and (orientation:portrait)').matches;
function orientMap(force=false){
  if(!K||K.get('xml.scene')!=='mat_bang')return;
  const portrait=portraitMap();if(!force&&portrait===mapPortrait)return;
  mapPortrait=portrait;K.set('view.camroll',portrait?90:0);
  K.set('control.usercontrol',portrait?'off':'all');K.set('view.limitview',portrait?'off':'fullrange');
  const ratio=$('pano').clientWidth/$('pano').clientHeight;
  const f=portrait?Math.min(1,Math.max(.5625,ratio)*1.03):mobile()?Math.min(1,.5625*ratio):1;
  K.call('lookat(0,0,'+f+');updatescreen();');
}
const find=id=>ITEMS.find(p=>p.key===String(id));
const hsName=p=>p.scene?'poi_'+p.id:'photo_'+p.id;
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
function status(text){$('notice').textContent=text;$('notice').hidden=!!window.loadedScene&&!edit;}
function setList(open,focus=false){
  if(mobile()){
    document.body.classList.toggle('list-open',open);$('drawerShade').hidden=!open;
    $('side').inert=!open;$('listToggle').setAttribute('aria-expanded',String(open));
    if(open){hideInfo();if(focus)$('search').focus();}else if(focus)$('listToggle').focus();
  }else{document.body.classList.toggle('list-closed',!open);$('side').inert=!open;$('listToggle').setAttribute('aria-expanded',String(open));}
}
function renderList(){
  const query=normalize($('search').value.trim());let count=0;$('list').replaceChildren();
  for(const category of ['ngoai-troi','trong-nha']){
    const rows=ITEMS.filter(p=>p.category===category&&normalize(p.name+' '+(p.scene==='be_boi'?'ho boi':'' )).includes(query));
    if(!rows.length)continue;count+=rows.length;
    const h=document.createElement('h2');h.className='group-title';h.textContent=category==='ngoai-troi'?'Ngoài trời':'Trong nhà';$('list').append(h);
    rows.forEach(p=>{
      const b=document.createElement('button');b.className='amenity';b.dataset.id=p.key;
      const icon=document.createElement('img');icon.src='icons-lucide/markers/'+p.key+'.svg';icon.alt='';
      const n=document.createElement('span');n.className='name';n.textContent=p.name;b.append(icon,n);
      if(p.scene){const badge=document.createElement('span');badge.className='media';badge.textContent='360°';b.append(badge);}
      b.onclick=()=>selectAmenity(p.key,true);$('list').append(b);
    });
  }
  $('empty').hidden=count>0;highlight();
}
function highlight(){document.querySelectorAll('.amenity').forEach(b=>{const on=b.dataset.id===selected;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});}
function pinPosition(p){
  if(!K||K.get('xml.scene')!=='mat_bang')return null;
  const h=K.get('hotspot['+hsName(p)+']');if(!h)return null;
  // Compute from the current camera: pr16 spheretoscreen can retain an older
  // frame after lookat/resize, until a finger moves the panorama again.
  const r=$('pano').getBoundingClientRect(),rad=Math.PI/180;
  const a=Number(h.ath)*rad,v=Number(h.atv)*rad,ah=Number(K.get('view.hlookat'))*rad,av=Number(K.get('view.vlookat'))*rad;
  const x=Math.sin(a)*Math.cos(v),y=Math.sin(v),z=Math.cos(a)*Math.cos(v),forward=x*Math.sin(ah)+z*Math.cos(ah);
  const depth=forward*Math.cos(av)+y*Math.sin(av);if(depth<=0)return null;
  const f=r.width/2/Math.tan(Number(K.get('view.fov'))*rad/2),scale=r.width/Number(K.get('stagewidth')||r.width);
  const dx=f*(x*Math.cos(ah)-z*Math.sin(ah))/depth,dy=f*(y*Math.cos(av)-forward*Math.sin(av))/depth,roll=Number(K.get('view.camroll')||0)*rad;
  return {x:r.width/2+dx*Math.cos(roll)+dy*Math.sin(roll),y:r.height/2-dx*Math.sin(roll)+dy*Math.cos(roll)+(Number(h.oy)||0)*scale,width:r.width,height:r.height,pinHeight:44*Number(h.scale)*scale};
}
function placeInfo(){
  const p=find(cardId);if(!p||K?.get('xml.scene')!=='mat_bang')return;
  const pos=pinPosition(p),card=$('infoCard');
  if(!pos||pos.x<0||pos.x>pos.width||pos.y<0||pos.y>pos.height){card.hidden=true;return;}
  if(mobile()&&document.body.classList.contains('list-open')){card.hidden=true;return;}
  card.hidden=false;const w=card.offsetWidth,h=card.offsetHeight;
  let x=pos.x+pos.pinHeight*.45+10;
  if(x+w>pos.width-10)x=pos.x-pos.pinHeight*.45-w-10;
  let y=pos.y-pos.pinHeight*.65-h*.5;
  card.style.left=Math.max(10,Math.min(x,pos.width-w-10))+'px';
  card.style.top=Math.max(10,Math.min(y,pos.height-h-12))+'px';
  card.dataset.anchorX=pos.x.toFixed(2);card.dataset.anchorY=pos.y.toFixed(2);
}
function showInfo(id,locked=false){
  const p=find(id);if(!p||edit)return;clearTimeout(hideTimer);cardId=p.key;cardLocked=locked;
  $('infoName').textContent=p.name;$('infoIcon').src='icons-lucide/markers/'+p.key+'-active.svg';
  $('infoImage').hidden=!p.image;if(p.image){$('infoImage').src=p.image;$('infoImage').alt=p.name+' — ảnh minh họa';}
  $('infoNote').textContent=p.scene?(p.scene==='vinh_harbor'?'Khu vực Vịnh Harbour. Cảnh 360 nhìn từ ban công.':'Khám phá không gian qua phối cảnh 360° của chủ đầu tư.'):(p.location+'.');
  $('infoAction').hidden=!p.scene;
  $('infoAction').textContent=p.scene?'Khám phá 360°':'';
  $('infoAction').onclick=p.scene?()=>enterScene(p):null;placeInfo();
}
function hideInfo(){clearTimeout(hideTimer);cardId=null;cardLocked=false;hovered=null;$('infoCard').hidden=true;syncSelection();viewChanged();}
function pinOver(id){if(matchMedia('(hover:none)').matches||performance.now()<mapDragUntil)return;if(!cardLocked&&!edit){hovered=String(id);showInfo(id,false);syncSelection();viewChanged();}}
function pinOut(){if(!cardLocked)hideTimer=setTimeout(hideInfo,180);}
function selectAmenity(id,fromList=false){
  if(!fromList&&performance.now()<mapDragUntil)return;
  const p=find(id);if(!p||!K)return;selected=p.key;highlight();
  if(mobile())setList(false);
  if(edit){if(!p.scene){status('Chế độ chỉnh vị trí dành cho 8 điểm 360.');return;}status('Chạm mặt bằng để đặt lại '+p.name);return;}
  if(K.get('xml.scene')!=='mat_bang'){pendingId=p.key;backToMap();return;}
  const pos=pinPosition(p);
  if(fromList&&pos&&(pos.x<45||pos.x>pos.width-45||pos.y<65||pos.y>pos.height-60))K.call('lookat('+(p.x/100-.5)+','+((p.y/100-.5)*.5625)+','+K.get('view.fov')+');');
  showInfo(p.key,true);syncSelection();hopPin(p);K.call('updatescreen();');viewChanged();
}
function syncSelection(){
  ITEMS.forEach(p=>{const hs=K?.get('hotspot['+hsName(p)+']');if(hs){const active=p.key===selected||p.key===hovered;hs.url='icons-lucide/markers/'+p.key+(active?'-active':'')+'.svg';hs.zorder=active?30:10;}});
}
function hopPin(p){
  clearInterval(hopTimer);ITEMS.forEach(q=>{const h=K.get('hotspot['+hsName(q)+']');if(h)h.oy=0;});
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  const start=performance.now(),h=K.get('hotspot['+hsName(p)+']');if(!h)return;
  hopTimer=setInterval(()=>{const t=Math.min(1,(performance.now()-start)/800);h.oy=-12*Math.abs(Math.sin(t*Math.PI*2))*(1-t);placeInfo();if(t===1){clearInterval(hopTimer);hopTimer=0;}},16);
}
function installPins(){
  if(!K||K.get('xml.scene')!=='mat_bang')return;
  ITEMS.forEach(p=>{
    const name=hsName(p);let h=K.get('hotspot['+name+']');if(!h){K.call('addhotspot('+name+');');h=K.get('hotspot['+name+']');}
    h.ath=p.x/100-.5;h.atv=(p.y/100-.5)*.5625;h.edge='center';h.distorted=false;h.zoom=false;h.keep=false;h.handcursor=true;h.visible=true;h.oy=0;
    h.onclick=()=>selectAmenity(p.key);h.onover=()=>pinOver(p.key);h.onout=pinOut;
  });syncSelection();K.call('updatescreen();');viewChanged();
}
function viewChanged(){
  if(frame)return;frame=requestAnimationFrame(()=>{frame=0;if(!K||K.get('xml.scene')!=='mat_bang')return;
    const width=$('pano').clientWidth,fov=Number(K.get('view.fov'))||1;
    const size=Math.max(18,Math.min(48,.025*width/fov));
    ITEMS.forEach(p=>{const h=K.get('hotspot['+hsName(p)+']');if(h){h.scale=size/44*(p.key===selected||p.key===hovered?1.15:1);h.rotate=Number(K.get('view.camroll')||0);}});placeInfo();
  });
}
function sceneChanged(){
  if(!K)return;const map=K.get('xml.scene')==='mat_bang';$('back').hidden=map;
  $('edit').hidden=!map||!new URLSearchParams(location.search).has('tool');
  $('source').textContent=map?'Phối cảnh minh họa của chủ đầu tư':'Phối cảnh 360° minh họa của chủ đầu tư';
  if(!map){K.set('control.usercontrol','all');K.set('view.camroll',0);hideInfo();status(find(selected)?.name||'Khám phá 360°');}
}
function sceneLoaded(){
  if(!K)return;window.loadedScene=K.get('xml.scene');sceneChanged();
  if(window.loadedScene==='mat_bang'){
    installPins();
    orientMap(true);
    if(mapView&&mapView.portrait===portraitMap())K.call('lookat('+mapView.h+','+mapView.v+','+mapView.f+');');
    status('Rê hoặc chạm ghim để xem · Kéo để di chuyển, cuộn/chụm để phóng to.');
    if(pendingId){const id=pendingId;pendingId=null;selectAmenity(id,true);}
  }
  K.call('updatescreen();');viewChanged();
}
function enterScene(p){
  if(!K||!p.scene)return;selected=p.key;highlight();
  mapView={h:K.get('view.hlookat'),v:K.get('view.vlookat'),f:K.get('view.fov'),portrait:portraitMap()};hideInfo();K.call('set(control.usercontrol,all);set(view.camroll,0);loadscene('+p.scene+',null,MERGE,BLEND(0.3));');
}
function backToMap(){if(K&&K.get('xml.scene')!=='mat_bang')K.call('loadscene(mat_bang,null,MERGE,BLEND(0.3));');}
function openPoint(id){selectAmenity(id);}
function mapClicked(){
  if(performance.now()<mapDragUntil)return;
  if(!edit||!selected||K.get('xml.scene')!=='mat_bang')return;const p=find(selected);if(!p?.scene)return;
  const pos=K.screentosphere(Number(K.get('mouse.x')),Number(K.get('mouse.y'))),x=(pos.x+.5)*100,y=(pos.y/.5625+.5)*100;
  if(x<0||x>100||y<0||y>100)return;
  const value={x:+x.toFixed(3),y:+y.toFixed(3),provisional:false,note:'Vị trí được chỉnh trên bản nháp của trình duyệt này.'};
  Object.assign(p,value);Object.assign(DATA.items.find(q=>String(q.id)===selected),value);
  try{localStorage.setItem(KEY,JSON.stringify(DATA.items));$('saved').textContent='Đã lưu nháp trên trình duyệt này.';}catch{$('saved').textContent='Không lưu được nháp. Hãy tải JSON trước khi đóng trang.';}
  installPins();
}
$('search').oninput=renderList;
$('listToggle').onclick=()=>setList(mobile()?!document.body.classList.contains('list-open'):document.body.classList.contains('list-closed'),true);
$('closeList').onclick=()=>setList(false,true);$('drawerShade').onclick=()=>setList(false,true);
$('infoCard').onpointerenter=()=>clearTimeout(hideTimer);$('infoCard').onpointerleave=pinOut;
$('closeInfo').onclick=hideInfo;$('infoImage').onload=placeInfo;
$('infoImage').onerror=()=>{$('infoImage').hidden=true;placeInfo();};
// pr16 drag controls do not account for camroll. On the vertical flat map,
// translate screen-space fingers to the map axes; the 360 scenes stay native.
const mapFingers=new Map();let mapGesture=null,mapDragUntil=0;
const verticalControl=()=>K&&K.get('xml.scene')==='mat_bang'&&portraitMap();
function fingerCenter(){const a=[...mapFingers.values()],r=$('pano').getBoundingClientRect();return {x:a.reduce((s,p)=>s+p.x,0)/a.length-r.left,y:a.reduce((s,p)=>s+p.y,0)/a.length-r.top,d:a.length>1?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0};}
function startMapGesture(){if(!mapFingers.size){mapGesture=null;return;}const c=fingerCenter();mapGesture={...c,h:Number(K.get('view.hlookat')),v:Number(K.get('view.vlookat')),f:Number(K.get('view.fov'))};}
$('pano').addEventListener('pointerdown',e=>{if(!verticalControl()||e.button!==0)return;mapFingers.set(e.pointerId,{x:e.clientX,y:e.clientY});startMapGesture();if(mapFingers.size>1)mapDragUntil=performance.now()+400;},true);
addEventListener('pointermove',e=>{
  if(!mapFingers.has(e.pointerId)||!verticalControl()||!mapGesture)return;
  mapFingers.set(e.pointerId,{x:e.clientX,y:e.clientY});const c=fingerCenter(),g=mapGesture;
  if(Math.hypot(c.x-g.x,c.y-g.y)>5||Math.abs(c.d-g.d)>5)mapDragUntil=performance.now()+400;
  if(performance.now()>=mapDragUntil)return;
  const w=$('pano').clientWidth,h=$('pano').clientHeight,f=Math.max(.12,Math.min(1,g.d&&c.d?g.f*g.d/c.d:g.f));
  const ath=g.h-(g.y-h/2)*g.f/w+(c.y-h/2)*f/w,atv=g.v+(g.x-w/2)*g.f/w-(c.x-w/2)*f/w;
  const hx=Math.max(0,.5-f*h/w/2),vy=Math.max(0,.28125-f/2);
  K.set('view.fov',f);K.set('view.hlookat',Math.max(-hx,Math.min(hx,ath)));K.set('view.vlookat',Math.max(-vy,Math.min(vy,atv)));K.call('updatescreen();');viewChanged();
},true);
for(const event of ['pointerup','pointercancel'])addEventListener(event,e=>{if(!mapFingers.delete(e.pointerId))return;if(K)startMapGesture();},true);
$('back').onclick=backToMap;
function updateFullscreen(){const on=!!document.fullscreenElement||document.body.classList.contains('immersive');$('fullscreen').setAttribute('aria-pressed',String(on));$('fullscreen').setAttribute('aria-label',on?'Thoát toàn màn hình':'Toàn màn hình');$('fullscreen').title=on?'Thoát toàn màn hình':'Toàn màn hình';$('expandIcon').hidden=on;$('collapseIcon').hidden=!on;viewChanged();}
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.body.classList.contains('immersive'))document.body.classList.remove('immersive');else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else document.body.classList.add('immersive');}catch{document.body.classList.toggle('immersive');}updateFullscreen();};
document.addEventListener('fullscreenchange',updateFullscreen);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(document.body.classList.contains('immersive')){document.body.classList.remove('immersive');updateFullscreen();}else if(document.body.classList.contains('list-open'))setList(false,true);else if(cardId)hideInfo();else backToMap();});
$('edit').onclick=()=>{edit=!edit;hideInfo();$('edit').textContent=edit?'Xong chỉnh':'Chỉnh vị trí';$('editTools').hidden=!edit;status(edit?'Chọn một điểm 360 rồi chạm vị trí mới trên mặt bằng.':'Rê hoặc chạm ghim để xem tiện ích.');};
$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(DATA,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='solaria-8-tien-ich.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
new ResizeObserver(()=>{orientMap();if(K)K.call('updatescreen();');viewChanged();}).observe($('stage'));
matchMedia('(max-width:820px)').addEventListener('change',()=>{document.body.classList.remove('list-open','list-closed');$('drawerShade').hidden=true;setList(!mobile());viewChanged();});
let swipeY=null;$('sideTop').addEventListener('pointerdown',e=>{if(e.target.closest('input,button'))return;swipeY=e.clientY;});$('sideTop').addEventListener('pointerup',e=>{if(swipeY!==null&&e.clientY-swipeY>44)setList(false,true);swipeY=null;});
async function init(){
  const read=async file=>{const r=await fetch(file+'?v=pgbl-ux');if(!r.ok)throw Error(file);return r.json();};
  [DATA,PHOTOS]=await Promise.all([read('diem.json'),read('hinh-anh.json')]);
  try{const saved=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(saved)&&saved.length===8)DATA.items.forEach(p=>{const q=saved.find(q=>q.id===p.id);if(q&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&q.x>=0&&q.x<=100&&q.y>=0&&q.y<=100)Object.assign(p,{x:q.x,y:q.y,provisional:q.provisional,note:q.note});});}catch{}
  ITEMS=[...DATA.items.map(p=>({...p,key:String(p.id),category:p.id>=7?'trong-nha':'ngoai-troi'})),...PHOTOS.items.map(p=>({...p,key:p.id}))];
  renderList();setList(!mobile());
  embedpano({xml:'tour.xml?v=pgbl-ux',target:'pano',html5:'only',mobilescale:1.0,wmode:'transparent',bgcolor:'#ffffff',onready:k=>{K=k;window.K=k;K.set('events.onviewchange','js(viewChanged());');setTimeout(()=>{if(K.get('xml.scene')==='mat_bang')installPins();},100);}});
}
init().catch(()=>status('Chưa tải được tiện ích. Vui lòng tải lại trang.'));
