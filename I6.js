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

/* ---------- lesson definition ---------- */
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