/* ================= LESSON 6 : CPU SCHEDULING ================= */
const SAMPLE_PROCS = [
  { id: 'P1', at: 0, bt: 8, pr: 3 },
  { id: 'P2', at: 1, bt: 4, pr: 1 },
  { id: 'P3', at: 2, bt: 2, pr: 4 },
  { id: 'P4', at: 3, bt: 3, pr: 2 }
];

function computeSchedule(algo, quantum) {
  const procs = SAMPLE_PROCS.map(p => ({ ...p, rem: p.bt, ct: 0, wt: 0, tat: 0 }));
  const slices = [];
  let t = 0, completed = 0, rrQueue = [], inQueue = new Set();

  while (completed < procs.length) {
    const arrived = procs.filter(p => p.at <= t && p.rem > 0);
    if (algo === 'RR') {
      procs.forEach(p => {
        if (p.at <= t && p.rem > 0 && !inQueue.has(p.id)) {
          rrQueue.push(p);
          inQueue.add(p.id);
        }
      });
    }

    if (arrived.length === 0) {
      slices.push({ id: 'IDLE', start: t, end: t + 1, why: 'No processes have arrived yet; CPU sits idle.' });
      t++;
      continue;
    }

    let pick = null, runLen = 1, why = '';
    if (algo === 'FCFS') {
      arrived.sort((a, b) => a.at - b.at);
      pick = arrived[0];
      runLen = pick.rem;
      why = `<b>${pick.id}</b> arrived earliest (AT=${pick.at}) and runs non-preemptively for its full burst (${runLen} ms).`;
    } else if (algo === 'SJF') {
      arrived.sort((a, b) => a.bt - b.bt || a.at - b.at);
      pick = arrived[0];
      runLen = pick.rem;
      why = `Among ready processes [${arrived.map(p => `${p.id}:${p.bt}ms`).join(', ')}], <b>${pick.id}</b> has the shortest burst (${pick.bt} ms).`;
    } else if (algo === 'SRTF') {
      arrived.sort((a, b) => a.rem - b.rem || a.at - b.at);
      pick = arrived[0];
      runLen = 1;
      why = `At t=${t}, <b>${pick.id}</b> has the shortest remaining time (${pick.rem} ms left) among [${arrived.map(p => `${p.id}:${p.rem}`).join(', ')}].`;
    } else if (algo === 'PRIO') {
      arrived.sort((a, b) => a.pr - b.pr || a.at - b.at);
      pick = arrived[0];
      runLen = pick.rem;
      why = `<b>${pick.id}</b> holds highest priority (Priority=${pick.pr}, where 1 is highest) and runs to completion.`;
    } else if (algo === 'RR') {
      pick = rrQueue.shift();
      runLen = Math.min(quantum, pick.rem);
      why = `<b>${pick.id}</b> is at the head of the FIFO queue; gets up to quantum q=${quantum} ms (runs ${runLen} ms).`;
    }

    const start = t;
    const end = t + runLen;
    pick.rem -= runLen;
    t = end;

    if (algo === 'RR') {
      procs.forEach(p => {
        if (p.at <= t && p.rem > 0 && !inQueue.has(p.id) && p.id !== pick.id) {
          rrQueue.push(p);
          inQueue.add(p.id);
        }
      });
      if (pick.rem > 0) rrQueue.push(pick);
      else inQueue.delete(pick.id);
    }

    if (pick.rem === 0) {
      pick.ct = t;
      pick.tat = pick.ct - pick.at;
      pick.wt = pick.tat - pick.bt;
      completed++;
      why += ` <b>${pick.id} finishes at t=${t}!</b>`;
    }
    slices.push({ id: pick.id, start, end, why });
  }

  // Merge adjacent identical slices for clean display (e.g., SRTF ticks)
  const merged = [];
  for (const s of slices) {
    const prev = merged[merged.length - 1];
    if (prev && prev.id === s.id) {
      prev.end = s.end;
      prev.why = s.why;
    } else {
      merged.push({ ...s });
    }
  }
  return { procs, slices: merged };
}

