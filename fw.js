/* ================= FRAMEWORK ================= */
const $=(s,r=document)=>r.querySelector(s);
function h(t,a,...k){const e=document.createElement(t);for(const n in a||{}){const v=a[n];if(v==null||v===false)continue;if(n==='class')e.className=v;else if(n==='html')e.innerHTML=v;else if(n.slice(0,2)==='on')e.addEventListener(n.slice(2),v);else e.setAttribute(n,v===true?'':v);}
 k.flat(9).forEach(c=>{if(c==null||c===false)return;e.append(c.nodeType?c:document.createTextNode(c));});return e;}
const NS='http://www.w3.org/2000/svg';
function sv(t,a,...k){const e=document.createElementNS(NS,t);for(const n in a||{}){if(a[n]==null)continue;if(n.slice(0,2)==='on')e.addEventListener(n.slice(2),a[n]);else e.setAttribute(n,a[n]);}
 k.flat(9).forEach(c=>{if(c==null||c===false)return;e.append(c.nodeType?c:document.createTextNode(c));});return e;}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const pick=a=>a[Math.floor(Math.random()*a.length)];

/* ---------- lesson registry ---------- */
const META=[
 {id:1,title:'Introduction',sub:'What an OS is, interrupts, storage, protection',topics:['What operating systems do','Interrupts & DMA','Storage hierarchy','Kernel vs user mode','Resource management']},
 {id:2,title:'Operating System Structure',sub:'Services, system calls, linkers, kernel designs',topics:['OS services','System calls & APIs','Linkers and loaders','Monolithic, layered, microkernel','Booting & debugging']},
 {id:3,title:'I/O and Display Interfaces',sub:'Polling, interrupts, DMA, blocking vs async',topics:['Buses & controllers','Polling vs interrupts vs DMA','Blocking / non-blocking / async','Kernel I/O subsystem','Life of a read request']},
 {id:4,title:'Processes',sub:'States, PCB, scheduling queues, IPC',topics:['Process memory layout','Process states & PCB','Context switch','fork() & termination','Shared memory vs message passing']},
 {id:5,title:'Threads',sub:'Multithreading, Amdahl’s law, models',topics:['Threads vs processes','Amdahl’s Law','Many-to-one / one-to-one / many-to-many','Thread pools & implicit threading','Threading issues']},
 {id:6,title:'CPU Scheduling',sub:'FCFS, SJF, RR, priority, MLFQ',topics:['CPU–I/O burst cycle','FCFS & SJF waiting times','Exponential averaging','Round Robin & priority','Multilevel feedback queues']},
 {id:7,title:'Main Memory',sub:'Address binding, paging, TLB, page tables',topics:['Base & limit registers','Logical vs physical addresses','First/best/worst fit','Paging & the TLB','Hierarchical, hashed, inverted tables']},
 {id:8,title:'Virtual Memory',sub:'Demand paging, page replacement, thrashing',topics:['Demand paging & page faults','Effective access time','Copy-on-write','FIFO / LRU / OPT','Thrashing & working sets']},
 {id:9,title:'Synchronization Tools',sub:'Race conditions, mutexes, semaphores, monitors',topics:['Critical-section problem','Peterson’s solution','Mutex locks & spinlocks','Semaphores','Classic problems & monitors']}
];
const LIVE_LESSONS=9;
const LESSONS={};
function registerLesson(d){LESSONS[d.id]=d;}

/* ---------- progress ---------- */
let P={};try{P=JSON.parse(localStorage.getItem('os_workbook_v1')||'{}');}catch(e){}
const save=()=>{try{localStorage.setItem('os_workbook_v1',JSON.stringify(P));}catch(e){}};
const isDone=(id,k)=>!!(P[id]&&P[id][k]);
function countDone(id){const L=LESSONS[id];if(!L)return[0,0];return[L.acts.filter(a=>isDone(id,a.key)).length,L.acts.length];}
function toast(t){const e=h('div',{class:'toast'},t);document.body.append(e);setTimeout(()=>e.remove(),1900);}
function markDone(id,k){if(isDone(id,k))return false;(P[id]=P[id]||{})[k]=true;save();return true;}

