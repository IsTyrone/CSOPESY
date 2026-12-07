/* ================= LESSON 9 : VIRTUAL MEMORY ================= */
const REF_STR = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];

function runPageRepl(algo, frameCount) {
  const frames = [];
  const fifoQueue = [];
  const lastUsed = new Map();
  const steps = [];
  let faults = 0;

  REF_STR.forEach((page, idx) => {
    const hit = frames.includes(page);
    let victim = null, why = '';

    if (hit) {
      why = `Page <b>${page}</b> is already in RAM → <b>HIT</b> (0 disk I/O).`;
    } else {
      faults++;
      if (frames.length < frameCount) {
        frames.push(page);
        fifoQueue.push(page);
        why = `Page <b>${page}</b> missing → <b>PAGE FAULT #${faults}</b>; loaded into free frame.`;
      } else {
        if (algo === 'FIFO') {
          victim = fifoQueue.shift();
          fifoQueue.push(page);
          why = `<b>PAGE FAULT #${faults}</b>; evicted <b>${victim}</b> (oldest page in memory via FIFO).`;
        } else if (algo === 'LRU') {
          victim = frames.reduce((oldest, f) => lastUsed.get(f) < lastUsed.get(oldest) ? f : oldest, frames[0]);
          why = `<b>PAGE FAULT #${faults}</b>; evicted <b>${victim}</b> (Least Recently Used — last referenced at step ${lastUsed.get(victim) + 1}).`;
        } else if (algo === 'OPT') {
          const future = REF_STR.slice(idx + 1);
          victim = frames.reduce((furthest, f) => {
            const nextF = future.indexOf(f) === -1 ? Infinity : future.indexOf(f);
            const nextBest = future.indexOf(furthest) === -1 ? Infinity : future.indexOf(furthest);
            return nextF > nextBest ? f : furthest;
          }, frames[0]);
          const dist = future.indexOf(victim);
          why = `<b>PAGE FAULT #${faults}</b>; evicted <b>${victim}</b> (${dist === -1 ? 'never used again' : `not needed for ${dist + 1} steps`}).`;
        }
        frames[frames.indexOf(victim)] = page;
      }
    }
    lastUsed.set(page, idx);
    steps.push({ idx: idx + 1, page, hit, victim, snapshot: [...frames], faults, why });
  });

  return { steps, faults };
}

function pageReplLab(done) {
  let algo = 'FIFO', frameCount = 3, step = 1;
  let sim = runPageRepl(algo, frameCount);
  const tried = new Set(['FIFO']);

  const headBox = h('div', { class: 'panel' });
  const frameBox = h('div', { class: 'panel' });
  const whyBox = h('div', { class: 'panel' });
  const slFrames = h('input', {
    type: 'range', min: 3, max: 4, value: 3,
    oninput: () => { frameCount = +slFrames.value; reset(); }
  });

  function reset() {
    sim = runPageRepl(algo, frameCount);
    step = 1;
    paint();
  }

  function paint() {
    const cur = sim.steps[step - 1];
    headBox.innerHTML = `<b>Algorithm: ${algo}</b> · Physical Frames: <b>${frameCount}</b> · Progress: <b>${step}/${REF_STR.length}</b> · Faults so far: <b>${cur.faults}</b><br>
      <span class="mono">Ref String: ${REF_STR.map((p, i) => i === step - 1 ? `[<b>${p}</b>]` : p).join(' ')}</span>`;

    const slots = Array.from({ length: frameCount }, (_, i) => {
      const val = cur.snapshot[i] !== undefined ? `Page ${cur.snapshot[i]}` : 'EMPTY';
      return `<div style="display:inline-block;width:${96 / frameCount}%;border:1px solid currentColor;padding:6px;text-align:center;box-sizing:border-box;margin-right:1%">
        <span class="muted">Frame ${i}</span><br><b>${val}</b></div>`;
    }).join('');

    frameBox.innerHTML = `<b>Physical Memory Frames</b><div style="margin-top:6px">${slots}</div>`;
    whyBox.innerHTML = `<b>Step ${cur.idx} (Ref = ${cur.page}):</b> ${cur.why}` +
      (step === REF_STR.length ? `<div class="cnt" style="margin-top:6px"><b>Final Total Page Faults (${algo}, ${frameCount} frames) = ${sim.faults}</b></div>` : '');

    if (tried.size >= 2 && step >= 5) done();
  }

  paint();
  return h('div', null,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: () => { algo = 'FIFO'; tried.add('FIFO'); reset(); } }, 'FIFO'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { algo = 'LRU'; tried.add('LRU'); reset(); } }, 'LRU'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { algo = 'OPT'; tried.add('OPT'); reset(); } }, 'Optimal (OPT)')
    ),
    h('label', { class: 'mono' }, 'Frames (3 vs 4): ', slFrames),
    headBox,
    frameBox,
    whyBox,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: () => { if (step < REF_STR.length) step++; paint(); } }, 'Next Reference →'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { step = REF_STR.length; paint(); } }, 'Run All 20 Refs'),
      h('button', { class: 'btn ghost', type: 'button', onclick: reset }, 'Reset')
    ),
    h('p', { class: 'muted' }, 'Compare at least 2 replacement algorithms (notice 3 frames yields 15 faults in FIFO, 12 in LRU, and 9 in OPT!).')
  );
}