function ganttSolverLab(done) {
  let algo = 'FCFS', q = 2, step = 0;
  let sched = computeSchedule(algo, q);
  const triedAlgos = new Set(['FCFS']);

  const tblBox = h('div', { class: 'panel' });
  const ganttBox = h('div', { class: 'panel' });
  const whyBox = h('div', { class: 'panel' });
  const metricsBox = h('div', { class: 'panel' });
  const qWrap = h('label', { class: 'mono', style: 'display:none' }, 'Round Robin Time Quantum (q): ');
  const qSl = h('input', {
    type: 'range', min: 1, max: 5, value: 2,
    oninput: () => { q = +qSl.value; qVal.textContent = ` ${q} ms`; resetSim(); }
  });
  const qVal = h('span', null, ' 2 ms');
  qWrap.append(qSl, qVal);

  const quizIn = h('input', { type: 'number', step: '0.01', placeholder: 'e.g. 5.25', style: 'width:110px;margin:0 8px' });
  const quizOut = h('span', { class: 'mono' });

  function resetSim() {
    sched = computeSchedule(algo, q);
    step = 0;
    quizOut.textContent = '';
    paint();
  }

  function paint() {
    tblBox.innerHTML = `<b>Workload Table</b> · Mode: <b>${algo}</b> ${algo === 'RR' ? `(q=${q})` : ''}<br>
      <span class="mono">P1 (AT=0, BT=8, Prio=3) | P2 (AT=1, BT=4, Prio=1) | P3 (AT=2, BT=2, Prio=4) | P4 (AT=3, BT=3, Prio=2)</span>`;

    const shown = sched.slices.slice(0, step);
    const totalTime = sched.slices[sched.slices.length - 1].end;

    if (shown.length === 0) {
      ganttBox.innerHTML = '<span class="muted">Click <b>Next Step</b> to build the Gantt chart one block at a time.</span>';
      whyBox.innerHTML = '<b>Scheduler Decision Log:</b> Waiting to dispatch first process at t = 0.';
    } else {
      const bars = shown.map(s => {
        const pct = ((s.end - s.start) / totalTime) * 100;
        return `<div style="display:inline-block;width:${pct}%;border:1px solid currentColor;padding:4px 2px;text-align:center;box-sizing:border-box">
          <b>${s.id}</b><br><span class="mono" style="font-size:11px">${s.start}→${s.end}</span></div>`;
      }).join('');
      ganttBox.innerHTML = `<b>Gantt Chart (${step}/${sched.slices.length} blocks)</b><div style="margin-top:6px;white-space:nowrap">${bars}</div>`;
      whyBox.innerHTML = `<b>Why this pick?</b> ${shown[shown.length - 1].why}`;
    }

    if (step >= sched.slices.length) {
      const avgWt = (sched.procs.reduce((a, p) => a + p.wt, 0) / sched.procs.length).toFixed(2);
      const avgTat = (sched.procs.reduce((a, p) => a + p.tat, 0) / sched.procs.length).toFixed(2);
      const rows = sched.procs.map(p =>
        `${p.id}: CT=${p.ct}, TAT=(${p.ct}−${p.at})=${p.tat}, WT=(${p.tat}−${p.bt})=${p.wt}`
      ).join('<br>');
      metricsBox.innerHTML = `<b>Step-by-Step Metrics (TAT = CT − AT, WT = TAT − BT)</b><br>
        <span class="mono">${rows}</span><br>
        <div class="cnt" style="margin-top:6px"><b>Average Waiting Time = ${avgWt} ms</b> · <b>Average Turnaround Time = ${avgTat} ms</b></div>`;
      if (triedAlgos.size >= 2) done();
    } else {
      metricsBox.innerHTML = '<span class="muted">Complete all Gantt chart blocks to reveal the full Turnaround & Waiting Time breakdown.</span>';
    }
  }

  function checkQuiz() {
    const avgWt = +(sched.procs.reduce((a, p) => a + p.wt, 0) / sched.procs.length).toFixed(2);
    const guess = parseFloat(quizIn.value);
    if (isNaN(guess)) { quizOut.textContent = 'Enter a number first.'; return; }
    if (Math.abs(guess - avgWt) <= 0.05) {
      quizOut.innerHTML = ` <b style="color:green">Correct! (${avgWt} ms)</b>`;
      done();
    } else {
      quizOut.innerHTML = ` <b style="color:crimson">Not quite (expected ${avgWt} ms). Remember WT = CT − AT − BT!</b>`;
    }
  }

  paint();
  const algoBtns = [
    ['FCFS', 'FCFS'],
    ['SJF', 'SJF (Non-Preemptive)'],
    ['SRTF', 'SRTF (Preemptive)'],
    ['RR', 'Round Robin'],
    ['PRIO', 'Priority']
  ].map(([code, label]) => h('button', {
    class: 'btn ghost', type: 'button', onclick: () => {
      algo = code;
      triedAlgos.add(code);
      qWrap.style.display = code === 'RR' ? 'block' : 'none';
      resetSim();
    }
  }, label));

  return h('div', null,
    h('div', { class: 'btnrow' }, ...algoBtns),
    qWrap,
    tblBox,
    ganttBox,
    whyBox,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: () => { if (step < sched.slices.length) step++; paint(); } }, 'Next Step →'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { step = sched.slices.length; paint(); } }, 'Finish Chart'),
      h('button', { class: 'btn ghost', type: 'button', onclick: resetSim }, 'Reset')
    ),
    h('div', { class: 'panel' },
      h('b', null, 'Try It Yourself: '),
      'Compute Avg Waiting Time (ms) for ', algo, ': ',
      quizIn,
      h('button', { class: 'btn ghost', type: 'button', onclick: checkQuiz }, 'Check'),
      quizOut
    ),
    metricsBox,
    h('p', { class: 'muted' }, 'Step through at least 2 scheduling algorithms (or pass the self-check) to finish the lab.')
  );
}

function expAvgLab(done) {
  const actuals = [6, 4, 6, 4, 13, 13, 13];
  const tau0 = 10;
  let moved = 0;
  const info = h('div', { class: 'panel' });
  const sl = h('input', {
    type: 'range', min: 0, max: 1, step: 0.1, value: 0.5,
    oninput: () => { moved++; paint(); if (moved >= 3) done(); }
  });

  function paint() {
    const a = +sl.value;
    let tau = tau0;
    const rows = [`n=0: Initial guess τ₀ = <b>${tau0.toFixed(2)} ms</b>`];
    actuals.forEach((tn, i) => {
      const next = +(a * tn + (1 - a) * tau).toFixed(2);
      rows.push(`n=${i + 1}: Actual t${i + 1}=${tn} ms → τ${i + 2} = ${a}(${tn}) + ${(1 - a).toFixed(1)}(${tau.toFixed(2)}) = <b>${next} ms</b>`);
      tau = next;
    });

    const meaning = a === 0
      ? '<b>α = 0:</b> Recent history is completely ignored; prediction stays frozen at τ₀.'
      : a === 1
        ? '<b>α = 1:</b> Past history is ignored; prediction simply copies the most recent burst tₙ.'
        : a > 0.5
          ? `<b>α = ${a}:</b> Weights recent bursts heavily (reacts fast to sudden spikes like 13 ms).`
          : `<b>α = ${a}:</b> Smooths out short-term spikes by trusting long-term history more.`;

    info.innerHTML = `<b>Smoothing Factor α = ${a.toFixed(1)}</b> · Formula: <code>τₙ₊₁ = α·tₙ + (1 − α)·τₙ</code><br>
      <div class="cnt" style="margin:6px 0">${meaning}</div>
      <span class="mono">${rows.join('<br>')}</span>`;
  }

  paint();
  return h('div', null,
    h('label', { class: 'mono' }, '← Trust past history (α = 0)   ·   Trust recent burst (α = 1) →', sl),
    info,
    h('p', { class: 'muted' }, 'Adjust α across at least 3 values to observe how SJF predicts future CPU bursts.')
  );
}

/* ---------- MULTICORE LAB (source: lecture "Multi-Processor Scheduling") ---------- */
const MC_PROCS=[
 {id:'P1',at:0,bt:6},{id:'P2',at:0,bt:2},{id:'P3',at:1,bt:8},
 {id:'P4',at:2,bt:2},{id:'P5',at:3,bt:3},{id:'P6',at:4,bt:1}];
const MC_COL={P1:'#F4A261',P2:'#9bd0b4',P3:'#e9b3a3',P4:'#cfc6f0',P5:'#b7d4ef',P6:'#f1e08a',SCHED:'#d8d2c8'};

