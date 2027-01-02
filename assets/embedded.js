/* Same-origin component resizing; no analytics, no external requests. */
(function(){
 function fit(frame){
   try{
     const root=frame.contentDocument.body;
     const set=()=>{const h=Math.ceil(Math.max(root.scrollHeight,root.getBoundingClientRect().height))+2;if(h>0)frame.style.height=h+'px'};
     set();new frame.contentWindow.ResizeObserver(set).observe(root);
   }catch(_){}
 }
 document.querySelectorAll('iframe[data-gsb-embed]').forEach(frame=>{frame.addEventListener('load',()=>fit(frame));if(frame.contentDocument?.readyState==='complete')fit(frame)});
})();