/* ---------- small UI helpers ---------- */
function Slider(label,min,max,val,cb){
 const out=h('span',{class:'val'},val);
 const inp=h('input',{type:'range',min,max,value:val,'aria-label':label,oninput:()=>{out.textContent=inp.value;cb(+inp.value);}});
 const el=h('label',{class:'slider'},h('span',{class:'sl-t'},label),inp,out);
 return {el,inp,get:()=>+inp.value};
}
function Seg(items,active,cb){
 const el=h('div',{class:'seg',role:'group'});
 const btns=items.map(([v,t])=>h('button',{class:'seg-b'+(v===active?' on':''),type:'button',onclick:ev=>{btns.forEach(x=>x.classList.remove('on'));ev.currentTarget.classList.add('on');cb(v);}},t));
 el.append(...btns);
 return {el,btns};
}

/* ---------- progress rendering ---------- */
function totalActs(){return Object.values(LESSONS).reduce((s,l)=>s+l.acts.length,0);}
function totalDone(){return Object.values(LESSONS).reduce((s,l)=>s+countDone(l.id)[0],0);}
function updateProgress(){
 const all=totalActs(),done=totalDone();
 const txt=$('#ovrTxt'),bar=$('#ovrBar');
 if(txt)txt.textContent=`${done} / ${all}`;
 if(bar)bar.style.width=(all?done/all*100:0)+'%';
 Object.keys(LESSONS).forEach(id=>{
  const [d,t]=countDone(+id);const nav=$(`.nav-i[data-id="${id}"]`);
  if(nav){const s=nav.querySelector('.ni-s'),b=nav.querySelector('.bar i');if(s)s.textContent=`${d} / ${t} labs`;if(b)b.style.width=(t?d/t*100:0)+'%';}
 });
 document.querySelectorAll('.lesson-status[data-id]').forEach(el=>{
  const [d,t]=countDone(+el.dataset.id);el.textContent=d===t&&t?`✓ All ${t} labs complete`:`${d} of ${t} labs complete`;el.classList.toggle('ok',d===t&&t>0);
 });
}

/* ---------- routing / shell ---------- */
function renderNav(){
 const nav=$('#nav');nav.replaceChildren(...META.map(m=>{
  const live=m.id<=LIVE_LESSONS;
  const [d,t]=live?countDone(m.id):[0,0];
  const title=(LESSONS[m.id]&&LESSONS[m.id].title)||m.title;
  if(!live)return h('div',{class:'nav-i soon','aria-disabled':'true'},
   h('span',{class:'ni-n'},m.id),h('span',{class:'ni-b'},h('span',{class:'ni-t'},title),h('span',{class:'ni-s'},'coming soon')));
  return h('a',{class:'nav-i',href:`#/lesson/${m.id}`,'data-id':m.id},
   h('span',{class:'ni-n'},m.id),
   h('span',{class:'ni-b'},h('span',{class:'ni-t'},title),h('span',{class:'ni-s'},`${d} / ${t} labs`),h('div',{class:'bar sm'},h('i',{style:`width:${t?d/t*100:0}%`}))));
 }));
}
function setActiveNav(id){document.querySelectorAll('.nav-i').forEach(a=>a.classList.toggle('on',+a.dataset.id===id));}

function activityCard(lesson,a,i){
 const doneNow=isDone(lesson.id,a.key);
 const pill=h('span',{class:'pill'+(doneNow?' ok':'')},doneNow?'✓ done':'to do');
 const body=h('div',{class:'lab'});
 const finish=()=>{
  const fresh=markDone(lesson.id,a.key);
  pill.textContent='✓ done';pill.classList.add('ok');
  if(fresh)toast('Lab complete — progress saved.');
  updateProgress();
 };
 body.append(a.lab(finish));
 return h('section',{class:'act'},
  h('div',{class:'act-h'},h('span',{class:'act-n'},i+1),h('div',{class:'act-t'},h('h3',null,a.title),h('p',{class:'act-d'},a.desc)),pill),
  body);
}

let mathTries=0;
function typesetMath(){
 if(window.MathJax&&MathJax.typesetPromise){mathTries=0;MathJax.typesetPromise().catch(()=>{});}
 else if(mathTries++<40){setTimeout(typesetMath,250);}
}

/* ---------- read aloud (Web Speech API) ---------- */
let speaking=false,speechPaused=false,speechChunks=[],speechIdx=0,speechBtnEl=null,speechRestartEl=null,speechSession=0,speechVoice=null;
const speechSupported=()=>'speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;

