/* Shared unit dossier; all panorama rendering stays in the existing krpano viewers. */
(function () {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt = n => Number(n).toLocaleString('vi-VN', {maximumFractionDigits:2});
  const angle = (a,b) => Math.abs(((a-b+540)%360)-180);
  const wheelRows=new WeakSet();
  let host, context, tab='layout', level=null, photoIndex=0, saved=[];
  let assets={}, real={}, views={}, orientations={}, layoutMode='position', loadError=false;
  try { const s=JSON.parse(localStorage.getItem('sr-saved-units')||'[]'); if(Array.isArray(s))saved=s.filter(x=>typeof x==='string'); } catch (_) {}
  const ready=Promise.all(['du-lieu/layout-can.json','du-lieu/thuc-te-ghep.json','du-lieu/view-can.json'].map(url=>fetch(url).then(r=>{if(!r.ok)throw Error(url);return r.json();}))).then(([a,r,v])=>{assets=a;real=r;views=v;}).catch(()=>{loadError=true;});
  // Orientation is independent: a missing map must not hide the original drawing or other media.
  const orientationReady=fetch('du-lieu/huong-layout-can.json').then(r=>{if(!r.ok)throw Error('orientation');return r.json();}).then(data=>{orientations=data.plans||{};}).catch(()=>{});
  const code = c => c.tower+'.'+String(c.floor.ten).padStart(2,'0')+'.'+c.unit.so;
  const house = c => /^A1/.test(c.unit.loai)?'studio':/^B/.test(c.unit.loai)?'1pn':/^C/.test(c.unit.loai)?'2pn':null;
  function mountFloor(container,c) {
    enableFloorWheel(document.getElementById('tang-ds')||document.getElementById('floors'));
    if(host)host.replaceChildren();
    context=null;
    container.querySelectorAll('.sr-unit-picker,.sr-profile').forEach(el=>el.remove());
    floorViewLabels(container,c);
    if(!c.units.length)return;
    const picker=document.createElement('div');picker.className='sr-unit-picker';picker.setAttribute('role','group');picker.setAttribute('aria-labelledby','sr-unit-picker-title');
    picker.innerHTML='<h3 id="sr-unit-picker-title" class="sr-unit-picker-title">Chọn số căn trên tầng</h3>'+c.units.map(u=>'<button type="button" data-sr-unit="'+esc(u.so)+'" aria-label="Căn '+esc(u.so)+'" aria-pressed="false">'+esc(u.so)+'</button>').join('');
    picker.onclick=e=>{const b=e.target.closest('[data-sr-unit]');if(b)c.select(b.dataset.srUnit);};
    host=document.createElement('section');host.className='sr-profile';host.setAttribute('aria-label','Hồ sơ căn');
    container.append(picker,host);
  }
  function enableFloorWheel(row){
    if(!row||wheelRows.has(row))return;
    wheelRows.add(row);
    row.addEventListener('wheel',e=>{
      if(e.ctrlKey||e.metaKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
      const max=row.scrollWidth-row.clientWidth;
      if(max<=1||!e.deltaY)return;
      const unit=e.deltaMode===1?16:e.deltaMode===2?row.clientWidth:1;
      // Consume wheel inside this row, including its edges, so it cannot zoom the panorama.
      e.preventDefault();e.stopPropagation();
      row.scrollLeft=Math.max(0,Math.min(max,row.scrollLeft+e.deltaY*unit));
    },{passive:false});
  }
  function floorViewLabels(container,c){
    const plan=container.querySelector('#mb-hinh,#flat-plan');if(!plan)return;
    const existing=plan.closest('.sr-floor-view');
    // B/C: upper edge ~350 degrees faces the road; lower edge ~170 faces The Aqua.
    // Checked separately against each tower's DJI headings and source photos.
    if(!['B','C'].includes(c.tower)||!c.units.length){if(existing)existing.replaceWith(plan);return;}
    if(existing)return;
    const frame=document.createElement('div');frame.className='sr-floor-view';
    const top=document.createElement('p');top.className='sr-floor-view-label';top.innerHTML='<span aria-hidden="true">↑</span> Nhìn về đường + Rivera';
    const bottom=document.createElement('p');bottom.className='sr-floor-view-label';bottom.innerHTML='<span aria-hidden="true">↓</span> Nhìn về The Aqua';
    plan.replaceWith(frame);frame.append(top,plan,bottom);
  }
  function show(c) {
    if(!host)return;
    const changed=!context||context.tower!==c.tower||context.floor.k!==c.floor.k;
    context=c;if(changed)level=null;photoIndex=0;
    document.querySelectorAll('[data-sr-unit]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.srUnit===c.unit.so)));
    render();Promise.all([ready,orientationReady]).then(()=>{if(context===c)render();});
  }
  function clear() { context=null;if(host)host.replaceChildren();document.querySelectorAll('[data-sr-unit]').forEach(b=>b.setAttribute('aria-pressed','false')); }
  function photoData(){
    const levels=Object.keys(real.photos?.[context.tower]||{}).map(Number);
    if(!levels.includes(level))level=levels.slice().sort((a,b)=>Math.abs(a-context.floor.k)-Math.abs(b-context.floor.k)||a-b)[0];
    let photos=(real.photos?.[context.tower]?.[level]||[]).slice();
    const heading=real.plans?.[context.floor.mb]?.directions?.[context.unit.so]?.heading;
    if(Number.isFinite(heading))photos.sort((a,b)=>angle(a.heading,heading)-angle(b.heading,heading));
    photoIndex=photos.length?photoIndex%photos.length:0;
    return {levels,photos,photo:photos[photoIndex]};
  }
  function render(){
    if(!context||!host)return;
    const c=context,u=c.unit,ma=code(c),isSaved=saved.includes(ma),tabs={layout:'Layout căn',real:'View thực tế',cgi:'Phối cảnh'};
    host.innerHTML='<p class="sr-crumb">Tháp '+esc(c.tower)+' / Tầng '+esc(c.floor.ten)+' / Căn '+esc(u.so)+'</p><h3 class="sr-title" aria-live="polite">Căn '+esc(ma)+'</h3>'+
      '<div class="sr-stats"><div><b>'+esc(u.loai)+'</b><span>Loại căn</span></div><div><b>'+fmt(u.dt_tt)+' m²</b><span>Thông thủy</span></div><div><b>'+fmt(u.dt_tim)+' m²</b><span>Tim tường</span></div></div>'+
      '<div class="sr-tabs" role="tablist" aria-label="Nội dung căn hộ">'+Object.entries(tabs).map(([key,label])=>'<button type="button" role="tab" id="sr-tab-'+key+'" aria-controls="sr-content" aria-selected="'+(key===tab)+'" data-sr-tab="'+key+'">'+label+'</button>').join('')+'</div>'+
      '<div id="sr-content" role="tabpanel" aria-labelledby="sr-tab-'+tab+'"></div>'+
      (c.era?'<p class="sr-note">Căn trong giỏ hàng ERA · liên hệ để xác nhận tình trạng.</p>':'')+
      '<div class="sr-footer"><button type="button" data-sr-save aria-pressed="'+isSaved+'">'+(isSaved?'♥ Đã lưu':'♡ Lưu căn')+'</button><div><button type="button" class="sr-prev" data-sr-step="-1" aria-label="Căn trước">←</button><span class="sr-meta">Cùng tầng</span><button type="button" class="sr-next" data-sr-step="1" aria-label="Căn tiếp theo">→</button></div></div>';
    const panel=host.querySelector('#sr-content');let media='',note='',label='',options='';
    if(tab==='layout'){
      const src=assets[u.loai],mapping=orientations[c.floor.mb]?.[u.so];
      const matched=mapping?.type===u.loai && [0,180].includes(mapping.rotation) && typeof mapping.mirror==='boolean';
      const aligned=matched && layoutMode==='position',rotation=aligned?mapping.rotation:0,mirror=aligned&&mapping.mirror;
      label=(aligned?'Theo vị trí căn '+ma:'Bản vẽ gốc')+' · '+u.loai;
      options=src?'<div class="sr-options sr-layout-options" role="group" aria-label="Hướng layout"><button type="button" data-sr-layout="position" aria-pressed="'+aligned+'"'+(!matched?' disabled':'')+'>Theo vị trí căn</button><button type="button" data-sr-layout="original" aria-pressed="'+!aligned+'">Bản vẽ gốc</button></div>':'';
      media=src?'<img src="'+esc(src)+'" alt="Layout căn '+esc(ma)+' · '+(aligned?'cùng chiều mặt bằng tầng':'bản vẽ gốc')+'" data-layout-rotation="'+rotation+'" data-layout-mirror="'+!!mirror+'" style="transform:rotate('+rotation+'deg) scaleX('+(mirror?-1:1)+')">':empty(loadError?'Chưa tải được layout. Vui lòng tải lại trang.':'Layout loại căn này chưa được cập nhật.');
      note=aligned?'Layout cùng chiều căn trên mặt bằng tầng. Chọn “Bản vẽ gốc” để đọc chữ và kích thước thuận chiều.':matched?'Bản vẽ theo loại căn, giữ chiều chữ gốc. Chọn “Theo vị trí căn” để đối chiếu với mặt bằng tầng.':'Bản vẽ theo loại căn. Chưa xác nhận chiều đặt của căn này trên mặt bằng tầng.';
    }else if(tab==='real'){
      const data=photoData(),p=data.photo;label='Ảnh thực tế · '+(p?'mốc tầng '+level:'chưa có ảnh');
      options=data.levels.length?'<div class="sr-options"><span class="sr-meta">Mốc ảnh</span>'+data.levels.map(k=>'<button type="button" data-sr-level="'+k+'" aria-pressed="'+(k===level)+'">Tầng '+k+'</button>').join('')+'</div>':'';
      media=p?'<img src="'+esc(p.image)+'" alt="Ảnh flycam Tháp '+esc(c.tower)+' mốc tầng '+level+'">':empty('Chưa có ảnh thực tế cho tháp này.');
      note=p?'Ảnh chụp tại mốc tầng '+level+(level!==c.floor.k?', gần tầng đang chọn':'')+'. Hướng nhìn tham khảo theo mặt bằng, chưa khảo sát xác nhận.':'';
      if(p)options+='<div class="sr-photo-nav"><button type="button" data-sr-photo="-1" aria-label="Ảnh trước">←</button><span class="sr-meta">'+Math.round(p.heading)+'° · '+(photoIndex+1)+' / '+data.photos.length+'</span><button type="button" data-sr-photo="1" aria-label="Ảnh sau">→</button></div>';
    }else if(tab==='cgi'){
      const sid=views.can?.[ma];label='Phối cảnh 360°'+(sid&&views.ten?.[sid]?' · '+views.ten[sid]:' · chủ đầu tư');
      media=sid?'<iframe src="canh/xem.html?scene='+encodeURIComponent(sid)+'&amp;can='+encodeURIComponent(ma)+'" title="Phối cảnh 360 từ căn '+esc(ma)+'" allow="fullscreen; gyroscope; accelerometer"></iframe>':empty('Chưa có phối cảnh 360 cho căn này.');
      note='Hình ảnh mô phỏng, dùng chung theo nhóm tầng và hướng nhìn; không phải ảnh chụp thực tế.';
    }else{
      const nm=house(c);label='Nhà mẫu 360° · tham khảo';
      media=nm?'<iframe src="nha-mau/xem.html?can='+nm+'" title="Nhà mẫu 360 tham khảo" allow="fullscreen; gyroscope; accelerometer"></iframe>':empty('Chưa có tour nhà mẫu phù hợp loại căn này.');
      note='Nhà mẫu tham khảo theo loại căn, không phải hình ảnh bàn giao riêng của căn '+ma+'.';
    }
    panel.innerHTML='<span class="sr-label">'+esc(label)+'</span>'+options+'<div class="sr-media">'+media+'</div><p class="sr-note">'+esc(note)+'</p>'+(media.startsWith('<img')||media.startsWith('<iframe')?'<div class="sr-options"><button type="button" data-sr-expand>Phóng to ↗</button></div>':'');
    const img=panel.querySelector('img');if(img)img.onerror=()=>{img.parentElement.innerHTML=empty('Chưa tải được ảnh. Vui lòng tải lại trang.');};
    host.onclick=handle;
  }
  function empty(message){return '<p class="sr-empty">'+esc(message)+'</p>';}
  function handle(e){
    const b=e.target.closest('button');if(!b||!context)return;
    if(b.dataset.srTab){tab=b.dataset.srTab;render();host.querySelector('[data-sr-tab="'+tab+'"]').focus({preventScroll:true});}
    else if(b.hasAttribute('data-sr-save')){
      const ma=code(context);saved=saved.includes(ma)?saved.filter(v=>v!==ma):saved.concat(ma);
      try{localStorage.setItem('sr-saved-units',JSON.stringify(saved));}catch(_){}
      b.textContent=saved.includes(ma)?'♥ Đã lưu':'♡ Lưu căn';b.setAttribute('aria-pressed',String(saved.includes(ma)));
    }else if(b.dataset.srStep){const list=context.units,index=list.findIndex(u=>u.so===context.unit.so);context.select(list[(index+Number(b.dataset.srStep)+list.length)%list.length].so);}
    else if(b.dataset.srLevel){level=Number(b.dataset.srLevel);photoIndex=0;render();}
    else if(b.dataset.srPhoto){const n=photoData().photos.length;photoIndex=(photoIndex+Number(b.dataset.srPhoto)+n)%n;render();}
    else if(b.dataset.srLayout){layoutMode=b.dataset.srLayout;render();host.querySelector('[data-sr-layout="'+layoutMode+'"]').focus({preventScroll:true});}
    else if(b.hasAttribute('data-sr-expand'))expand();
  }
  function expand(){
    const media=host.querySelector('.sr-media'),node=media.firstElementChild;if(!node||!node.matches('img,iframe'))return;
    const dialog=document.createElement('dialog');dialog.className='sr-lightbox';dialog.setAttribute('aria-label','Xem lớn '+code(context));
    dialog.innerHTML='<header><b>Căn '+esc(code(context))+' · '+esc(host.querySelector('.sr-label').textContent)+'</b><button type="button">Đóng ×</button></header><div class="sr-lightbox-content"></div>';
    document.body.append(dialog);dialog.querySelector('.sr-lightbox-content').append(node);
    dialog.querySelector('button').onclick=()=>dialog.close();dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();});
    dialog.addEventListener('close',()=>{if(media.isConnected)media.append(node);dialog.remove();host?.querySelector('[data-sr-expand]')?.focus({preventScroll:true});},{once:true});dialog.showModal();
  }
  // Adapter for the overview pages; their original tower/floor/krpano geometry is untouched.
  function overviewContext(unit){const t=window.toaDL(window.S.toa),f=t.tang.find(f=>f.k===window.S.tang),m=window.DL.mat_bang[f.mb];return {tower:t.id,floor:f,unit,units:m?.can||[],select:no=>window.moCan(window.maCan(t.id,f.ten,no)),era:unit&&window.laEra(window.maCan(t.id,f.ten,unit.so))};}
  function overviewFloor(previous){
    const container=document.getElementById('mb-than'),c=overviewContext();mountFloor(container,c);
    if(previous&&c.units.some(u=>u.so===previous))c.select(previous);
  }
  function overviewUnit(ma){
    const x=window.timCan(ma);if(!x?.can)return;
    window.S.can=ma;document.querySelectorAll('#mb-hinh polygon').forEach(p=>p.classList.toggle('chon',p.dataset.ma===ma));
    show(overviewContext(x.can));
  }
  window.SolariaProfile={mountFloor,show,clear,overviewFloor,overviewUnit};
})();