function eatThrashLab(done) {
  let stepIdx = 0, moved = 0;
  const info = h('div', { class: 'panel' });
  const stepsBox = h('div', { class: 'panel' });
  const slP = h('input', {
    type: 'range', min: 0, max: 0.01, step: 0.0005, value: 0.001,
    oninput: () => { stepIdx = 0; moved++; paint(); if (moved >= 2) done(); }
  });

  function paint() {
    const ma = 200; // 200 ns
    const pfTime = 8000000; // 8 ms = 8,000,000 ns
    const p = +slP.value;
    const eat = (1 - p) * ma + p * pfTime;
    const slowdown = (eat / ma).toFixed(1);
    const thrashing = p >= 0.005;

    info.innerHTML = `<b>Page Fault Probability p = ${(p * 100).toFixed(2)}%</b> (1 fault every ${p === 0 ? '∞' : Math.round(1 / p)} accesses)<br>
      <span class="mono">Memory Access (ma) = 200 ns | Page Fault Service = 8 ms (8,000,000 ns)</span>
      <div class="mini"><span>Effective Slowdown</span><div class="bar sm"><i style="width:${Math.min(100, (eat / 40000) * 100)}%"></i></div></div>
      <div class="cnt" style="margin-top:6px">${thrashing
        ? '<b style="color:crimson">THRASHING DANGER!</b> The CPU spends almost all its time waiting on disk page-ins/outs instead of executing code.'
        : 'Healthy locality: low page-fault rate keeps Effective Access Time near RAM speed.'}</div>`;

    const allSteps = [
      `<b>Step 1 — EAT Formula:</b> <code>EAT = (1 − p) × ma + p × page_fault_time</code>`,
      `<b>Step 2 — Plug in values:</b> <code>EAT = (1 − ${p}) × 200 ns + ${p} × 8,000,000 ns</code>`,
      `<b>Step 3 — Compute terms:</b> <code>${((1 - p) * ma).toFixed(1)} ns + ${(p * pfTime).toFixed(0)} ns</code>`,
      `<b>Step 4 — Effective Access Time:</b> <code><b>${eat.toFixed(1)} ns</b> (${(eat / 1000).toFixed(2)} µs)</code> → <b>${slowdown}× slower</b> than raw RAM!`
    ];

    stepsBox.innerHTML = stepIdx === 0
      ? '<span class="muted">Click <b>Next Step</b> to calculate Effective Access Time (EAT) step-by-step.</span>'
      : allSteps.slice(0, stepIdx).join('<br>');

    if (stepIdx >= allSteps.length) done();
  }

  paint();
  return h('div', null,
    h('label', { class: 'mono' }, 'Page Fault Rate (p): ', slP),
    info,
    stepsBox,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: () => { if (stepIdx < 4) stepIdx++; paint(); } }, 'Next Step →'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { stepIdx = 4; paint(); } }, 'Reveal Calculation')
    ),
    h('p', { class: 'muted' }, 'Calculate EAT step-by-step and adjust p to see how even a 0.1% fault rate causes a 40× slowdown.')
  );
}

