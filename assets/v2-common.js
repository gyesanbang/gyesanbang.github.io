(function(){
'use strict';
const ready=()=>{
 const share=document.querySelector('.gsb-share-row');if(share){
  const native=share.querySelector('.gsb-native-share'),copy=share.querySelector('.gsb-link-copy'),status=share.querySelector('.gsb-share-status');
  native.hidden=typeof navigator.share!=='function';
  function url(){return new URL(document.querySelector('link[rel="canonical"]')?.href||location.href).href}
  native.addEventListener('click',async()=>{try{await navigator.share({title:document.title,url:url()});status.textContent='공유했어요.'}catch(e){if(e.name!=='AbortError')status.textContent='공유할 수 없어요. 링크 복사를 이용해 주세요.'}});
  copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(url());status.textContent='링크를 복사했어요.'}catch(e){status.textContent='자동 복사가 안 돼요. 주소 ' +url()+' 를 직접 복사해 주세요.'}});
 }
 // A hash redirected from an old calculator must open its destination details.
 function openHash(){if(!location.hash)return;let e;try{e=document.getElementById(decodeURIComponent(location.hash.slice(1)))}catch(_){return}if(!e)return;
  for(let x=e;x;x=x.parentElement){if(x.tagName==='DETAILS')x.open=true}
  requestAnimationFrame(()=>e.scrollIntoView({block:'start'}));
 }
 window.addEventListener('hashchange',openHash);openHash();
 // The shared article/calculator engagement component replaces only eligible controls.
 if(document.body?.dataset&&(share||document.querySelector('main .more'))){
  const script=document.createElement('script');script.src='/assets/engagement.js';script.defer=true;document.head.append(script);
 }

};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
