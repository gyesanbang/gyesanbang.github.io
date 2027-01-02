const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const read=p=>fs.readFileSync(p,'utf8');
test('shared engagement loaded only from common site script, articles and calculators retain placement anchors',()=>{
 const script=read('assets/engagement.js'),bootstrap=read('assets/v2-common.js');
 assert.match(bootstrap,/script.src='\/assets\/engagement.js'/);
 assert.match(script,/oldShare.replaceWith\(root\);else more.before\(root\)/);
 assert.match(script,/article\?'<section class="eng-comments"/);
 assert.match(script,/data-comment-form/);
 assert.match(script,/data-reaction disabled aria-pressed="false"/);
 assert.match(script,/ugc nofollow noopener noreferrer/);
 assert.match(script,/credentials:preview\?'same-origin':'omit'/);
 assert.match(script,/x-engagement-token/);
 assert.match(script,/canonicalOrigin='https:\/\/gyesanbang.com'/);
 assert.match(script,/apiOrigin='https:\/\/gyesanbang-engagement.openmount4.chatgpt.site'/);
 const articles=fs.readdirSync('money',{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>read('money/'+x.name+'/index.html'));
 assert.equal(articles.length,12);
 for(const html of articles){assert.match(html,/class="more"/);assert.match(html,/v2-common\.js/);assert.match(html,/v2-common\.css/)}
 const calculators=fs.readdirSync('.',{withFileTypes:true}).filter(x=>x.isDirectory()&&fs.existsSync(x.name+'/index.html')).map(x=>read(x.name+'/index.html')).filter(x=>x.includes('gsb-share-row'));
 assert.equal(calculators.length,19);
 for(const html of calculators){assert.match(html,/body[^>]+data-tool="/);assert.match(html,/v2-common\.js/)}
 assert.doesNotMatch(read('index.html'),/gsb-share-row|class="more"/);
 assert.match(read('privacy/index.html'),/좋아요·공유·댓글/);
 assert.match(read('privacy/index.html'),/입력한 값과/); // calculator values explicitly remain separate
});
