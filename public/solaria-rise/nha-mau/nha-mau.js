// The original tour application and data are served from our own static archive.
const $=s=>document.querySelector(s),params=new URLSearchParams(location.search);
const homes={
 studio:{name:'Studio',url:'realsee/?can=studio&v=8'},
 '2pn':{name:'2 phòng ngủ',url:'realsee/?can=2pn&v=8'},
 '1pn':{name:'1PN+1 · CĐT',url:'xem.html?can=1pn'}
};
if(params.has('embed')){$('#back').hidden=true;document.body.classList.add('embed');}
function choose(key){
 const h=homes[key];if(!h)return;
 document.querySelectorAll('[data-home]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.home===key)));
 $('#tour').title=(key==='1pn'?'Phối cảnh CĐT · ':'Nhà mẫu · ')+h.name;
 $('#status').textContent='Đang tải tour…';$('#status').hidden=false;
 $('#tour').src=h.url;
 const url=new URL(location.href);url.searchParams.set('can',key);history.replaceState(null,'',url);
}
$('#tour').addEventListener('load',()=>{$('#status').hidden=true;});
$('#homes').onclick=e=>{const b=e.target.closest('[data-home]');if(b)choose(b.dataset.home);};
choose(homes[params.get('can')]?params.get('can'):'studio');
