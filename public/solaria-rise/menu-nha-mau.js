/* Separate showroom entry shared by the overview pages. */
(function(){
 const nav=document.getElementById('duoi');if(!nav||nav.querySelector('[data-nav="nm"]'))return;
 const button=document.createElement('button');button.dataset.nav='nm';button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11L12 3l9 8M5 10v11h14V10M9 21v-8h6v8"/></svg><span>Nhà mẫu</span>';nav.append(button);
 const style=document.createElement('style');style.textContent='#duoi{max-width:650px}#phu.nha-mau #phu-ten{display:none}#phu.nha-mau>.dong{top:10px;right:10px}#phu.nha-mau iframe{background:#003c4b}@media(max-width:360px){#duoi button{font-size:9px}}';document.head.append(style);
 const close=window.dongPhu,go=window.diNav;let previous='tq';
 window.moNhaMau=function(can){if(NAV!=='nm')previous=NAV;document.getElementById('anh-that').style.display='none';const f=document.getElementById('phu-khung');f.style.display='';f.title='Nhà mẫu Solaria Rise';f.src='nha-mau/?embed=1&can='+(['studio','1pn','2pn'].includes(can)?can:'studio');document.getElementById('phu').classList.add('mo','nha-mau');danhNav('nm')};
 window.dongPhu=function(){const was=NAV==='nm';document.getElementById('phu').classList.remove('nha-mau');close();if(was)danhNav(previous)};
 window.diNav=function(n){if(n==='nm'){dongPhu();moNhaMau();return}go(n)};
})();
