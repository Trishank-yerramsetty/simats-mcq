(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const TOTAL=180, DURATION=3*60*60;           // 3 hours
const COURSES=["ITA05","ITA05","CSA43"];
const REGS=["192525306 ","192525245"];
let cur=0, answers={}, marked={}, deadline=0, tick=null, started=false;

/* ---------- scale: layout designed at 1366x768 and fitted to the window / F11 at 100% browser zoom.
   Chrome zoom (Ctrl +, Ctrl -, Ctrl 0) still works: zoom is detected and applied on top of the fit. ---------- */
const ZL=[.25,.33,.5,.67,.75,.8,.9,1,1.1,1.25,1.5,1.75,2,2.5,3,4,5];
function zoomLevel(){
  const r=outerWidth/innerWidth;
  if(!(r>.2&&r<6))return 1;
  return ZL.reduce((p,c)=>Math.abs(c-r)<Math.abs(p-r)?c:p);
}
function fit(){
  const z=zoomLevel();                                   // current browser zoom
  const s=Math.min(innerWidth*z/1366,innerHeight*z/768); // fit computed from real (unzoomed) window size
  $$('.screen').forEach(e=>{e.style.zoom=s;e.style.width=(innerWidth/s)+'px';e.style.height=(innerHeight/s)+'px';e.style.right='auto';e.style.bottom='auto'});
  $$('.modal .box').forEach(e=>e.style.zoom=s);
}
addEventListener('resize',fit);fit();

/* ---------- screens ---------- */
function show(id){$$('.screen').forEach(s=>s.classList.toggle('active',s.id===id))}

/* ---------- modal / toast ---------- */
function modal(title,text,btns){
  $('#mTitle').textContent=title;$('#mText').textContent=text;
  const b=$('#mBtns');b.innerHTML='';
  btns.forEach(x=>{const e=document.createElement('button');e.textContent=x.t;e.className=x.c;e.onclick=()=>{$('#modal').classList.remove('show');x.f&&x.f()};b.appendChild(e)});
  $('#modal').classList.add('show');
}
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('show'),1800)}

/* ---------- SCREEN 1 : loading ---------- */
(function load(){
  const f=$('#loadFill'),steps=['#ls1','#ls2','#ls3'];
  let p=0;
  steps.forEach((s,i)=>setTimeout(()=>$(s).classList.add('on'),500+i*900));
  const iv=setInterval(()=>{p=Math.min(100,p+1.6);f.style.width=p+'%';
    if(p>=100){clearInterval(iv);$('#loadReady').textContent='Ready!';setTimeout(()=>show('screen2'),900)}},45);
})();

/* ---------- SCREEN 2 ---------- */
$$('.card').forEach(c=>c.addEventListener('click',()=>{
  if(c.dataset.card==='simats-mcq') startExam(); else toast('This module is not available in the practice version.');
}));
$$('[data-exit]').forEach(b=>b.addEventListener('click',openSecureExit));
function openSecureExit(){
  const input=$('#exitPassword');
  input.value='';
  $('#exitError').textContent='';
  $('#modal').classList.add('show');
  setTimeout(()=>input.focus(),50);
}
function exitAll(){
  clearInterval(tick);
  started=false;
  $('#modal').classList.remove('show');
  // Browsers generally block window.close() unless this page was opened by script.
  // Navigate to a blank page as a reliable fallback so the portal is exited.
  window.close();
  setTimeout(()=>{window.location.replace('about:blank')},100);
}
$('#exitCancel').addEventListener('click',()=>$('#modal').classList.remove('show'));
$('#resetExitPosition').addEventListener('click',()=>$('#exitPassword').focus());
$('#exitConfirm').addEventListener('click',()=>{
  const password=$('#exitPassword').value;
  if(!password.trim()){
    $('#exitError').textContent='Please enter a password to continue.';
    $('#exitPassword').focus();
    return;
  }
  // Practice version: any non-empty password is accepted, as requested.
  exitAll();
});
$('#exitPassword').addEventListener('keydown',e=>{
  if(e.key==='Enter')$('#exitConfirm').click();
});