function cleanForSpeech(html){
 const tmp=document.createElement('div');
 tmp.innerHTML=html||'';
 return (tmp.textContent||'')
  .replace(/\$[^$]*\$/g,' ')
  .replace(/[^\x00-\x7F]+/g,' ')
  .replace(/\s+/g,' ')
  .trim();
}

function chunkText(text,max){
 max=max||180;
 const raw=text.match(/[^.!?]+[.!?]+|\S[^.!?]*$/g)||[text];
 const pieces=[];
 raw.forEach(r=>{
  let s=r.trim();if(!s)return;
  while(s.length>max){
   let cut=s.lastIndexOf(' ',max);
   if(cut<=0)cut=max;
   pieces.push(s.slice(0,cut).trim());
   s=s.slice(cut).trim();
  }
  if(s)pieces.push(s);
 });
 const out=[];let buf='';
 pieces.forEach(p=>{
  if(!buf)buf=p;
  else if((buf+' '+p).length<=max)buf+=' '+p;
  else{out.push(buf);buf=p;}
 });
 if(buf)out.push(buf);
 return out;
}

function buildSpeechChunks(d){
 const chunks=[];
 const add=t=>{const c=cleanForSpeech(t);if(c)chunks.push(...chunkText(c));};
 add(d.title);add(d.sub);
 (d.sections||[]).forEach(s=>{
  add(s.h);
  (s.p||[]).forEach(add);
  (s.list||[]).forEach(add);
  if(s.callout)add(s.callout.text);
 });
 return chunks;
}

function pickGirlVoice(){
 const vs=(window.speechSynthesis.getVoices()||[]);
 if(!vs.length)return null;
 const en=vs.filter(v=>/^en/i.test(v.lang)||/english/i.test(v.name));
 const pool=en.length?en:vs;
 const female=/(female|woman|girl|samantha|victoria|karen|moira|tessa|fiona|zira|hazel|susan|aria|jenny|michelle|amy|emma|salli|joanna|kendra|kimberly|ivy|ruth|olivia|linda|heather|sonia|libby|natasha|clara|ava|allison|serena|nora|lisa|catherine|amber|ashley)/i;
 const male=/\b(male|man|david|guy|mark|daniel|alex|fred|george|james|ryan|thomas|eric|christopher|brian|arthur|liam|andrew|oliver|matthew|justin|danny|aaron|albert|bruce)\b/i;
 let girls=pool.filter(v=>female.test(v.name));
 if(!girls.length)girls=pool.filter(v=>!male.test(v.name));
 if(!girls.length)girls=pool;
 return girls[Math.floor(Math.random()*girls.length)];
}

function updateSpeechUI(){
 if(speechBtnEl)speechBtnEl.textContent=!speaking?'Read aloud':(speechPaused?'Resume':'Pause');
 if(speechRestartEl)speechRestartEl.hidden=!speaking;
}

function stopSpeaking(){
 speechSession++;
 speaking=false;speechPaused=false;speechChunks=[];speechIdx=0;speechVoice=null;
 if(speechSupported())window.speechSynthesis.cancel();
 updateSpeechUI();
}

function speakNextChunk(session){
 if(session!==speechSession||!speaking)return;
 if(speechIdx>=speechChunks.length){stopSpeaking();return;}
 if(!speechVoice)speechVoice=pickGirlVoice();
 const u=new SpeechSynthesisUtterance(speechChunks[speechIdx++]);
 if(speechVoice)u.voice=speechVoice;
 u.rate=1;u.pitch=1.1;
 u.onend=()=>speakNextChunk(session);
 u.onerror=()=>{if(session===speechSession&&speaking&&!speechPaused)speakNextChunk(session);};
 window.speechSynthesis.speak(u);
}

function startReading(d,keepVoice){
 const chunks=buildSpeechChunks(d);
 if(!chunks.length)return;
 if(!keepVoice||!speechVoice)speechVoice=pickGirlVoice();
 speechChunks=chunks;speechIdx=0;speaking=true;speechPaused=false;
 window.speechSynthesis.cancel();
 const session=++speechSession;
 let started=false;
 const begin=()=>{if(started||session!==speechSession)return;started=true;if(!speechVoice)speechVoice=pickGirlVoice();speakNextChunk(session);};
 if(window.speechSynthesis.getVoices().length)setTimeout(begin,0);
 else{
  try{window.speechSynthesis.addEventListener('voiceschanged',begin,{once:true});}catch(e){}
  setTimeout(begin,400);
 }
 updateSpeechUI();
}

