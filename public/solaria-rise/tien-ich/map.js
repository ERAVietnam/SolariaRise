'use strict';
const $=id=>document.getElementById(id), KEY='solaria-tien-ich-cdt-p23-v2';
let K, DATA, selected=null, edit=false;
function status(text){$('notice').textContent=text;}
function sceneLoaded(){if(K)window.loadedScene=K.get('xml.scene');}
function point(id){return DATA.items.find(p=>p.id===Number(id));}
function render(){
  $('list').replaceChildren();$('miniPins').replaceChildren();
  DATA.items.forEach(p=>{
    const b=document.createElement('button');b.className='item';b.dataset.id=p.id;b.dataset.provisional=p.provisional;
    const num=document.createElement('span');num.className='num';num.textContent=p.id;
    const label=document.createElement('span');label.textContent=p.name;
    if(p.provisional){const sub=document.createElement('small');sub.textContent='Vị trí tạm đặt';label.append(sub);}
    b.append(num,label);b.onclick=()=>openPoint(p.id);$('list').append(b);
    const m=document.createElement('button');m.className='mp';m.textContent=p.id;m.title=p.name;m.setAttribute('aria-label',p.name);m.style.left=p.x+'%';m.style.top=p.y+'%';m.dataset.id=p.id;m.onclick=()=>openPoint(p.id);$('miniPins').append(m);
  });highlight();
}
function highlight(){document.querySelectorAll('[data-id]').forEach(b=>{const on=Number(b.dataset.id)===selected;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});}
function openPoint(id){
  if(!K||!DATA)return;const p=point(id);selected=p.id;highlight();
  $('detail').replaceChildren();const h=document.createElement('h2'),d=document.createElement('p');h.textContent=p.id+'. '+p.name;d.textContent=p.note;$('detail').append(h,d);
  if(edit){status('Đặt '+p.name+': chạm vị trí mới trên mặt bằng.');return;}
  K.call('loadscene('+p.scene+',null,MERGE,BLEND(0.3));');
}
function syncPins(){DATA.items.forEach(p=>{K.set('hotspot[poi_'+p.id+'].ath',p.x/100-.5);K.set('hotspot[poi_'+p.id+'].atv',(p.y/100-.5)*.5625);K.set('hotspot[poi_'+p.id+'].scale',innerWidth<=600?.6:.8);K.set('hotspot[poi_'+p.id+'].visible',!photoMode);});syncPhotoPins();}
function sceneChanged(){
  if(!K||!DATA||!K.get('xml.scene'))return;const map=K.get('xml.scene')==='mat_bang';$('back').hidden=map;$('mini').hidden=map;$('edit').hidden=!map||photoMode;
  $('source').textContent=map?'Mặt bằng phối cảnh của chủ đầu tư':'Phối cảnh 360 minh họa của chủ đầu tư';
  if(map){syncPins();if(innerWidth<=600&&!edit)K.call('lookat(0,0,0.55);');status(edit?'Chọn tiện ích rồi chạm vị trí mới.':photoMode?'Chạm ghim để xem ảnh · N: ngoài trời, T: trong nhà.':'8 điểm tiện ích · Kéo để di chuyển, cuộn hoặc chụm để thu phóng.');}
  else{const p=point(selected)||DATA.items.find(p=>p.scene===K.get('xml.scene'));if(p)status(p.name+(p.provisional?' · Vị trí ghim tạm đặt':''));}
}
function mapClicked(){
  if(!edit||!selected||K.get('xml.scene')!=='mat_bang')return;
  const pos=K.screentosphere(Number(K.get('mouse.x')),Number(K.get('mouse.y')));
  const x=(pos.x+.5)*100,y=(pos.y/.5625+.5)*100;
  if(x<0||x>100||y<0||y>100)return;
  const p=point(selected);p.x=Number(x.toFixed(3));p.y=Number(y.toFixed(3));p.provisional=false;p.note='Vị trí được chỉnh trên bản nháp của trình duyệt này.';
  try{localStorage.setItem(KEY,JSON.stringify(DATA.items));$('saved').textContent='Đã lưu nháp. Tải JSON để bàn giao tọa độ.';}catch(e){$('saved').textContent='Không lưu được nháp; hãy tải JSON trước khi đóng trang.';}
  syncPins();render();openPoint(selected);
}
$('back').onclick=()=>K.call('loadscene(mat_bang,null,MERGE,BLEND(0.3));');
$('plus').onclick=()=>K.call('tween(view.fov,calc(view.fov*0.8),0.2);');
$('minus').onclick=()=>K.call('tween(view.fov,calc(view.fov*1.25),0.2);');
$('fit').onclick=()=>K.call(K.get('xml.scene')==='mat_bang'?'lookat(0,0,1);':'lookat(0,0,100);');
$('edit').onclick=()=>{edit=!edit;$('edit').classList.toggle('on',edit);$('edit').textContent=edit?'Xong chỉnh':'Chỉnh vị trí';$('editTools').hidden=!edit;sceneChanged();};
$('export').onclick=()=>{const u=URL.createObjectURL(new Blob([JSON.stringify(DATA,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='solaria-8-tien-ich.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&K&&!$('photoViewer').open)$('back').click();});
fetch('diem.json?v=cdt-p23').then(r=>{if(!r.ok)throw Error('Không tải được tọa độ');return r.json();}).then(d=>{
  DATA=d;try{const saved=JSON.parse(localStorage.getItem(KEY));if(Array.isArray(saved)&&saved.length===8)DATA.items.forEach(p=>{const v=saved.find(s=>s.id===p.id);if(v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=0&&v.x<=100&&v.y>=0&&v.y<=100)Object.assign(p,{x:v.x,y:v.y,provisional:v.provisional,note:v.note});});}catch(e){}
  render();embedpano({xml:'tour.xml?v=cdt-p23',target:'pano',html5:'only',onready:k=>{K=k;window.K=k;setTimeout(sceneChanged,100);}});
}).catch(e=>status('Không tải được mặt bằng. Vui lòng tải lại trang.'));