/* ---------- SCREEN 3 ---------- */
function startExam(){
  cur=0;answers={};marked={};started=true;
  $('#exam').classList.remove('closed');
  deadline=Date.now()+DURATION*1000;
  clearInterval(tick);tick=setInterval(updateTimer,250);updateTimer();
  buildGrid();render();show('screen3');
}
function updateTimer(){
  let s=Math.max(0,Math.round((deadline-Date.now())/1000));
  const h=String(Math.floor(s/3600)).padStart(2,'0'),m=String(Math.floor(s%3600/60)).padStart(2,'0'),x=String(s%60).padStart(2,'0');
  $('#timer').textContent=`${h}:${m}:${x}`;
  if(s<=0){clearInterval(tick);started=false;
    modal('Time is up','Your examination has been submitted. You answered '+Object.keys(answers).length+' out of '+TOTAL+' questions.',[{t:'OK',c:'ok',f:()=>show('screen2')}])}
}
function buildGrid(){
  const g=$('#grid');g.innerHTML='';
  QUESTIONS.forEach((q,i)=>{const b=document.createElement('button');b.className='qb';b.id='qb'+i;
    b.innerHTML=q.id+'<span class="tk">✓</span>';b.onclick=()=>go(i);g.appendChild(b)});
}
function paintGrid(){
  QUESTIONS.forEach((q,i)=>{const b=$('#qb'+i);
    b.className='qb'+(answers[i]!==undefined?' ans':'')+(marked[i]?' mark':'')+(i===cur?' cur':'')});
  const n=Object.keys(answers).length;
  $('#progTxt').textContent=`You have completed ${n} out of ${TOTAL} questions.`;
  const pct=Math.round(n/TOTAL*100);$('#progPct').textContent=pct+'%';$('#progFill').style.width=pct+'%';
}
function go(i){cur=i;render()}
function render(){
  const q=QUESTIONS[cur];
  $('#qno').textContent=`Question ${q.id} of ${TOTAL}`;
  $('#qtext').textContent=q.question;
  const o=$('#opts');o.innerHTML='';
  q.options.forEach((t,k)=>{const d=document.createElement('div');
    d.className='opt'+(answers[cur]===k?' sel':'');
    d.innerHTML='<span class="r"></span><span class="l">'+'ABCD'[k]+'.</span><span></span>';
    d.lastChild.textContent=t;
    d.onclick=()=>{answers[cur]=k;render()};o.appendChild(d)});
  paintGrid();
  const cb=$('#qb'+cur);if(cb){const w=$('.grid-wrap');
    if(cb.offsetTop<w.scrollTop||cb.offsetTop+cb.offsetHeight>w.scrollTop+w.clientHeight)w.scrollTop=Math.floor(cur/5)*66}
}
$('#btnNext').onclick=()=>{if(cur<TOTAL-1)go(cur+1)};
$('#btnSave').onclick=()=>{
  if(marked[cur]){delete marked[cur];render();return}
  marked[cur]=true;if(cur<TOTAL-1)go(cur+1);else render();
};
$('#toggle').onclick=()=>$('#exam').classList.toggle('closed');

/* ---------- course / registration dropdowns (no arrows) ---------- */
function setupDD(listId,txtId,items,fmt){
  const ul=$(listId),txt=$(txtId);
  items.forEach(v=>{const li=document.createElement('li');li.textContent=v;li.dataset.v=v;
    li.onclick=e=>{e.stopPropagation();txt.textContent=fmt?fmt(v):v;ul.classList.remove('show');mark(ul,v)};ul.appendChild(li)});
  function mark(u,v){[...u.children].forEach(c=>c.classList.toggle('sel',c.dataset.v===v))}
  txt.addEventListener('click',e=>{e.stopPropagation();const open=ul.classList.contains('show');closeDD();
    if(!open){ul.style.left=txt.offsetLeft+'px';ul.classList.add('show')}});
}
function closeDD(){$$('.dd').forEach(d=>d.classList.remove('show'))}
setupDD('#courseDD','#courseTxt',COURSES);
setupDD('#regDD','#regTxt',REGS);
document.addEventListener('click',closeDD);
})();
