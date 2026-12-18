'use strict';
let photoMode=false, PHOTOS=null, photoCategory='ngoai-troi', selectedPhoto=null;
const el=id=>document.getElementById(id);
function categoryPhotos(){return PHOTOS.items.filter(p=>p.category===photoCategory);}
function chooseMode(usePhotos){
  if(!window.K||(usePhotos&&!PHOTOS))return;
  if(edit)el('edit').click();
  photoMode=usePhotos;
  for(const [id,on] of [['groupPhoto',usePhotos],['group360',!usePhotos]]){
    el(id).classList.toggle('active',on);el(id).setAttribute('aria-pressed',String(on));
  }
  el('list').hidden=usePhotos;el('photoSection').hidden=!usePhotos;el('detail').hidden=usePhotos;
  el('groupHint').textContent=usePhotos?'21 tiện ích qua hình ảnh':'8 điểm tương tác 360°';
  if(K.get('xml.scene')!=='mat_bang')K.call('loadscene(mat_bang,null,MERGE,BLEND(0.3));');
  else sceneChanged();
}
function renderPhotos(){
  el('photoList').replaceChildren();
  categoryPhotos().forEach(p=>{
    const b=document.createElement('button');b.className='photo-item';b.dataset.photo=p.id;
    b.setAttribute('aria-haspopup','dialog');
    const img=document.createElement('img');img.src=p.image;img.alt='';img.loading='lazy';img.width=p.width;img.height=p.height;
    const text=document.createElement('span'),code=document.createElement('small');
    text.textContent=p.name;code.textContent=p.id+' · '+p.location.split(';')[0];text.append(code);b.append(img,text);
    b.onclick=()=>openPhoto(p.id);el('photoList').append(b);
  });
  for(const [id,on] of [['outdoor',photoCategory==='ngoai-troi'],['indoor',photoCategory==='trong-nha']]){
    el(id).classList.toggle('active',on);el(id).setAttribute('aria-pressed',String(on));
  }
  highlightPhoto();
}
function highlightPhoto(){
  document.querySelectorAll('[data-photo]').forEach(b=>{const on=b.dataset.photo===selectedPhoto;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
}
function syncPhotoPins(){
  if(!PHOTOS||!window.K||K.get('xml.scene')!=='mat_bang')return;
  PHOTOS.items.forEach(p=>{
    const name='photo_'+p.id,visible=photoMode&&p.category===photoCategory;
    let hs=K.get('hotspot['+name+']');
    if(!hs&&!visible)return;
    if(!hs){K.call('addhotspot('+name+');');hs=K.get('hotspot['+name+']');
      hs.url='pins-anh/'+p.id+'.svg';hs.edge='bottom';hs.distorted=false;hs.keep=false;
      hs.onclick=()=>openPhoto(p.id);hs.onhover=null;
    }
    hs.ath=p.x/100-.5;hs.atv=(p.y/100-.5)*.5625;hs.scale=innerWidth<=600?.6:.8;
    hs.visible=visible;hs.alpha=selectedPhoto===p.id?1:.9;hs.zorder=selectedPhoto===p.id?20:10;
  });
}
function openPhoto(id){
  const p=PHOTOS?.items.find(p=>p.id===id);if(!p)return;
  selectedPhoto=id;highlightPhoto();syncPhotoPins();
  el('photoTitle').textContent=p.name;
  const img=el('photoImage');img.hidden=false;img.src=p.image;img.alt=p.name+' — phối cảnh minh họa của chủ đầu tư';
  img.onerror=()=>{img.hidden=true;el('photoCaption').textContent='Chưa tải được ảnh. Mở tài liệu nguồn bên dưới để xem.';};
  el('photoCaption').textContent=(p.category==='ngoai-troi'?'Ngoài trời':'Trong nhà')+' · Số '+p.source_label+' trên sơ đồ nguồn';
  el('photoLocation').textContent='Vị trí: '+p.location+'.';
  el('photoCounter').textContent=(categoryPhotos().findIndex(q=>q.id===id)+1)+' / '+categoryPhotos().length;
  el('photoSource').href=PHOTOS.source_url;
  if(!el('photoViewer').open)el('photoViewer').showModal();
}
function advancePhoto(step){const items=categoryPhotos(),i=items.findIndex(p=>p.id===selectedPhoto);openPhoto(items[(i+step+items.length)%items.length].id);}
el('group360').onclick=()=>chooseMode(false);el('groupPhoto').onclick=()=>chooseMode(true);
for(const [id,category] of [['outdoor','ngoai-troi'],['indoor','trong-nha']])el(id).onclick=()=>{photoCategory=category;renderPhotos();syncPhotoPins();};
el('closePhoto').onclick=()=>el('photoViewer').close();
el('prevPhoto').onclick=()=>advancePhoto(-1);el('nextPhoto').onclick=()=>advancePhoto(1);
el('photoViewer').addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.stopPropagation();return;}
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();advancePhoto(e.key==='ArrowLeft'?-1:1);}
});
el('photoViewer').addEventListener('click',e=>{if(e.target===el('photoViewer')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
el('locatePhoto').onclick=()=>{
  const p=PHOTOS.items.find(p=>p.id===selectedPhoto);el('photoViewer').close();
  K.call('lookat('+(p.x/100-.5)+','+((p.y/100-.5)*.5625)+',0.35);');
  el('stage').scrollIntoView({block:'start'});status(p.name+' · '+p.location);syncPhotoPins();
};
fetch('hinh-anh.json?v=anh-21').then(r=>{if(!r.ok)throw Error('images');return r.json();}).then(data=>{
  PHOTOS=data;renderPhotos();el('groupPhoto').disabled=false;
}).catch(()=>{el('groupPhoto').disabled=true;el('groupHint').textContent='Ảnh chưa tải được. Tải lại trang để thử lại; 360 vẫn dùng được.';});
