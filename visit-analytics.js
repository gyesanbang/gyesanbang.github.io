(function(){
'use strict';
var ORIGIN='https://gyesanbang.com';
var KEY='gyesan.visit.analytics.v1';
var ID='G-9TZE013GST'; // Set only to the owner's verified web stream after approval.
function pageInfo(canonical,href){
 try{
  var c=new URL(canonical), u=new URL(href);
  if(c.origin!==ORIGIN||u.origin!==ORIGIN||c.search||c.hash||!/^\/(?:[a-z0-9-]+\/)?$/.test(c.pathname))return null;
  if(u.pathname!==c.pathname&&u.pathname!==c.pathname+'index.html')return null;
  if(['/about/','/privacy/','/terms/','/contact/'].includes(c.pathname))return null;
  return {page_location:ORIGIN+c.pathname,page_title:c.pathname==='/'?'계산방 홈':c.pathname.slice(1,-1),page_referrer:''};
 }catch(_){return null;}
}
function mayCollect(id,choice,gpc,dnt){return /^G-[A-Z0-9]{6,16}$/.test(id)&&choice==='yes'&&!gpc&&dnt!=='1';}
if(typeof module==='object'&&module.exports){module.exports={pageInfo,mayCollect};return;}
if(!/^G-[A-Z0-9]{6,16}$/.test(ID)||location.origin!==ORIGIN)return;
var pn=document.querySelector('link[rel="canonical"]'), page=pageInfo(pn?.href,location.href);
var footer=document.querySelector('footer .footer-links');
function read(){try{return localStorage.getItem(KEY)||'';}catch(_){return '';}}
function write(v){try{localStorage.setItem(KEY,v);return localStorage.getItem(KEY)===v;}catch(_){return false;}}
var gpc=navigator.globalPrivacyControl===true,dnt=navigator.doNotTrack||window.doNotTrack;
var choice=read(),loaded=false,panel=null;
function request(){
 if(loaded||!page||!mayCollect(ID,choice,gpc,dnt))return;
 loaded=true;
 window['ga-disable-'+ID]=false;
 window.dataLayer=window.dataLayer||[];
 function gtag(){window.dataLayer.push(arguments);}
 gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
 gtag('set','allow_google_signals',false);
 gtag('set','allow_ad_personalization_signals',false);
 gtag('js',new Date());
 gtag('config',ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:page.page_location,page_referrer:'',page_title:page.page_title});
 gtag('event','page_view',Object.assign({send_to:ID},page));
 var s=document.createElement('script');s.async=true;s.referrerPolicy='no-referrer';s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(ID);document.head.appendChild(s);
}
function el(tag,txt){var n=document.createElement(tag);n.textContent=txt;return n;}
function removePanel(){if(panel){panel.remove();panel=null;}}
function setting(focus){
 if(panel){if(focus)panel.querySelector('button')?.focus();return;}
 panel=el('section','');panel.className='visit-choice';panel.setAttribute('aria-label','선택 방문 통계');
 panel.appendChild(el('strong','방문 통계 설정'));
 panel.appendChild(el('p',gpc||dnt==='1'?'브라우저 개인정보 보호 설정에 따라 선택 통계를 수집하지 않아요.':'동의하면 어떤 계산기 페이지가 쓰이는지 Google 애널리틱스로 집계해요. 입력한 숫자·파일과 주소의 검색어는 보내지 않아요.'));
 var ok=el('button','통계 허용');ok.type='button';ok.disabled=gpc||dnt==='1';
 var no=el('button','통계 사용 안 함');no.type='button';
 ok.onclick=function(){if(!write('yes')){panel.querySelector('p').textContent='브라우저가 설정 저장을 막아서 통계를 수집하지 않았어요.';return;}choice='yes';removePanel();request();toggle?.focus();};
 no.onclick=function(){write('no');choice='no';window['ga-disable-'+ID]=true;removePanel();toggle?.focus();if(loaded)location.reload();};
 var actions=el('div','');actions.append(no,ok);panel.appendChild(actions);document.body.appendChild(panel);if(focus)no.focus();
}
var toggle;
if(footer){toggle=el('button','방문 통계 설정');toggle.type='button';toggle.className='visit-setting';toggle.onclick=function(){setting(true);};footer.appendChild(toggle);}
if(choice==='yes')request();
else if(!choice&&page&&!gpc&&dnt!=='1')setting(false);
})();
