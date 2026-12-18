'use strict';
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
let K,DL,REAL,unit=null,currentPhoto=null,photoFloor=5,photoIndex=0,photos=[],frameKey='';
let renderedFloor='',renderedPlan=null;
const STATE={tower:'B',floor:5};
const mod=x=>(x%360+360)%360,angle=(a,b)=>Math.abs(((a-b+540)%360)-180);
const hasPlan=()=>['B','C'].includes(STATE.tower);
const compactReal=()=>matchMedia('(max-width:700px), (pointer:coarse) and (max-height:500px)').matches;
const tower=()=>DL.toa.find(x=>x.id===STATE.tower),floor=()=>tower().tang.find(x=>x.k===STATE.floor),plan=()=>hasPlan()?DL.mat_bang[floor().mb]:null;
const roofPlan=()=>hasPlan()?(REAL?.plans[floor().mb]?.roof||plan()):null;
function updateChoice(){
 const visible=compactReal()&&hasPlan()&&!document.body.classList.contains('real-details');
 $('#real-choice').hidden=!visible;
 $('#real-choice-label').textContent='Tháp '+STATE.tower+' · Tầng '+floor().ten+(unit?' · Căn '+unit.so:'');
 $('#open-real-details').textContent=unit?'Xem căn hộ':'Xem mặt bằng';
 $('#cancel-real-unit').hidden=!unit;
}
function closeRealDetails(){document.body.classList.remove('real-details');updateChoice();}
function openRealDetails(){
 if(!hasPlan())return;
 document.body.classList.add('real-details');updateChoice();
 if(unit)chooseUnit(unit.so);
 requestAnimationFrame(()=>{centerFloor();if(!unit)$('.unit-section').scrollTop=0;$('#close-real-details').focus({preventScroll:true});});
}
function centerFloor(){const b=$('#floors .on'),list=$('#floors');if(b){const r=b.getBoundingClientRect(),l=list.getBoundingClientRect();list.scrollLeft+=r.left-l.left-(list.clientWidth-r.width)/2;}}
function profileContext(){return {tower:STATE.tower,floor:floor(),unit,units:plan()?.can||[],select:chooseUnit};}
function fail(e){$('#error').hidden=false;$('#error').textContent='Không tải được bản thử. Anh tải lại trang giúp em. '+e.message;console.error(e);}
function project(M,p){const z=M[2][0]*p[0]+M[2][1]*p[1]+M[2][2];return [(M[0][0]*p[0]+M[0][1]*p[1]+M[0][2])/z,(M[1][0]*p[0]+M[1][1]*p[1]+M[1][2])/z];}
// tour-thuc-te-ghep.xml rotates the source nadir to the forward axis (-90 X).
// Project the plan in that same basis so native dragging follows screen axes.
function sphere(p){const a=(p[0]+.5)/600-1,b=(p[1]+.5)/600-1;return [Math.atan2(a,1)*180/Math.PI,Math.atan2(b,Math.hypot(a,1))*180/Math.PI];}
function home(){
 if(!K||K.get('xml.scene')!=='real_'+STATE.tower)return;
 const cfg=REAL.towers[STATE.tower],ref=DL.mat_bang[cfg.reference];
 const c=ref?project(cfg.matrix,[ref.rong/2,ref.cao/2]):[385,640],v=sphere(c);
 K.call('stopall();set(view.camroll,0);lookat('+v[0]+','+v[1]+',36);');
 frameKey='';
}
function chooseTower(id){
 if(!DL.toa.some(t=>t.id===id))return;
 STATE.tower=id;unit=null;renderedFloor='';const t=tower();if(STATE.floor>t.so_tang)STATE.floor=t.so_tang;
 document.body.classList.toggle('plan-unavailable',!hasPlan());document.body.classList.remove('real-details');
 document.querySelectorAll('[data-tower]').forEach(b=>{b.classList.toggle('on',b.dataset.tower===id);b.setAttribute('aria-pressed',String(b.dataset.tower===id));});
 const cfg=REAL.towers[id];$('#face-title').textContent='Tháp '+id;
 $('#source').textContent='Ảnh nguồn: panorama '+cfg.source+(id!==cfg.source?' · vùng Tháp '+id:'');
 $('#floors').innerHTML=t.tang.slice().reverse().map(f=>'<button data-floor="'+f.k+'" aria-label="Chọn tầng '+f.ten+'">'+f.ten+'</button>').join('');
 if(K&&K.get('xml.scene')!=='real_'+id){$('#plan').style.display='none';K.call('loadscene(real_'+id+',null,MERGE,BLEND(0.25));');}
 chooseFloor(STATE.floor);home();
 const url=new URL(location.href);url.searchParams.set('toa',id);history.replaceState(null,'',url);
 document.querySelectorAll('.brand,.back').forEach(a=>a.href='khung-tang-abcd-mo-dan.html?toa='+id+'&v=mobile-2');
}
function unitSVG(m){
 let svg='<svg class="unit-map" viewBox="0 0 '+m.rong+' '+m.cao+'" aria-label="Các căn trên mặt bằng">';
 for(const c of m.can){const pts=c.da_giac.map(p=>[p[0]*m.rong,p[1]*m.cao]),cx=pts.reduce((a,p)=>a+p[0],0)/pts.length,cy=pts.reduce((a,p)=>a+p[1],0)/pts.length;
  svg+='<polygon class="unit" data-unit="'+c.so+'" tabindex="0" role="button" aria-label="Căn '+c.so+'" points="'+pts.map(p=>p.join(',')).join(' ')+'"><title>Căn '+c.so+' · '+c.dt_tt+' m²</title></polygon><text x="'+(c.label?.[0]??cx)+'" y="'+(c.label?.[1]??cy)+'">'+c.so+'</text>';
 }
 return svg+'<g class="direction"></g></svg>';
}
function chooseFloor(k){
 if(!tower().tang.some(f=>f.k===k))return;
 const selection=STATE.tower+':'+k;
 if(renderedFloor===selection){syncFacade();return;}
 renderedFloor=selection;const previous=unit?.so;STATE.floor=k;clearUnit();
 const f=floor(),m=plan();$('#map-title').textContent='Tháp '+STATE.tower+' · Tầng '+f.ten;$('#plan-title').textContent='Tầng '+f.ten;
 if(!hasPlan())$('#map-title').textContent='Tháp '+STATE.tower+' · Thực tế';
 document.querySelectorAll('[data-floor]').forEach(b=>{b.classList.toggle('on',+b.dataset.floor===k);b.setAttribute('aria-pressed',String(+b.dataset.floor===k));});
 requestAnimationFrame(centerFloor);
 $('#map-hint').textContent=m&&m.can.length?'Chạm một căn trên mặt bằng để xem hướng view':m?'Mặt bằng tham khảo · chưa có dữ liệu từng căn':'Chưa có mặt bằng tầng này';
 $('#unit-hint').textContent=m&&m.can.length?'Chọn căn để hiện hướng view và ảnh flycam.':m?'Mặt bằng tham khảo · chưa có dữ liệu từng căn.':'Mặt bằng tầng này chưa được cập nhật.';
 if(!hasPlan())$('#map-hint').textContent='Mặt bằng Tháp '+STATE.tower+' tạm ẩn';
 for(const sel of ['#plan','#flat-plan']){
  const el=$(sel),shown=sel==='#plan'?roofPlan():m;
  if(renderedPlan!==m||!el.firstElementChild)el.innerHTML=shown?'<img src="'+shown.anh+'" alt="">'+unitSVG(shown):'<p class="empty">Chưa có mặt bằng tầng này.</p>';
  if(m)el.querySelector('img').alt='Mặt bằng Tháp '+STATE.tower+' tầng '+f.ten;
 }
 renderedPlan=m;
 SolariaProfile.mountFloor($('.unit-section'),profileContext());
 if(m){const roof=roofPlan();$('#plan').style.width=roof.rong+'px';$('#plan').style.height=roof.cao+'px';$('#plan').style.display='';}else $('#plan').style.display='none';
 frameKey='';
 syncFacade();if(!compactReal()&&previous&&m?.can.some(c=>c.so===previous))chooseUnit(previous);updateChoice();
}
function syncFacade(){
 const f=$('#facade-frame');if(!hasPlan()||compactReal()||!$('.sr-facade-detail').open){if(f.getAttribute('src')!=='about:blank')f.src='about:blank';return;}
 if(f.getAttribute('src')==='about:blank'){f.src='mat-dung-chon-tang.html?face='+STATE.tower;return;}
 f.contentWindow?.postMessage({type:'sr-focus',tower:STATE.tower,floor:STATE.floor},location.origin);
}
addEventListener('resize',()=>{if(DL){syncFacade();updateChoice();requestAnimationFrame(centerFloor);}});
$('.sr-facade-detail').addEventListener('toggle',()=>{if(DL)syncFacade();});
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==$('#facade-frame').contentWindow)return;if(e.data?.type==='sr-face-ready')syncFacade();else if(e.data?.type==='sr-floor'&&/^[ABCD]$/.test(e.data.tower)&&Number.isInteger(e.data.floor)){if(STATE.tower!==e.data.tower)chooseTower(e.data.tower);chooseFloor(e.data.floor);}});
function clearUnit(){unit=null;SolariaProfile.clear();$('#view-card').hidden=true;$('#clear-unit').hidden=true;document.querySelectorAll('.unit.selected').forEach(p=>p.classList.remove('selected'));document.querySelectorAll('.direction').forEach(g=>g.innerHTML='');if(DL)updateChoice();}
function direction(){return unit&&REAL.plans[floor().mb].directions[unit.so];}
function drawDirection(){
 const d=direction();if(!d)return;const [x,y]=d.start,[dx,dy]=d.vector,len=90,wide=38,ex=x+dx*len,ey=y+dy*len;
 const shape='<path d="M '+x+' '+y+' L '+(ex-dy*wide)+' '+(ey+dx*wide)+' L '+(ex+dy*wide)+' '+(ey-dx*wide)+' Z"/><line x1="'+x+'" y1="'+y+'" x2="'+ex+'" y2="'+ey+'"/><circle cx="'+x+'" cy="'+y+'" r="6"/>';
 document.querySelectorAll('.direction').forEach(g=>g.innerHTML=shape);
 const warped=REAL.plans[floor().mb].roof?.directions[unit.so];
 if(warped){const [a,b,c]=warped.triangle,[s,e]=warped.line;$('#plan .direction').innerHTML='<path d="M '+a.join(' ')+' L '+b.join(' ')+' L '+c.join(' ')+' Z"/><line x1="'+s[0]+'" y1="'+s[1]+'" x2="'+e[0]+'" y2="'+e[1]+'"/><circle cx="'+s[0]+'" cy="'+s[1]+'" r="6"/>';}
}
function chooseUnit(no){
 unit=plan()?.can.find(c=>c.so===no)||null;if(!unit)return;
 document.querySelectorAll('.unit').forEach(p=>p.classList.toggle('selected',p.dataset.unit===no));drawDirection();
 if(compactReal()&&!document.body.classList.contains('real-details')){SolariaProfile.clear();updateChoice();return;}
 $('#clear-unit').hidden=false;$('#view-card').hidden=false;
 const name=STATE.tower+'.'+floor().ten.padStart(2,'0')+'.'+no;$('#unit-title').textContent='Căn '+name;$('#unit-details').textContent=unit.dt_tt+' m² thông thủy · '+unit.dt_tim+' m² tim tường';
 const levels=Object.keys(REAL.photos[STATE.tower]||{}).map(Number);photoFloor=levels.sort((a,b)=>Math.abs(a-STATE.floor)-Math.abs(b-STATE.floor)||a-b)[0];
 $('#photo-floors').innerHTML=[5,10,15].filter(k=>REAL.photos[STATE.tower]?.[k]).map(k=>'<button data-photo-floor="'+k+'">Tầng '+k+'</button>').join('');
 choosePhotoFloor(photoFloor);
 SolariaProfile.show(profileContext());
 if(compactReal())requestAnimationFrame(()=>{const profile=$('.sr-profile'),section=$('.unit-section');if(profile)section.scrollTop+=profile.getBoundingClientRect().top-section.getBoundingClientRect().top;});
}
function compass(h){return ['Bắc','Đông Bắc','Đông','Đông Nam','Nam','Tây Nam','Tây','Tây Bắc'][Math.round(mod(h)/45)%8];}
function choosePhotoFloor(k){
 photoFloor=k;const ds=REAL.photos[STATE.tower]?.[k]||[];
 photos=ds.slice().sort((a,b)=>angle(a.heading,direction().heading)-angle(b.heading,direction().heading));photoIndex=0;
 document.querySelectorAll('[data-photo-floor]').forEach(b=>b.classList.toggle('on',+b.dataset.photoFloor===k));showPhoto();
}
function showPhoto(){
 if(!photos.length){$('#view-note').textContent='Chưa có ảnh flycam của tháp này.';$('#enlarge-photo').hidden=true;return;}
 currentPhoto=photos[photoIndex];$('#enlarge-photo').hidden=false;$('#view-photo').src=currentPhoto.image;
 const nearest=STATE.floor!==photoFloor?' · mốc chụp gần tầng đang chọn':'';
 $('#view-note').textContent='Ảnh chụp tại tầng '+photoFloor+nearest+'. Hướng nhìn tham khảo theo mặt bằng.';
 $('#photo-heading').textContent=compass(currentPhoto.heading)+' · '+Math.round(currentPhoto.heading)+'° · '+(photoIndex+1)+'/'+photos.length;
 $('#view-photo').alt='Flycam Tháp '+STATE.tower+' tầng '+photoFloor+' · hướng '+compass(currentPhoto.heading);
}
// Homography from the four projected plan corners to CSS pixels, including mobile stage scale.
function homography(src,dst){const a=[],b=[];for(let i=0;i<4;i++){let [x,y]=src[i],[u,v]=dst[i];a.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);b.push(u,v);}
 for(let i=0;i<8;i++){let pivot=i;for(let j=i+1;j<8;j++)if(Math.abs(a[j][i])>Math.abs(a[pivot][i]))pivot=j;[a[i],a[pivot]]=[a[pivot],a[i]];[b[i],b[pivot]]=[b[pivot],b[i]];let z=a[i][i];if(Math.abs(z)<1e-10)return null;for(let k=i;k<8;k++)a[i][k]/=z;b[i]/=z;for(let j=0;j<8;j++)if(j!==i){let f=a[j][i];for(let k=i;k<8;k++)a[j][k]-=f*a[i][k];b[j]-=f*b[i];}}
 return b;
}
function frame(){
 requestAnimationFrame(frame);if(!K||!REAL||!DL)return;const m=roofPlan(),el=$('#plan');if(!m||K.get('xml.scene')!=='real_'+STATE.tower){el.style.display='none';return;}
 const key=[STATE.tower,STATE.floor,K.get('view.hlookat'),K.get('view.vlookat'),K.get('view.camroll'),K.get('view.fov'),K.get('stagewidth'),K.get('stageheight'),$('#plan-layer').clientWidth,$('#plan-layer').clientHeight].join('|');if(key===frameKey)return;frameKey=key;
 const M=m.matrix||REAL.plans[floor().mb].matrix,src=[[0,0],[m.rong,0],[m.rong,m.cao],[0,m.cao]];
 // krpano 1.19 spheretoscreen can retain the previous camera matrix in WebKit.
 // Use the current HFOV and camera angles, as the Nagomi editor does.
 const width=$('#plan-layer').clientWidth,height=$('#plan-layer').clientHeight,rad=Math.PI/180;
 const ah=K.get('view.hlookat')*rad,av=K.get('view.vlookat')*rad,f=width/2/Math.tan(K.get('view.fov')*rad/2);
 const sh=Math.sin(ah),ch=Math.cos(ah),sv=Math.sin(av),cv=Math.cos(av);
 const dst=src.map(p=>{const q=project(M,p),a=(q[0]+.5)/600-1,b=(q[1]+.5)/600-1,z=a*sh*cv+b*sv+ch*cv;
  return z>.001?[width/2+f*(a*ch-sh)/z,height/2-f*(a*sh*sv-b*cv+ch*sv)/z]:[NaN,NaN];});
 if(dst.flat().some(n=>!isFinite(n))){el.style.display='none';return;}
 const h=homography(src,dst);if(!h)return;el.style.display='';el.style.transform='matrix3d('+[h[0],h[3],0,h[6],h[1],h[4],0,h[7],0,0,1,0,h[2],h[5],0,1].join(',')+')';
}
// Let krpano receive every finger, including those above a unit polygon.
// Select a projected unit only after a stationary single-pointer tap.
const mapPointers=new Map();let mapGesture=false;
const mapPane=$('.map-pane');
mapPane.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.target.closest('.map-tools,.map-title,.map-hint'))return;
 if(!mapPointers.size)mapGesture=false;
 mapPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(mapPointers.size>1)mapGesture=true;
},true);
mapPane.addEventListener('pointermove',e=>{const p=mapPointers.get(e.pointerId);if(p&&Math.hypot(e.clientX-p.x,e.clientY-p.y)>6)mapGesture=true;},true);
addEventListener('pointercancel',()=>{mapPointers.clear();mapGesture=true;},true);
addEventListener('pointerup',e=>{
 const start=mapPointers.get(e.pointerId);mapPointers.delete(e.pointerId);
 if(!start||mapGesture||Math.hypot(e.clientX-start.x,e.clientY-start.y)>6||!DL||!K)return;
 const m=roofPlan(),el=$('#plan');if(!m||el.style.display==='none')return;
 const r=$('#plan-layer').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
 const p=new DOMMatrix(el.style.transform).inverse().transformPoint(new DOMPoint(e.clientX-r.left,e.clientY-r.top));
 const x=p.x/p.w/m.rong,y=p.y/p.w/m.cao;
 const hit=m.can.find(c=>{let inside=false;const a=c.da_giac;for(let i=0,j=a.length-1;i<a.length;j=i++){if((a[i][1]>y)!==(a[j][1]>y)&&x<(a[j][0]-a[i][0])*(y-a[i][1])/(a[j][1]-a[i][1])+a[i][0])inside=!inside;}return inside;});
 if(hit)chooseUnit(hit.so);
},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-tower],[data-floor],[data-unit],[data-photo-floor]');if(!b||!DL)return;if(b.dataset.tower)chooseTower(b.dataset.tower);else if(b.dataset.floor)chooseFloor(+b.dataset.floor);else if(b.dataset.unit)chooseUnit(b.dataset.unit);else if(b.dataset.photoFloor)choosePhotoFloor(+b.dataset.photoFloor);});
document.addEventListener('keydown',e=>{if(e.target.matches('.unit')&&['Enter',' '].includes(e.key)){e.preventDefault();chooseUnit(e.target.dataset.unit);}if(e.key==='Escape'&&!document.querySelector('dialog[open]')){if(compactReal()&&document.body.classList.contains('real-details'))closeRealDetails();else clearUnit();}});
$('#open-real-details').onclick=openRealDetails;$('#close-real-details').onclick=()=>{closeRealDetails();$('#open-real-details').focus({preventScroll:true});};$('#cancel-real-unit').onclick=clearUnit;
$('#reset').onclick=home;$('#zoom-in').onclick=()=>K?.call('set(view.fov,'+Math.max(12,K.get('view.fov')*.8)+');');$('#zoom-out').onclick=()=>K?.call('set(view.fov,'+Math.min(110,K.get('view.fov')/ .8)+');');
$('#opacity').oninput=e=>$('#plan').style.opacity=e.target.value/100;
$('#clear-unit').onclick=clearUnit;$('#close-view').onclick=clearUnit;
$('#prev-photo').onclick=()=>{photoIndex=(photoIndex-1+photos.length)%photos.length;showPhoto();};$('#next-photo').onclick=()=>{photoIndex=(photoIndex+1)%photos.length;showPhoto();};
$('#enlarge-photo').onclick=()=>{const d=$('#photo-dialog');d.querySelector('img').src=currentPhoto.image;d.querySelector('p').textContent=$('#unit-title').textContent+' · Ảnh chụp tầng '+photoFloor+' · '+$('#photo-heading').textContent;d.showModal();};$('#close-photo').onclick=()=>$('#photo-dialog').close();
Promise.all(['du-lieu/solaria.json','du-lieu/thuc-te-ghep.json'].map(u=>fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(u);return r.json();}))).then(([d,r])=>{
 DL=d;REAL=r;const q=new URLSearchParams(location.search);STATE.tower='ABCD'.includes(q.get('toa'))&&q.get('toa')?q.get('toa'):'B';STATE.floor=Math.max(1,Math.min(tower().so_tang,Number(q.get('tang'))||5));chooseTower(STATE.tower);
 embedpano({xml:'tour-thuc-te-ghep.xml',target:'pano',html5:'only',mobilescale:1.0,onready:k=>{K=k;const start=setInterval(()=>{if(!K.get('xml.scene'))return;clearInterval(start);chooseTower(STATE.tower);},100);}});requestAnimationFrame(frame);
}).catch(fail);