/* ---------- lesson definition ---------- */
registerLesson({
  id: 9,
  title: 'Virtual Memory',
  sub: 'Demand paging, handling page faults, Copy-on-Write fork(), page replacement algorithms (FIFO, LRU, OPT), and preventing thrashing.',
  topics: ['Demand paging & page fault steps', 'Effective Access Time (EAT)', 'Copy-on-Write (COW)', 'FIFO, LRU & Optimal replacement', 'Frame allocation & thrashing'],
  sections: [
    {
      h: 'Demand Paging & Handling a Page Fault',
      p: [
        '<b>Virtual memory</b> decouples a process’s huge logical address space from physical RAM, allowing programs larger than RAM to run while increasing multiprogramming[cite: 221]. With <b>demand paging</b> (a “lazy swapper”), pages are loaded into RAM <i>only</i> when referenced during execution[cite: 225].',
        'Each page table entry has a <b>valid-invalid bit</b> (<code>v</code> = in RAM; <code>i</code> = invalid address or currently on disk)[cite: 225]. Accessing a page marked <code>i</code> triggers a <b>page fault</b> trap handled in six steps[cite: 225, 227]:'
      ],
      list: [
        '<b>1. Trap to OS</b> and <b>2. Check validity</b> (terminate if illegal address; continue if valid page on disk)[cite: 227].',
        '<b>3. Find a free frame</b> (or run a page-replacement algorithm if RAM is full)[cite: 227].',
        '<b>4. Disk I/O:</b> read the missing page from backing store into the frame[cite: 227].',
        '<b>5. Update page table</b> (set frame number and flip bit to <code>v</code>) and <b>6. Restart</b> the interrupted instruction[cite: 227].'
      ],
      callout: { kind: 'tip', label: 'Copy-on-Write (COW)', text: 'When <code>fork()</code> runs, parent and child initially share the same physical pages marked read-only (COW)[cite: 229]. The OS only duplicates a page in RAM when one of them actually writes to it — making <code>fork()</code> near-instant[cite: 229].' }
    },
    {
      h: 'Effective Access Time (EAT) & The Dirty Bit',
      p: [
        'Because disk I/O takes milliseconds while RAM takes nanoseconds, even a tiny page-fault probability $p$ tanks performance[cite: 228]: $$\\text{EAT} = (1 - p) \\times \\text{ma} + p \\times \\text{page\\_fault\\_time}$$',
        'When evicting a victim page during replacement, hardware checks the <b>modify (dirty) bit</b>[cite: 231, 233]. If the bit is <code>0</code> (clean), the page hasn’t changed since being read from disk and can simply be overwritten — cutting disk I/O in half[cite: 233].'
      ]
    },
    {
      h: 'Page Replacement Algorithms (FIFO, LRU, OPT)',
      p: [
        'When no free frames remain, the OS must pick a victim frame to evict[cite: 231]:'
      ],
      list: [
        '<b>FIFO (First-In, First-Out):</b> evicts the oldest loaded page[cite: 234]. Simple, but suffers from <b>Belady’s Anomaly</b> — adding <i>more</i> physical frames can paradoxically cause <i>more</i> page faults![cite: 234]',
        '<b>Optimal (OPT):</b> evicts the page that will not be used for the longest time in the future[cite: 238]. Guarantees minimum faults, but impossible to implement in real life (used as a benchmark)[cite: 238].',
        '<b>LRU (Least Recently Used):</b> evicts the page untouched for the longest time in the past[cite: 236]. Approximates OPT well and never suffers from Belady’s Anomaly[cite: 236].'
      ]
    },
    {
      h: 'Frame Allocation & Thrashing',
      p: [
        'Frames are distributed across processes via <b>equal allocation</b> ($m/n$) or <b>proportional allocation</b> based on process size[cite: 242]. Under <b>global replacement</b>, a process can steal frames from lower-priority processes (higher throughput), whereas <b>local replacement</b> restricts eviction to the process’s own frames[cite: 243].',
        'If a process lacks enough frames to hold its active <b>working set</b> (locality of reference), it immediately page-faults on every instruction — spending more time paging than executing[cite: 245, 246]. This collapse is called <b>thrashing</b>[cite: 245]. OSes prevent thrashing using the <b>Working-Set Model</b> (suspending processes if total frame demand $D > m$) or <b>Page-Fault Frequency (PFF)</b> bounds[cite: 246, 247].'
      ],
      callout: { kind: 'warn', label: 'Exam trap', text: 'During thrashing, CPU utilization plummets because everyone is waiting on disk I/O[cite: 245]. A naive scheduler sees low CPU usage and admits <i>even more</i> processes — making thrashing catastrophically worse![cite: 245]' }
    }
  ],
  acts: [
    { key: 'pagerepl', title: 'Page Replacement Visualizer (FIFO, LRU, OPT)', desc: 'Step through the classic 20-page reference string and watch frames, hits, and faults update live.', lab: pageReplLab },
    { key: 'eat', title: 'Effective Access Time & Thrashing Calculator', desc: 'Solve EAT step-by-step and adjust page fault probability p to observe the thrashing cliff.', lab: eatThrashLab }
  ]
});