function mcSim(mode,n,aff){
 const ps=MC_PROCS.map((p,i)=>({...p,idx:i,ct:0,wt:0,core:-1}));
 const cores=Array.from({length:n},()=>({free:0}));
 const slices=[];const shared=[];const priv=Array.from({length:n},()=>[]);
 let masterFree=0,assigned=0,migr=0,t=0;
 const workers=mode==='asym'?cores.map((_,i)=>i).filter(i=>i>0):cores.map((_,i)=>i);
 while(assigned<ps.length&&t<200){
  ps.filter(p=>p.at===t).forEach(p=>{
   if(mode==='priv'){priv[p.idx%n].push(p);p.home=p.idx%n;}else shared.push(p);});
  for(const c of workers){
   if(cores[c].free>t)continue;
   let p=null,why='';
   if(mode==='priv'){
    if(priv[c].length){p=priv[c].shift();why=`Core ${c} takes <b>${p.id}</b> from its <b>own private queue</b>.`;}
    else if(aff==='soft'){
     let best=-1;priv.forEach((q,i)=>{if(i!==c&&q.length&&(best<0||q.length>priv[best].length))best=i;});
     if(best>=0){p=priv[best].shift();migr++;why=`Core ${c} is idle while core ${best} has a backlog. <b>Soft affinity</b> lets it steal <b>${p.id}</b>, but the cache is cold: <b>+1 ms</b> to reload it.`;p.pen=1;}
    } else if(priv.some((q,i)=>i!==c&&q.length)){
     slices.push({core:c,id:'IDLE',start:t,end:t,why:`Core ${c} sits idle even though other cores have waiting work: <b>hard affinity</b> forbids moving processes.`,skip:true});}
   }else if(mode==='shared'){
    if(shared.length){p=shared.shift();why=`Core ${c} is free, so it picks <b>${p.id}</b> from the <b>common ready queue</b>.`;}
   }else{
    if(shared.length&&masterFree<=t){p=shared.shift();
     const s=t;masterFree=t+1;
     slices.push({core:0,id:'SCHED',start:s,end:s+1,why:`Only the <b>master core 0</b> makes scheduling decisions. It spends 1 ms dispatching <b>${p.id}</b> to worker core ${c}. Everyone else waits their turn.`});
     p.dispatch=1;why=`Worker core ${c} runs <b>${p.id}</b> after the master finishes dispatching it.`;}
   }
   if(p){const pen=p.pen||0,disp=p.dispatch||0;const st=t+disp;const run=pen+p.bt;
    slices.push({core:c,id:p.id,start:st,end:st+run,pen,why});
    p.ct=st+run;p.wt=p.ct-p.at-p.bt;p.core=c;cores[c].free=st+run;assigned++;}
  }
  t++;}
 const real=slices.filter(s=>!s.skip);
 const makespan=Math.max(...real.map(s=>s.end));
 const work=ps.reduce((a,p)=>a+p.bt,0);
 return{slices:real.sort((a,b)=>a.start-b.start||a.core-b.core),ps,makespan,util:work/(n*makespan)*100,avgWt:ps.reduce((a,p)=>a+p.wt,0)/ps.length,migr,n};}

function multicoreLab(done){
 let mode='shared',n=2,aff='hard',step=0,seen=new Set(['shared']);
 let sim=mcSim(mode,n,aff);
 const info=h('div',{class:'panel'}),lanes=h('div',{class:'panel'}),why=h('div',{class:'panel'}),res=h('div',{class:'panel'});
 const guess=h('input',{type:'number',placeholder:'ms',style:'width:90px;margin:0 8px'}),gout=h('span',{class:'mono'});
 const affWrap=h('div',{class:'btnrow',style:'display:none'});
 const affSeg=Seg([['hard','Hard affinity'],['soft','Soft affinity']],'hard',v=>{aff=v;seen.add('aff-'+v);reset();});
 affWrap.append(h('span',{class:'mono'},'Process stays on its core?'),affSeg.el);
 const nSl=Slider('Number of cores',2,4,2,()=>{n=nSl.get();reset();});
 const modeSeg=Seg([['asym','Asymmetric (master core)'],['shared','SMP: one common queue'],['priv','SMP: private queues']],'shared',m=>{mode=m;seen.add(m);affWrap.style.display=m==='priv'?'flex':'none';reset();});
 function reset(){sim=mcSim(mode,n,aff);step=0;gout.textContent='';paint();}
 function paint(){
  const desc={asym:'<b>Asymmetric multiprocessing:</b> core 0 (the master) handles all scheduling, I/O and kernel work. The other cores just run user processes.',
   shared:'<b>SMP, common ready queue:</b> every core schedules itself, picking the next process from one shared queue. This is <b>load sharing</b>.',
   priv:'<b>SMP, private queues:</b> each core has its own queue. Processes are dealt out P1→core 0, P2→core 1, … and stay there unless <b>soft affinity</b> allows an idle core to steal work.'}[mode];
  info.innerHTML=`${desc}<br><span class="mono">Workload: ${MC_PROCS.map(p=>`${p.id}(AT ${p.at}, BT ${p.bt})`).join(' · ')}. Each core runs its process to completion (FCFS, non-preemptive).</span>`;
  const shown=sim.slices.slice(0,step),T=sim.makespan;
  const rows=[];for(let c=0;c<n;c++){
   const bars=shown.filter(s=>s.core===c).map(s=>{const l=s.start/T*100,w=(s.end-s.start)/T*100;
    const penW=s.pen?`<span style="position:absolute;left:0;top:0;bottom:0;width:${s.pen/(s.end-s.start)*100}%;background:repeating-linear-gradient(45deg,#D95D39 0 4px,transparent 4px 8px);opacity:.7"></span>`:'';
    return`<div style="position:absolute;left:${l}%;width:${w}%;top:0;bottom:0;background:${MC_COL[s.id]||'#eee'};border:1.5px solid #1E1E1E;box-sizing:border-box;text-align:center;font:600 12px var(--mono);line-height:30px;overflow:hidden">${penW}<span style="position:relative">${s.id==='SCHED'?'sched':s.id}</span></div>`;}).join('');
   rows.push(`<div style="display:flex;align-items:center;gap:8px;margin:6px 0"><b class="mono" style="width:78px">Core ${c}${mode==='asym'&&c===0?' ★':''}</b><div style="position:relative;flex:1;height:32px;background:repeating-linear-gradient(90deg,transparent 0 calc(100%/${T} - 1px),rgba(0,0,0,.12) calc(100%/${T} - 1px) calc(100%/${T}))">${bars}</div></div>`);}
  lanes.innerHTML=step===0?'<span class="muted">Click <b>Next Step</b> to place one block at a time on the cores.</span>':`<b>Timeline (0 → ${T} ms)</b>${rows.join('')}${mode==='asym'?'<div class="muted">★ master core: only schedules, never runs user work here.</div>':''}${shown.some(s=>s.pen)?'<div class="muted">Striped part = cache reload penalty (1 ms).</div>':''}`;
  why.innerHTML=step===0?'<b>Why this placement?</b> Waiting for the first dispatch.':`<b>Why this placement?</b> ${shown[step-1].why}`;
  if(step>=sim.slices.length){
   res.innerHTML=`<b>Results with ${n} cores</b><br><span class="mono">${sim.ps.map(p=>`${p.id}: core ${p.core}, CT=${p.ct}, WT=${p.ct}−${p.at}−${p.bt}=${p.wt}`).join('<br>')}</span><div class="cnt" style="margin-top:6px">Finish time (makespan) = ${sim.makespan} ms · Avg waiting = ${sim.avgWt.toFixed(2)} ms · Useful CPU utilisation = ${sim.util.toFixed(0)}%${sim.migr?` · Migrations = ${sim.migr}`:''}</div>`;
   if(seen.size>=3)done();
  }else res.innerHTML='<span class="muted">Finish the timeline to see waiting times, makespan and utilisation. Try all three modes to complete this lab.</span>';}
 function check(){const g=parseFloat(guess.value);if(isNaN(g)){gout.textContent=' Enter a number first.';return;}
  if(g===sim.makespan){gout.innerHTML=` <b style="color:green">Correct! ${sim.makespan} ms.</b>`;seen.add('guess');}
  else gout.innerHTML=` <b style="color:crimson">Not quite (expected ${sim.makespan} ms). Hint: the last core to finish decides it.</b>`;}
 paint();
 return h('div',null,modeSeg.el,affWrap,nSl.el,info,lanes,why,
  h('div',{class:'btnrow'},
   h('button',{class:'btn',type:'button',onclick:()=>{if(step<sim.slices.length)step++;paint();}},'Next Step →'),
   h('button',{class:'btn ghost',type:'button',onclick:()=>{step=sim.slices.length;paint();}},'Finish Timeline'),
   h('button',{class:'btn ghost',type:'button',onclick:reset},'Reset')),
  h('div',{class:'panel'},h('b',null,'Try It Yourself: '),'When will ALL processes finish (ms)? ',guess,h('button',{class:'btn ghost',type:'button',onclick:check},'Check'),gout),
  res,
  h('p',{class:'muted'},'Tip: compare “common queue” with “private queues + hard affinity”. One core ends up with a long backlog while another sits idle. Then try soft affinity: idle cores steal work, but pay a cache-reload cost.'));}

