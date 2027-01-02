/* Same shared component for every eligible article and calculator. */
(()=>{
'use strict';
const canonicalOrigin='https://gyesanbang.com',apiOrigin='https://gyesanbang-engagement.openmount4.chatgpt.site';
const preview=document.body?.dataset.engPreview==='article'&&location.origin===apiOrigin;
if(!preview&&location.origin!==canonicalOrigin)return;
const raw=document.querySelector('link[rel=canonical]')?.href;
let canonical;try{canonical=new URL(raw)}catch{return}
if(canonical.origin!==canonicalOrigin||canonical.search||canonical.hash)return;
const article=/^\/money\/[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?\/$/.test(canonical.pathname);
const oldShare=document.querySelector('.gsb-share-row'),calc=!article&&!!oldShare&&!!document.body.dataset.tool&&/^\/[a-z0-9-]+\/$/.test(canonical.pathname);
const more=article?document.querySelector('main .more'):null;
if(!(article&&more)&&!calc)return;
if(document.querySelector('[data-engagement]'))return;
const create=(tag,text,cl)=>{const e=document.createElement(tag);if(text!==null&&text!==undefined)e.textContent=text;if(cl)e.className=cl;return e};
const root=create('section',null,'gsb-engagement'+(calc?' gsb-engagement-calc gsb-share-row':''));root.dataset.engagement='';root.setAttribute('aria-label','좋아요와 공유'+(article?' 및 댓글':''));
const heart='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20.8 8.8c0 4.1-5 7.4-8.8 10.4C8.2 16.2 3.2 12.9 3.2 8.8a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/></svg>';
const shareIcon='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/></svg>';
root.innerHTML=(article?'<p class="eng-intro">계산이 다르게 나오면 댓글로 알려 주세요.</p>':'')+
 '<div class="eng-controls"><button type="button" data-reaction disabled aria-pressed="false">'+heart+'<span>좋아요</span><span data-reaction-count hidden></span></button><button type="button" data-eng-share aria-haspopup="dialog">'+shareIcon+'<span>공유하기</span><span data-share-count hidden></span></button></div>'+
 '<p class="eng-status" data-eng-status role="status"></p>'+
 '<dialog aria-labelledby="eng-dialog-title"><div class="eng-dialog-head"><h2 id="eng-dialog-title">공유하기</h2><button type="button" data-eng-close>닫기</button></div><div class="eng-share-services"><button type="button" data-eng-kakao>카카오톡</button><a data-share-service="x" target="_blank" rel="noopener noreferrer">X</a><a data-share-service="threads" target="_blank" rel="noopener noreferrer">쓰레드</a><a data-share-service="naver" target="_blank" rel="noopener noreferrer">네이버</a></div><div class="eng-controls"><button type="button" data-eng-native hidden>기기 공유하기</button><button type="button" data-eng-copy>링크 복사</button></div><label for="eng-url">공유 주소</label><input id="eng-url" class="eng-copy-url" data-copy-url readonly><p class="eng-status" data-copy-status role="status"></p><p class="eng-hint">공유 수는 링크 복사 또는 공유를 시도한 횟수를 하루에 한 번 집계해요.</p></dialog>'+
 (article?'<section class="eng-comments" id="comments" aria-labelledby="eng-comments-title"><h2 id="eng-comments-title">댓글</h2><ul data-comments-list tabindex="0" aria-label="댓글 목록"><li class="eng-empty">궁금한 점을 남겨 주세요.</li></ul><form data-comment-form><label>닉네임<input name="nickname" required maxlength="24" autocomplete="off"></label><label>댓글<textarea name="body" required maxlength="1000" rows="3"></textarea></label><input name="website" hidden tabindex="-1" autocomplete="off" aria-hidden="true"><p class="eng-hint">확인한 뒤 공개돼요. 이메일이나 전화번호는 적지 마세요.</p><button type="submit" disabled>댓글 등록</button><p role="status" class="eng-status" data-comment-status></p></form></section>':'');
if(calc)oldShare.replaceWith(root);else more.before(root);
const el=s=>root.querySelector(s),url=canonical.href,title=document.querySelector('h1')?.textContent.trim()||document.title;
const like=el('[data-reaction]'),share=el('[data-eng-share]'),likeCount=el('[data-reaction-count]'),shareCount=el('[data-share-count]'),status=el('[data-eng-status]'),dialog=el('dialog'),copyStatus=el('[data-copy-status]'),copyInput=el('[data-copy-url]');
let token=null;
try{
 const storageKey='gyesanbang-engagement-v1';const saved=localStorage.getItem(storageKey);
 if(/^[a-f0-9]{64}$/.test(saved||''))token=saved;
 else{token=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');localStorage.setItem(storageKey,token);if(localStorage.getItem(storageKey)!==token)token=null;}
}catch{token=null}
const endpoint=route=>apiOrigin+'/api/'+(preview?'preview/':'')+route+'/?article='+encodeURIComponent(canonical.pathname);
async function request(route,data){
 const res=await fetch(endpoint(route),{credentials:preview?'same-origin':'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',headers:{...(token?{'x-engagement-token':token}:{}),...(data?{'content-type':'application/json'}:{})},...(data?{method:'POST',body:JSON.stringify(data)}:{})});
 let result;try{result=await res.json()}catch{throw Error('잠시 뒤 다시 시도해 주세요.')}
 if(!res.ok)throw Error(result.error||'잠시 뒤 다시 시도해 주세요.');return result;
}
const visual=(node,n)=>{node.hidden=!Number.isSafeInteger(n)||n<=0;node.textContent=node.hidden?'':n.toLocaleString('ko-KR')};
let liked=false,busy=false;
function showLike(data){liked=data.liked===true;like.setAttribute('aria-pressed',String(liked));visual(likeCount,data.count);if(Number.isSafeInteger(data.shares))visual(shareCount,data.shares);like.disabled=!token;}
like.addEventListener('click',async()=>{if(busy||!token)return;busy=true;like.disabled=true;try{showLike(await request('like',{liked:!liked}));status.textContent=liked?'좋아요를 눌렀어요.':'좋아요를 취소했어요.'}catch(e){status.textContent=e.message}finally{busy=false;like.disabled=!token}});
let sharing=false;async function record(){if(!token||sharing)return;sharing=true;try{visual(shareCount,(await request('share',{})).count)}catch{}finally{sharing=false}}
function open(){copyStatus.textContent='';if(!dialog.open){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','')}}
function close(){if(typeof dialog.close==='function')dialog.close();else {dialog.removeAttribute('open');share.focus()}}
const native=()=>typeof navigator.share==='function';
async function nativeShare(){if(!native()){open();return}try{await navigator.share({title,url});await record();if(dialog.open)close()}catch(e){if(e.name!=='AbortError')open()}}
share.addEventListener('click',()=>{if(matchMedia('(pointer:coarse)').matches&&native())nativeShare();else open()});
el('[data-eng-close]').addEventListener('click',close);dialog.addEventListener('close',()=>share.focus());
copyInput.value=url;el('[data-eng-native]').hidden=!native();el('[data-eng-native]').addEventListener('click',nativeShare);
async function copy(){try{await navigator.clipboard.writeText(url);copyStatus.textContent='링크를 복사했어요.';await record();return true}catch{copyInput.focus();copyInput.select();copyStatus.textContent='주소를 선택했어요. 직접 복사해 주세요.';return false}}
el('[data-eng-copy]').addEventListener('click',copy);
const u=encodeURIComponent(url),t=encodeURIComponent(title);const urls={x:'https://x.com/intent/tweet?url='+u+'&text='+t,threads:'https://www.threads.com/intent/post?text='+encodeURIComponent(title+' '+url),naver:'https://share.naver.com/web/shareView?url='+u+'&title='+t};
for(const a of root.querySelectorAll('[data-share-service]')){a.href=urls[a.dataset.shareService];a.addEventListener('click',record)}
el('[data-eng-kakao]').addEventListener('click',async()=>{if(native())await nativeShare();else if(await copy())copyStatus.textContent='카카오톡 대화방에 복사한 링크를 붙여 넣어 주세요.'});
const list=article?el('[data-comments-list]'):null,form=article?el('[data-comment-form]'):null,commentStatus=article?el('[data-comment-status]'):null;
function linkText(element,body){let offset=0;for(const match of String(body).matchAll(/https?:\/\/[^\s<>"']+/gi)){element.append(document.createTextNode(body.slice(offset,match.index)));try{const u=new URL(match[0]);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error();const a=create('a',match[0]);a.href=u.href;a.target='_blank';a.rel='ugc nofollow noopener noreferrer';element.append(a)}catch{element.append(document.createTextNode(match[0]))}offset=match.index+match[0].length}element.append(document.createTextNode(body.slice(offset)))}
function time(value){try{return new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeZone:'Asia/Seoul'}).format(new Date(value))}catch{return ''}}
function commentRow(c){const row=create('li',null,'eng-comment');row.id='comment-'+c.id;const head=create('div',null,'eng-comment-meta');head.append(create('strong',c.author),create('small',time(c.created)));if(c.owner)head.append(create('small','운영자','eng-badge'));if(c.state==='pending')head.append(create('small','승인 대기 · 나에게만 표시','eng-badge'));const body=create('p',null,'eng-comment-body');linkText(body,c.body);row.append(head,body);
 if(c.canDelete&&token){const del=create('button','삭제','eng-text-button');del.type='button';del.addEventListener('click',async()=>{if(!confirm('작성한 댓글을 삭제할까요?'))return;del.disabled=true;try{const r=await request('comment',{action:'delete',id:c.id});render(r.comments);commentStatus.textContent=r.message}catch(e){commentStatus.textContent=e.message;del.disabled=false}});row.append(del)}return row;
}
function render(rows){if(!list)return;list.replaceChildren();const parents=rows.filter(c=>!c.parent);if(!parents.length){list.append(create('li','궁금한 점을 남겨 주세요.','eng-empty'));return}for(const c of parents){const row=commentRow(c),replies=rows.filter(x=>x.parent===c.id);if(replies.length){const ul=create('ul',null,'eng-replies');for(const r of replies)ul.append(commentRow(r));row.append(ul)}list.append(row)}}
if(form)form.addEventListener('submit',async e=>{e.preventDefault();if(!token)return;const b=form.querySelector('button[type=submit]');b.disabled=true;try{const fields=new FormData(form);const r=await request('comment',{action:'create',nickname:fields.get('nickname'),body:fields.get('body'),website:fields.get('website')});render(r.comments);form.elements.body.value='';commentStatus.textContent=r.message}catch(e){commentStatus.textContent=e.message}finally{b.disabled=false}});
request('state').then(d=>{showLike(d);if(article){render(d.comments||[]);form.querySelector('button[type=submit]').disabled=!token}if(!token)status.textContent='반응과 댓글을 쓰려면 브라우저 저장을 허용해 주세요.'}).catch(()=>{status.textContent='좋아요·댓글을 불러오지 못했어요. 공유는 사용할 수 있어요.';if(article)commentStatus.textContent='잠시 뒤 다시 시도해 주세요.'});
})();
