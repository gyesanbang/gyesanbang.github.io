(function(){
'use strict';
var ORIGIN='https://gyesanbang.com';
var KEY='gyesan.visit.analytics.v1'; // Preserve the visitor's existing opt-out.
var TOKEN='363b589e0ad040828f7aecdd5a7de98a'; // Set only to the verified gyesanbang.com Web Analytics browser beacon token.
var BEACON='https://static.cloudflareinsights.com/beacon.min.js';
function eligible(canonical,href,referrer,origin){
 try{
  var c=new URL(canonical),u=new URL(href);
  if(c.origin!==origin||u.origin!==origin||
     c.href!==c.origin+c.pathname||u.href!==u.origin+u.pathname||
     !/^\/(?:[a-z0-9-]+\/)?$/.test(c.pathname))return false;
  if(u.pathname!==c.pathname&&u.pathname!==c.pathname+'index.html')return false;
  if(['/about/','/privacy/','/terms/','/contact/'].includes(c.pathname))return false;
  if(referrer){
   var r=new URL(referrer);
   if(!/^https?:$/.test(r.protocol)||r.href!==r.origin+r.pathname)return false;
  }
  return true;
 }catch(_){return false;}
}
function validToken(token){return typeof token==='string'&&/^[a-f0-9]{32}$/i.test(token)&&!/^0{32}$/.test(token);}
function mayCollect(token,choice,gpc,dnt){return validToken(token)&&(choice===''||choice==='yes')&&!gpc&&dnt!=='1'&&dnt!=='yes';}
if(typeof module==='object'&&module.exports){module.exports={eligible,mayCollect};return;}
if(location.origin!==ORIGIN||!validToken(TOKEN))return;
function read(){try{return window.localStorage.getItem(KEY)||'';}catch(_){return null;}}
function write(v){try{window.localStorage.setItem(KEY,v);return read()===v;}catch(_){return false;}}
var gpc=navigator.globalPrivacyControl===true,dnt=navigator.doNotTrack||window.doNotTrack||navigator.msDoNotTrack;
var allowed=eligible(document.querySelector('link[rel="canonical"]')?.href,location.href,document.referrer,ORIGIN);
var choice=read(),loaded=false;
var foot=document.querySelector('footer .footer-links');
function start(){
 if(loaded||!allowed||!mayCollect(TOKEN,choice,gpc,dnt))return;
 loaded=true;
 var script=document.createElement('script');
 script.type='module';
 script.src=BEACON;
 script.referrerPolicy='no-referrer';
 script.setAttribute('data-cf-beacon',JSON.stringify({token:TOKEN,spa:false}));
 document.head.appendChild(script);
}
if(foot){
 var button=document.createElement('button');
 button.type='button';
 button.className='visit-setting';
 function sync(){
  var browserBlock=gpc||dnt==='1'||dnt==='yes',storageBlock=choice===null;
  button.textContent=browserBlock?'방문 통계 꺼짐 (브라우저 설정)':storageBlock?'방문 통계 꺼짐 (설정 저장 제한)':choice==='no'?'방문 통계 켜기':'방문 통계 끄기';
  button.disabled=browserBlock||storageBlock;
 }
 button.onclick=function(){
  var next=choice==='no'?'yes':'no';
  if(!write(next)){if(!loaded){choice=null;sync();}return;}
  choice=next;
  sync();
  if(next==='no'&&loaded)location.reload();
  else if(next==='yes')start();
 };
 sync();foot.appendChild(button);
}
start();
})();