/* ---------- flashcards ---------- */
function flashcardLab(done){
  const cards = [
    ['TAT and WT formulas?', 'TAT = Completion − Arrival. WT = TAT − Burst.'],
    ['What is the convoy effect?', 'Short processes stuck waiting behind one long CPU-bound process under FCFS.'],
    ['Why is SJF/SRTF optimal?', 'It gives the minimum average waiting time. But it needs the next burst length, which must be predicted.'],
    ['Exponential averaging formula?', 'τₙ₊₁ = α·tₙ + (1−α)·τₙ. α = 0 ignores the latest burst, α = 1 copies it.'],
    ['Effect of the Round Robin quantum?', 'Very large q → behaves like FCFS. Very small q → too many context switches.'],
    ['Starvation and aging?', 'Low-priority processes may never run. Aging gradually raises the priority of waiting processes.'],
    ['Asymmetric multiprocessing?', 'One master processor handles all scheduling, I/O and kernel activity; the others run user work.'],
    ['Symmetric multiprocessing (SMP)?', 'Each processor schedules itself, from a common ready queue or its own private queue.'],
    ['Why processor affinity?', 'Migrating a process invalidates and reloads cache on the new processor, which is costly.'],
    ['Soft vs. hard affinity?', 'Soft: the OS tries to keep the process on one processor but does not guarantee it. Hard: the process insists on not being moved.'],
    ['What is load sharing?', 'Sharing the ready queue among processors so the workload is spread evenly.']
  ];
  let i = 0, flipped = false;
  const seen = new Set();
  const card = h('div', { class: 'panel', style: 'min-height:120px;cursor:pointer;display:flex;flex-direction:column;justify-content:center' });
  const prog = h('span', { class: 'mono' });
  card.addEventListener('click', flip);

  function paint() {
    const [q, a] = cards[i];
    card.innerHTML = flipped
      ? `<b>Answer</b><div style="margin-top:6px">${a}</div>`
      : `<b>Question ${i + 1}</b><div style="margin-top:6px">${q}</div><div class="muted" style="margin-top:10px">Click the card to flip.</div>`;
    prog.textContent = `Card ${i + 1} / ${cards.length} · ${seen.size} seen`;
    if (seen.size >= cards.length) done();
  }

  function flip() {
    if (!flipped) seen.add(i);
    flipped = !flipped;
    paint();
  }

  function next() {
    i = (i + 1) % cards.length;
    flipped = false;
    paint();
  }

  paint();
  return h('div', null,
    card,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: flip }, 'Flip card'),
      h('button', { class: 'btn ghost', type: 'button', onclick: next }, 'Next card →')),
    prog,
    h('p', { class: 'muted' }, 'Flip through the whole deck to finish this lab.')
  );
}

