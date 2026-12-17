/* Same-origin bridge: existing measured krpano floor polygons drive the roof plan. */
(function(){
 var target={tower:new URLSearchParams(location.search).get('face')||'B',floor:5},ready=false;
 function focus(){
  if(!window.K||!window.DL||!K.get('hotspot[tang_'+target.tower+'_3].name'))return;
  ready=true;var t=target.tower,k=target.floor;
  var changedTower=S.toa!==t;
  if(changedTower)chonToa(t);
  // Parent echoes the selection. Update only the two affected bands once.
  if(S.tang!==k){
   if(S.tang!==null)toTANG(t,S.tang,0);
   S.tang=k;toTANG(t,k,2);
  }
  if(changedTower){
   K.set('control.zoomtocursor',false);K.set('control.zoomoutcursor',false);
   var v={A:[-51,15,22],B:[22.8,14.5,29],C:[-27.6,17,30],D:[43,15,22]}[t];
   K.set('view.maxpixelzoom',4);K.call('stopall();lookat('+v.join(',')+');');
  }
 }
 // This embedded viewer has no floating HTML labels; avoid their layout reads.
 window.datNhan=window.hienNhan=window.anNhan=function(){};
 window.moTang=function(id,k){target={tower:id,floor:k};focus();parent.postMessage({type:'sr-floor',tower:id,floor:k},location.origin);};
 window.addEventListener('message',function(e){
  if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='sr-focus')return;
  if(!/^[ABCD]$/.test(e.data.tower)||!Number.isInteger(e.data.floor)||e.data.floor<1||e.data.floor>17)return;
  target={tower:e.data.tower,floor:e.data.floor};focus();
 });
 var wait=setInterval(function(){focus();if(ready){clearInterval(wait);parent.postMessage({type:'sr-face-ready'},location.origin);}},150);
})();