function toggleReadAloud(d,btn){
 speechBtnEl=btn;
 if(!speaking){startReading(d,false);return;}
 if(speechPaused){
  speechPaused=false;window.speechSynthesis.resume();updateSpeechUI();
 }else{
  speechPaused=true;window.speechSynthesis.pause();updateSpeechUI();
 }
}

function renderLesson(id){
 setActiveNav(id);
 stopSpeaking();
 const main=$('#main');
 const d=LESSONS[id];
 if(!d){
  const m=META.find(x=>x.id===id)||{title:'Lesson',sub:''};
  main.replaceChildren(h('div',{class:'soon-page'},
   h('div',{class:'kicker'},`Lesson ${String(id).padStart(2,'0')}`),
   h('h1',null,m.title),
   h('p',{class:'lead'},m.sub),
   h('div',{class:'callout warn'},h('b',null,'Coming soon'),h('p',{style:'margin:6px 0 0'},'This lesson is not part of the current build. Lessons 1–3 are complete and playable.')),
   h('p',{style:'margin-top:18px'},h('a',{href:'#/lesson/1'},'← Back to Lesson 1'))));
  window.scrollTo({top:0});return;
 }
 const [dn,tt]=countDone(id);
 main.replaceChildren(
  h('div',{class:'kicker'},`Lesson ${String(id).padStart(2,'0')} · CSOPESY`),
  h('h1',null,d.title),
  h('p',{class:'lead'},d.sub),
  h('div',{class:'topics'},d.topics.map(t=>h('span',{class:'chip'},t))),
  (()=>{
   const row=h('div',{class:'read-row'},
    h('div',{class:'lesson-status'+(dn===tt&&tt?' ok':''),'data-id':id},dn===tt&&tt?`✓ All ${tt} labs complete`:`${dn} of ${tt} labs complete`));
   if(speechSupported()){
    const sb=h('button',{class:'btn ghost',type:'button',style:'font-size:12px;padding:6px 12px'},'Read aloud');
    const rb=h('button',{class:'btn ghost',type:'button',style:'font-size:12px;padding:6px 12px',hidden:true},'Restart');
    sb.addEventListener('click',()=>toggleReadAloud(d,sb));
    rb.addEventListener('click',()=>startReading(d,true));
    speechBtnEl=sb;speechRestartEl=rb;
    row.append(sb,rb);
   }
   return row;
  })(),
  ...d.sections.map(s=>h('section',{class:'sec'},
   h('h2',null,s.h),
   ...(s.p||[]).map(p=>h('p',{html:p})),
   s.list?h('ul',null,s.list.map(li=>h('li',{html:li}))):null,
   s.callout?h('div',{class:'callout '+(s.callout.kind||'tip')},h('b',null,s.callout.label),h('p',{style:'margin:6px 0 0',html:s.callout.text})):null)),
  h('div',{class:'acts-head'},h('h2',null,'Hands-on labs'),h('span',{class:'muted'},'Finish a lab to tick it off')),
  ...d.acts.map((a,i)=>activityCard(d,a,i)),
  pager(id)
 );
 updateProgress();
 typesetMath();
 window.scrollTo({top:0});
}
function pager(id){
 const prev=LESSONS[id-1],next=LESSONS[id+1];
 return h('nav',{class:'pager','aria-label':'Lesson navigation'},
  prev?h('a',{href:`#/lesson/${id-1}`},`← Lesson ${id-1}: ${prev.title}`):h('span',null,'← Start'),
  next?h('a',{href:`#/lesson/${id+1}`},`Lesson ${id+1}: ${next.title} →`):h('span',null,'End of current build'));
}

function route(){
 const m=(location.hash||'').match(/#\/lesson\/(\d+)/);
 const id=m?+m[1]:1;
 renderLesson(id);
}
function start(){
 renderNav();
 const rb=$('#resetBtn');
 if(rb)rb.addEventListener('click',()=>{
  if(!confirm('Reset all saved lab progress?'))return;
  P={};save();toast('Progress reset.');route();updateProgress();
 });
 window.addEventListener('hashchange',route);
 route();
}