/* ---------- matching ---------- */
function matchLab(done){
  const pairs = [
    { t: 'Dispatcher', d: 'Gives the CPU to the selected process; its delay is dispatch latency' },
    { t: 'Aging', d: 'Raises a waiting process’s priority to prevent starvation' },
    { t: 'Convoy effect', d: 'Short jobs stuck behind a long one under FCFS' },
    { t: 'Master processor', d: 'In asymmetric multiprocessing, it makes all scheduling decisions' },
    { t: 'SMP', d: 'Every processor schedules itself' },
    { t: 'Hard affinity', d: 'A process insists on staying on its current processor' },
    { t: 'Soft affinity', d: 'The OS tries, but does not promise, to keep a process on the same processor' }
  ];
  const answer = {};
  pairs.forEach(p => { answer[p.t] = p.d; });
  let selected = null, matched = 0;
  const status = h('div', { class: 'panel' }, 'Pick a term on the left, then its matching description on the right.');
  const termCol = h('div', { style: 'display:flex;flex-direction:column;gap:8px;flex:1;min-width:220px' });
  const defCol = h('div', { style: 'display:flex;flex-direction:column;gap:8px;flex:1;min-width:220px' });
  const termBtns = [], defBtns = [];

  function clearSelection() {
    if (selected) selected.classList.remove('on');
    selected = null;
  }

  function pickTerm(btn) {
    if (btn.disabled) return;
    clearSelection();
    selected = btn;
    btn.classList.add('on');
    status.innerHTML = `Selected <b>${btn.dataset.term}</b>. Now pick its description.`;
  }

  function pickDef(btn) {
    if (!selected || btn.disabled) {
      if (!selected) status.innerHTML = 'Choose a term on the left first.';
      return;
    }
    const term = selected.dataset.term;
    if (answer[term] === btn.dataset.def) {
      selected.disabled = true;
      btn.disabled = true;
      selected.style.background = 'var(--forest-s)';
      btn.style.background = 'var(--forest-s)';
      selected.style.opacity = btn.style.opacity = '.7';
      matched++;
      status.innerHTML = `<b>Correct!</b> ${term} — ${btn.dataset.def}`;
      clearSelection();
      if (matched === pairs.length) done();
    } else {
      btn.style.background = 'var(--terra-s)';
      setTimeout(() => { btn.style.background = ''; }, 650);
      status.innerHTML = '<b>Not quite.</b> That description belongs to a different term.';
    }
  }

  shuffle(pairs.map(p => p.t)).forEach(t => {
    const b = h('button', { class: 'btn ghost', type: 'button', style: 'text-align:left', 'data-term': t }, t);
    b.addEventListener('click', () => pickTerm(b));
    termBtns.push(b);
    termCol.append(b);
  });
  shuffle(pairs.map(p => p.d)).forEach(d => {
    const b = h('button', { class: 'btn ghost', type: 'button', style: 'text-align:left', 'data-def': d }, d);
    b.addEventListener('click', () => pickDef(b));
    defBtns.push(b);
    defCol.append(b);
  });

  return h('div', null,
    status,
    h('div', { style: 'display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start' },
      h('div', { style: 'flex:1;min-width:220px' }, h('div', { class: 'mono', style: 'margin-bottom:6px' }, 'Terms'), termCol),
      h('div', { style: 'flex:1;min-width:220px' }, h('div', { class: 'mono', style: 'margin-bottom:6px' }, 'Descriptions'), defCol)),
    h('p', { class: 'muted' }, 'Match all seven pairs to finish this lab.')
  );
}

/* ---------- lesson definition ---------- */
registerLesson({
  id: 6,
  title: 'CPU Scheduling',
  sub: 'How the short-term scheduler picks the next Ready process, FCFS/SJF/SRTF/RR/Priority, Gantt charts, burst prediction, and scheduling on multiple cores.',
  topics: ['CPU-I/O burst cycle & dispatcher', 'Scheduling criteria & formulas', 'FCFS, SJF, SRTF, Round Robin & Priority', 'MLFQ & multiprocessor affinity', 'Exponential averaging'],
  sections: [
    {
      h: 'CPU-I/O bursts, preemption and the dispatcher',
      p: [
        'Processes alternate between <b>CPU bursts</b> (computing) and <b>I/O bursts</b> (waiting). CPU-bound processes have a few long CPU bursts; I/O-bound ones have many short ones.',
        'Scheduling decisions happen when a process goes Running→Waiting, Running→Ready, Waiting→Ready, or terminates. If only the first and last cases trigger scheduling it is <b>non-preemptive</b>; otherwise <b>preemptive</b>. The <b>dispatcher</b> hands the CPU to the chosen process (context switch, user mode, jump to saved PC). Its delay is <b>dispatch latency</b>.'
      ],
      callout: { kind: 'tip', label: 'Analogy', text: 'A kitchen with one stove. Cooks (processes) alternate between stirring (CPU) and waiting for water to boil (I/O). The head chef (scheduler) decides who gets the stove next, and the dispatcher is the helper who swaps the pots. Keeping the stove busy while pots wait is the entire point of multiprogramming.' }
    },
    {
      h: 'Scheduling criteria and formulas',
      p: ['Good schedulers maximise CPU utilisation and throughput, and minimise the time metrics below.'],
      list: [
        '<b>Turnaround time</b>: TAT = CT − AT',
        '<b>Waiting time</b>: WT = TAT − BT',
        '<b>Response time</b>: arrival until the first response'
      ],
      callout: { kind: 'warn', label: 'Analogy & exam trap', text: 'At a deli: turnaround is the time from taking a ticket to leaving with food, waiting is time just standing in line, response is how soon someone first says “hi, I’ll help you”. Always subtract the arrival time AT, or your numbers will be off whenever processes arrive late.' }
    },
    {
      h: 'The core algorithms',
      p: ['Each algorithm trades off simplicity, average waiting time, fairness, and overhead:'],
      list: [
        '<b>FCFS:</b> non-preemptive FIFO; suffers the <b>convoy effect</b>.',
        '<b>SJF / SRTF:</b> optimal average waiting time; SRTF is the preemptive version.',
        '<b>Round Robin:</b> a time quantum <i>q</i> per turn; large q behaves like FCFS, tiny q wastes time on context switches.',
        '<b>Priority:</b> highest priority first; low ones can <b>starve</b>, fixed by <b>aging</b>.',
        '<b>Burst prediction:</b> τ<sub>n+1</sub> = α·t<sub>n</sub> + (1−α)·τ<sub>n</sub>'
      ],
      callout: { kind: 'tip', label: 'Analogy', text: 'FCFS = a single checkout line. SJF = “express lane for small baskets”. Round Robin = everyone gets two minutes with the teacher, then goes to the back of the line. Priority = VIP line, with aging as a rule that long-waiting guests eventually get bumped up.' }
    },
    {
      h: 'Multilevel queues and feedback',
      p: [
        '<b>MLQ</b> splits processes permanently into queues (system, interactive, batch). <b>MLFQ</b> lets processes move: CPU hogs sink to lower queues with bigger quanta, while I/O-bound and long-waiting ones stay high or rise. It adapts to behaviour and prevents starvation.'
      ],
      callout: { kind: 'tip', label: 'Analogy', text: 'An airport with several security lines. Frequent short trips go through the fast lane; if you turn out to be slow, you get moved to the slow lane, and if you wait too long, you are moved up again. This is the closest to what modern OSes really do.' }
    },
    {
      h: 'Scheduling on multiple cores',
      p: [
        'With several processors (assumed <b>homogeneous</b>: all identical), the ready queue must be shared so the load is spread (<b>load sharing</b>).'
      ],
      list: [
        '<b>Asymmetric multiprocessing:</b> one <i>master</i> processor makes all scheduling, I/O and kernel decisions. Simple, but it is a bottleneck.',
        '<b>Symmetric multiprocessing (SMP):</b> every processor schedules itself, from a <b>common ready queue</b> or from its own <b>private queue</b>.',
        '<b>Processor affinity:</b> moving a process to another processor means invalidating and reloading caches, so SMP systems try to avoid migration. <b>Soft affinity</b> tries but does not guarantee; <b>hard affinity</b> lets the process insist on staying.'
      ],
      callout: { kind: 'tip', label: 'Analogy', text: 'Several cashiers at a supermarket. Asymmetric: one head cashier decides who goes to which till, and everyone waits for her. SMP common queue: one long line that feeds whichever till frees up. Private queues: each till has its own line, so one can be empty while another is huge. Affinity is the cashier who already knows your coupons: moving you to another till means starting over.' }
    }
  ],
  acts: [
    { key: 'gantt', title: 'Gantt solver', desc: 'Step through FCFS, SJF, SRTF, Round Robin and Priority one block at a time and check your waiting-time math.', lab: ganttSolverLab },
    { key: 'expavg', title: 'Burst predictor', desc: 'Slide α between 0 and 1 and watch the estimate chase the real CPU bursts.', lab: expAvgLab },
    { key: 'multicore', title: 'Multicore lab', desc: 'Compare asymmetric multiprocessing, a common SMP queue, and private queues with hard or soft affinity on 2–4 cores.', lab: multicoreLab },
    { key: 'cards', title: 'Flashcards', desc: 'Flip through the key scheduling definitions until every card in the deck has been seen.', lab: flashcardLab },
    { key: 'match', title: 'Matching', desc: 'Pair each scheduling term with its correct description.', lab: matchLab }
  ]
});

/* ================= LESSON 6 : CPU SCHEDULING ================= old  
const SAMPLE_PROCS = [
  { id: 'P1', at: 0, bt: 8, pr: 3 },
  { id: 'P2', at: 1, bt: 4, pr: 1 },
  { id: 'P3', at: 2, bt: 2, pr: 4 },
  { id: 'P4', at: 3, bt: 3, pr: 2 }
];

function computeSchedule(algo, quantum) {
  const procs = SAMPLE_PROCS.map(p => ({ ...p, rem: p.bt, ct: 0, wt: 0, tat: 0 }));
  const slices = [];
  let t = 0, completed = 0, rrQueue = [], inQueue = new Set();

  while (completed < procs.length) {
    const arrived = procs.filter(p => p.at <= t && p.rem > 0);
    if (algo === 'RR') {
      procs.forEach(p => {
        if (p.at <= t && p.rem > 0 && !inQueue.has(p.id)) {
          rrQueue.push(p);
          inQueue.add(p.id);
        }
      });
    }

    if (arrived.length === 0) {
      slices.push({ id: 'IDLE', start: t, end: t + 1, why: 'No processes have arrived yet; CPU sits idle.' });
      t++;
      continue;
    }

    let pick = null, runLen = 1, why = '';
    if (algo === 'FCFS') {
      arrived.sort((a, b) => a.at - b.at);
      pick = arrived[0];
      runLen = pick.rem;
      why = `<b>${pick.id}</b> arrived earliest (AT=${pick.at}) and runs non-preemptively for its full burst (${runLen} ms).`;
    } else if (algo === 'SJF') {
      arrived.sort((a, b) => a.bt - b.bt || a.at - b.at);
      pick = arrived[0];
      runLen = pick.rem;
      why = `Among ready processes [${arrived.map(p => `${p.id}:${p.bt}ms`).join(', ')}], <b>${pick.id}</b> has the shortest burst (${pick.bt} ms).`;
    } else if (algo === 'SRTF') {
      arrived.sort((a, b) => a.rem - b.rem || a.at - b.at);
      pick = arrived[0];
      runLen = 1;
      why = `At t=${t}, <b>${pick.id}</b> has the shortest remaining time (${pick.rem} ms left) among [${arrived.map(p => `${p.id}:${p.rem}`).join(', ')}].`;
    } else if (algo === 'PRIO') {
      arrived.sort((a, b) => a.pr - b.pr || a.at - b.at);
      pick = arrived[0];
      runLen = pick.rem;
      why = `<b>${pick.id}</b> holds highest priority (Priority=${pick.pr}, where 1 is highest) and runs to completion.`;
    } else if (algo === 'RR') {
      pick = rrQueue.shift();
      runLen = Math.min(quantum, pick.rem);
      why = `<b>${pick.id}</b> is at the head of the FIFO queue; gets up to quantum q=${quantum} ms (runs ${runLen} ms).`;
    }

    const start = t;
    const end = t + runLen;
    pick.rem -= runLen;
    t = end;

    if (algo === 'RR') {
      procs.forEach(p => {
        if (p.at <= t && p.rem > 0 && !inQueue.has(p.id) && p.id !== pick.id) {
          rrQueue.push(p);
          inQueue.add(p.id);
        }
      });
      if (pick.rem > 0) rrQueue.push(pick);
      else inQueue.delete(pick.id);
    }

    if (pick.rem === 0) {
      pick.ct = t;
      pick.tat = pick.ct - pick.at;
      pick.wt = pick.tat - pick.bt;
      completed++;
      why += ` <b>${pick.id} finishes at t=${t}!</b>`;
    }
    slices.push({ id: pick.id, start, end, why });
  }

  // Merge adjacent identical slices for clean display (e.g., SRTF ticks)
  const merged = [];
  for (const s of slices) {
    const prev = merged[merged.length - 1];
    if (prev && prev.id === s.id) {
      prev.end = s.end;
      prev.why = s.why;
    } else {
      merged.push({ ...s });
    }
  }
  return { procs, slices: merged };
}

function ganttSolverLab(done) {
  let algo = 'FCFS', q = 2, step = 0;
  let sched = computeSchedule(algo, q);
  const triedAlgos = new Set(['FCFS']);

  const tblBox = h('div', { class: 'panel' });
  const ganttBox = h('div', { class: 'panel' });
  const whyBox = h('div', { class: 'panel' });
  const metricsBox = h('div', { class: 'panel' });
  const qWrap = h('label', { class: 'mono', style: 'display:none' }, 'Round Robin Time Quantum (q): ');
  const qSl = h('input', {
    type: 'range', min: 1, max: 5, value: 2,
    oninput: () => { q = +qSl.value; qVal.textContent = ` ${q} ms`; resetSim(); }
  });
  const qVal = h('span', null, ' 2 ms');
  qWrap.append(qSl, qVal);

  const quizIn = h('input', { type: 'number', step: '0.01', placeholder: 'e.g. 5.25', style: 'width:110px;margin:0 8px' });
  const quizOut = h('span', { class: 'mono' });

  function resetSim() {
    sched = computeSchedule(algo, q);
    step = 0;
    quizOut.textContent = '';
    paint();
  }

  function paint() {
    tblBox.innerHTML = `<b>Workload Table</b> · Mode: <b>${algo}</b> ${algo === 'RR' ? `(q=${q})` : ''}<br>
      <span class="mono">P1 (AT=0, BT=8, Prio=3) | P2 (AT=1, BT=4, Prio=1) | P3 (AT=2, BT=2, Prio=4) | P4 (AT=3, BT=3, Prio=2)</span>`;

    const shown = sched.slices.slice(0, step);
    const totalTime = sched.slices[sched.slices.length - 1].end;

    if (shown.length === 0) {
      ganttBox.innerHTML = '<span class="muted">Click <b>Next Step</b> to build the Gantt chart one block at a time.</span>';
      whyBox.innerHTML = '<b>Scheduler Decision Log:</b> Waiting to dispatch first process at t = 0.';
    } else {
      const bars = shown.map(s => {
        const pct = ((s.end - s.start) / totalTime) * 100;
        return `<div style="display:inline-block;width:${pct}%;border:1px solid currentColor;padding:4px 2px;text-align:center;box-sizing:border-box">
          <b>${s.id}</b><br><span class="mono" style="font-size:11px">${s.start}→${s.end}</span></div>`;
      }).join('');
      ganttBox.innerHTML = `<b>Gantt Chart (${step}/${sched.slices.length} blocks)</b><div style="margin-top:6px;white-space:nowrap">${bars}</div>`;
      whyBox.innerHTML = `<b>Why this pick?</b> ${shown[shown.length - 1].why}`;
    }

    if (step >= sched.slices.length) {
      const avgWt = (sched.procs.reduce((a, p) => a + p.wt, 0) / sched.procs.length).toFixed(2);
      const avgTat = (sched.procs.reduce((a, p) => a + p.tat, 0) / sched.procs.length).toFixed(2);
      const rows = sched.procs.map(p =>
        `${p.id}: CT=${p.ct}, TAT=(${p.ct}−${p.at})=${p.tat}, WT=(${p.tat}−${p.bt})=${p.wt}`
      ).join('<br>');
      metricsBox.innerHTML = `<b>Step-by-Step Metrics (TAT = CT − AT, WT = TAT − BT)</b><br>
        <span class="mono">${rows}</span><br>
        <div class="cnt" style="margin-top:6px"><b>Average Waiting Time = ${avgWt} ms</b> · <b>Average Turnaround Time = ${avgTat} ms</b></div>`;
      if (triedAlgos.size >= 2) done();
    } else {
      metricsBox.innerHTML = '<span class="muted">Complete all Gantt chart blocks to reveal the full Turnaround & Waiting Time breakdown.</span>';
    }
  }

  function checkQuiz() {
    const avgWt = +(sched.procs.reduce((a, p) => a + p.wt, 0) / sched.procs.length).toFixed(2);
    const guess = parseFloat(quizIn.value);
    if (isNaN(guess)) { quizOut.textContent = 'Enter a number first.'; return; }
    if (Math.abs(guess - avgWt) <= 0.05) {
      quizOut.innerHTML = ` <b style="color:green">Correct! (${avgWt} ms)</b>`;
      done();
    } else {
      quizOut.innerHTML = ` <b style="color:crimson">Not quite (expected ${avgWt} ms). Remember WT = CT − AT − BT!</b>`;
    }
  }

  paint();
  const algoBtns = [
    ['FCFS', 'FCFS'],
    ['SJF', 'SJF (Non-Preemptive)'],
    ['SRTF', 'SRTF (Preemptive)'],
    ['RR', 'Round Robin'],
    ['PRIO', 'Priority']
  ].map(([code, label]) => h('button', {
    class: 'btn ghost', type: 'button', onclick: () => {
      algo = code;
      triedAlgos.add(code);
      qWrap.style.display = code === 'RR' ? 'block' : 'none';
      resetSim();
    }
  }, label));

  return h('div', null,
    h('div', { class: 'btnrow' }, ...algoBtns),
    qWrap,
    tblBox,
    ganttBox,
    whyBox,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: () => { if (step < sched.slices.length) step++; paint(); } }, 'Next Step →'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { step = sched.slices.length; paint(); } }, 'Finish Chart'),
      h('button', { class: 'btn ghost', type: 'button', onclick: resetSim }, 'Reset')
    ),
    h('div', { class: 'panel' },
      h('b', null, 'Try It Yourself: '),
      'Compute Avg Waiting Time (ms) for ', algo, ': ',
      quizIn,
      h('button', { class: 'btn ghost', type: 'button', onclick: checkQuiz }, 'Check'),
      quizOut
    ),
    metricsBox,
    h('p', { class: 'muted' }, 'Step through at least 2 scheduling algorithms (or pass the self-check) to finish the lab.')
  );
}

function expAvgLab(done) {
  const actuals = [6, 4, 6, 4, 13, 13, 13];
  const tau0 = 10;
  let moved = 0;
  const info = h('div', { class: 'panel' });
  const sl = h('input', {
    type: 'range', min: 0, max: 1, step: 0.1, value: 0.5,
    oninput: () => { moved++; paint(); if (moved >= 3) done(); }
  });

  function paint() {
    const a = +sl.value;
    let tau = tau0;
    const rows = [`n=0: Initial guess τ₀ = <b>${tau0.toFixed(2)} ms</b>`];
    actuals.forEach((tn, i) => {
      const next = +(a * tn + (1 - a) * tau).toFixed(2);
      rows.push(`n=${i + 1}: Actual t${i + 1}=${tn} ms → τ${i + 2} = ${a}(${tn}) + ${(1 - a).toFixed(1)}(${tau.toFixed(2)}) = <b>${next} ms</b>`);
      tau = next;
    });

    const meaning = a === 0
      ? '<b>α = 0:</b> Recent history is completely ignored; prediction stays frozen at τ₀.'
      : a === 1
        ? '<b>α = 1:</b> Past history is ignored; prediction simply copies the most recent burst tₙ.'
        : a > 0.5
          ? `<b>α = ${a}:</b> Weights recent bursts heavily (reacts fast to sudden spikes like 13 ms).`
          : `<b>α = ${a}:</b> Smooths out short-term spikes by trusting long-term history more.`;

    info.innerHTML = `<b>Smoothing Factor α = ${a.toFixed(1)}</b> · Formula: <code>τₙ₊₁ = α·tₙ + (1 − α)·τₙ</code><br>
      <div class="cnt" style="margin:6px 0">${meaning}</div>
      <span class="mono">${rows.join('<br>')}</span>`;
  }

  paint();
  return h('div', null,
    h('label', { class: 'mono' }, '← Trust past history (α = 0)   ·   Trust recent burst (α = 1) →', sl),
    info,
    h('p', { class: 'muted' }, 'Adjust α across at least 3 values to observe how SJF predicts future CPU bursts.')
  );
}


registerLesson({
  id: 6,
  title: 'CPU Scheduling',
  sub: 'How the short-term scheduler picks the next Ready process, preemptive vs non-preemptive algorithms, Gantt charts, and burst prediction.',
  topics: ['CPU-I/O burst cycle & dispatcher', 'Scheduling criteria & formulas', 'FCFS, SJF, SRTF, Round Robin & Priority', 'MLFQ & multiprocessor affinity', 'Exponential averaging'],
  sections: [
    {
      h: 'CPU-I/O Burst Cycle, Preemption & The Dispatcher',
      p: [
        'Processes alternate between bursts of CPU computation and bursts of waiting for I/O[cite: 38]. <b>CPU-bound</b> processes have a few long CPU bursts, while <b>I/O-bound</b> processes have many short CPU bursts[cite: 38].',
        'Scheduling decisions happen when a process switches from: (1) Running → Waiting, (2) Running → Ready (interrupt), (3) Waiting → Ready (I/O done), or (4) Terminates[cite: 39]. If scheduling only occurs at (1) and (4), it is <b>non-preemptive</b> (cooperative); if it can interrupt a running process at (2) or (3), it is <b>preemptive</b>[cite: 39, 40].',
        'Once the scheduler picks a process, the <b>dispatcher</b> gives it the CPU by performing a context switch, switching to user mode, and jumping to the saved PC[cite: 41]. The time this takes is <b>dispatch latency</b> (pure overhead)[cite: 41].'
      ]
    },
    {
      h: 'Scheduling Criteria & Exam Formulas',
      p: [
        'Good schedulers <b>maximize</b> CPU utilization (keep CPU busy) and throughput (jobs finished per second), while <b>minimizing</b> three time metrics[cite: 44]:'
      ],
      list: [
        '<b>Turnaround Time (TAT):</b> total time from arrival to completion — <code>TAT = Completion Time (CT) − Arrival Time (AT)</code>[cite: 44].',
        '<b>Waiting Time (WT):</b> total time spent sitting idle in the ready queue — <code>WT = TAT − Burst Time (BT)</code>[cite: 44].',
        '<b>Response Time:</b> time from arrival until the <i>first</i> CPU response (crucial for interactive apps, distinct from completion time)[cite: 44].'
      ],
      callout: { kind: 'warn', label: 'Exam trap', text: 'Always subtract <b>Arrival Time (AT)</b>! Students frequently forget AT when calculating Turnaround Time and Waiting Time for staggered arrivals.' }
    },
    {
      h: 'Core CPU Scheduling Algorithms',
      p: [
        'Each algorithm trades off simplicity, average waiting time, fairness, and overhead[cite: 68]:'
      ],
      list: [
        '<b>FCFS (First-Come, First-Served):</b> non-preemptive FIFO queue[cite: 46]. Suffers from the <b>convoy effect</b> — short processes get stuck waiting behind one massive CPU-bound process[cite: 46].',
        '<b>SJF (Shortest Job First) & SRTF (Shortest Remaining Time First):</b> provably optimal for minimum average waiting time[cite: 49, 53]. <b>SRTF</b> is the preemptive version: if a new arrival has a shorter remaining burst than the running process, it preempts immediately[cite: 53].',
        '<b>Round Robin (RR):</b> preemptive time-sharing using a circular FIFO queue and a fixed <b>time quantum ($q$)</b>[cite: 54]. If $q$ is too large, RR degenerates into FCFS; if $q$ is too small, context-switch overhead ruins throughput[cite: 54].',
        '<b>Priority Scheduling:</b> runs highest-priority process first[cite: 56]. Causes <b>starvation</b> (indefinite blocking) of low-priority jobs, solved via <b>aging</b> (gradually boosting priority the longer a process waits)[cite: 56].'
      ],
      callout: { kind: 'tip', label: 'Burst prediction', text: 'Because future CPU burst lengths aren’t known in advance, SJF estimates them via <b>exponential averaging</b>: $\\tau_{n+1} = \\alpha t_n + (1 - \\alpha)\\tau_n$, where $0 \\le \\alpha \\le 1$ controls how fast the estimate reacts to the latest burst $t_n$[cite: 49, 51].' }
    },
    {
      h: 'Multilevel Queues & Multiprocessor Scheduling',
      p: [
        '<b>Multilevel Queue (MLQ)</b> partitions processes permanently into separate priority queues (e.g., system, interactive, batch)[cite: 60, 61]. <b>Multilevel Feedback Queue (MLFQ)</b> is the most flexible modern approach: processes move dynamically between queues — CPU hogs sink to lower queues with larger quantums, while I/O-bound and aging processes stay in or rise to high-priority queues[cite: 62, 63].',
        'In <b>Symmetric Multiprocessing (SMP)</b>, each core schedules itself[cite: 65]. To avoid flushing warm CPU caches, OSes use <b>processor affinity</b> (<i>soft affinity</i> tries to keep a process on the same core; <i>hard affinity</i> locks it there)[cite: 65].'
      ]
    }
  ],
  acts: [
    { key: 'gantt', title: 'Interactive Gantt Chart & Step-by-Step Solver', desc: 'Step through FCFS, SJF, SRTF, Round Robin, and Priority block-by-block and verify your Waiting Time math.', lab: ganttSolverLab },
    { key: 'expavg', title: 'Exponential Averaging Burst Predictor', desc: 'Slide α between 0 and 1 to see how τₙ₊₁ tracks sudden spikes in CPU burst times.', lab: expAvgLab }
  ]
});

*/