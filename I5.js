/* ================= LESSON 5 : THREADS ================= */
function amdahlLab(done) {
  let stepIdx = 0;
  const info = h('div', { class: 'panel' });
  const stepsBox = h('div', { class: 'panel' });
  const slS = h('input', { type: 'range', min: 5, max: 95, step: 5, value: 25, oninput: () => { stepIdx = 0; paint(); } });
  const slN = h('input', { type: 'range', min: 1, max: 32, step: 1, value: 4, oninput: () => { stepIdx = 0; paint(); } });

  function paint() {
    const S = +slS.value / 100;
    const N = +slN.value;
    const parallel = +(1 - S).toFixed(2);
    const parTime = +(parallel / N).toFixed(4);
    const denom = +(S + parTime).toFixed(4);
    const speedup = +(1 / denom).toFixed(2);
    const maxSpeedup = +(1 / S).toFixed(2);

    info.innerHTML = `<b>Parameters:</b> Serial portion <code>S = ${(S * 100).toFixed(0)}% (${S.toFixed(2)})</code> · Cores <code>N = ${N}</code><br>
      <div class="mini"><span>Serial bottleneck (S)</span><div class="bar sm"><i style="width:${S * 100}%"></i></div></div>
      <div class="mini"><span>Parallelizable work (1 − S)</span><div class="bar sm"><i style="width:${parallel * 100}%"></i></div></div>
      <div class="cnt" style="margin-top:6px">Theoretical ceiling as N → ∞: <code>1 / S = ${maxSpeedup}×</code> (even with a million cores!).</div>`;

    const allSteps = [
      `<b>Step 1 — Formula:</b> <code>Speedup ≤ 1 / (S + (1 − S) / N)</code>`,
      `<b>Step 2 — Split the workload:</b> Serial <code>S = ${S.toFixed(2)}</code>, Parallel <code>1 − S = ${parallel.toFixed(2)}</code>`,
      `<b>Step 3 — Divide parallel work across ${N} core(s):</b> <code>${parallel.toFixed(2)} / ${N} = ${parTime}</code>`,
      `<b>Step 4 — Sum total new execution fraction:</b> <code>${S.toFixed(2)} + ${parTime} = ${denom}</code>`,
      `<b>Step 5 — Final Maximum Speedup:</b> <code>1 / ${denom} = <b>${speedup}×</b></code> (vs. theoretical max ${maxSpeedup}×)`
    ];

    stepsBox.innerHTML = stepIdx === 0
      ? '<span class="muted">Click <b>Next Step</b> below to solve Amdahl’s Law step-by-step for your slider values.</span>'
      : allSteps.slice(0, stepIdx).join('<br>');

    if (stepIdx >= allSteps.length) done();
  }

  paint();
  return h('div', null,
    h('label', { class: 'mono' }, 'Serial Portion (S %): ', slS),
    h('label', { class: 'mono' }, 'Number of Cores (N): ', slN),
    info,
    stepsBox,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: () => { if (stepIdx < 5) stepIdx++; paint(); } }, 'Next Step →'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { stepIdx = 5; paint(); } }, 'Reveal All Steps')
    ),
    h('p', { class: 'muted' }, 'Walk through all 5 calculation steps to finish the lab.')
  );
}

function threadModelsLab(done) {
  let model = 'm21', blocked = false;
  const tested = new Set();
  const stage = h('div', { class: 'panel' });
  const log = h('div', { class: 'log' });
  const say = (t, c) => log.prepend(h('div', { class: 'lg ' + (c || ''), html: t }));

  const MODELS = {
    m21: {
      name: 'Many-to-One Model',
      kCount: 1,
      multicore: 'No (only 1 kernel thread can enter the kernel/CPU at a time)',
      desc: 'Many user-level threads map onto a single kernel thread managed by a user-space library.'
    },
    o2o: {
      name: 'One-to-One Model',
      kCount: 4,
      multicore: 'Yes (true parallelism across up to 4 CPU cores; used by Linux & Windows)',
      desc: 'Each user thread maps to its own dedicated kernel thread.'
    },
    m2m: {
      name: 'Many-to-Many Model',
      kCount: 2,
      multicore: 'Yes (up to 2 kernel threads run concurrently while Multiplexing 4 user threads)',
      desc: 'Many user threads are multiplexed onto a smaller or equal pool of kernel threads.'
    }
  };

  function paint() {
    const m = MODELS[model];
    const uStates = [0, 1, 2, 3].map(i => {
      if (!blocked) return `U${i + 1}: RUN`;
      if (model === 'm21') return i === 0 ? 'U1: BLOCKED (I/O)' : `U${i + 1}: FROZEN!`;
      return i === 0 ? 'U1: BLOCKED (I/O)' : `U${i + 1}: RUNNING`;
    });
    const kStates = Array.from({ length: m.kCount }, (_, i) => {
      if (!blocked) return `K${i + 1}: ACTIVE`;
      if (model === 'm21') return 'K1: BLOCKED IN KERNEL';
      return i === 0 ? 'K1: BLOCKED (U1)' : `K${i + 1}: RUNNING`;
    });

    stage.innerHTML = `<b>${m.name}</b> · Multicore Parallelism: <b>${m.multicore}</b><br>
      <span class="muted">${m.desc}</span><br><br>
      <span class="mono"><b>User Space (4 threads):</b> [ ${uStates.join(' | ')} ]</span><br>
      <span class="mono"><b>Kernel Space (${m.kCount} thread${m.kCount > 1 ? 's' : ''}):</b> [ ${kStates.join(' | ')} ]</span>`;
  }

  function triggerIo() {
    blocked = !blocked;
    tested.add(model);
    if (blocked) {
      if (model === 'm21') {
        say('<b>Many-to-One Trap!</b> U1 made a blocking <code>read()</code> syscall. Because all 4 user threads share 1 kernel thread, the <b>entire process freezes</b>!', 't');
      } else if (model === 'o2o') {
        say('<b>One-to-One Advantage:</b> U1/K1 blocked on I/O, so the OS immediately runs U2–U4 on K2–K4 without stalling!', 'ok');
      } else {
        say('<b>Many-to-Many Flexibility:</b> U1 blocked on K1, so the user scheduler maps U2–U4 onto K2 to keep making progress!', 'ok');
      }
    } else {
      say('I/O completed; all threads resumed normal execution.');
    }
    paint();
    if (tested.size >= 3) done();
  }

  paint();
  return h('div', null,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { model = 'm21'; blocked = false; paint(); } }, 'Many-to-One'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { model = 'o2o'; blocked = false; paint(); } }, 'One-to-One'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { model = 'm2m'; blocked = false; paint(); } }, 'Many-to-Many')
    ),
    stage,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: triggerIo }, 'Simulate Blocking I/O on Thread U1')
    ),
    log,
    h('p', { class: 'muted' }, 'Test blocking I/O across all 3 multithreading models to finish the lab.')
  );
}

/* ---------- lesson definition ---------- */
registerLesson({
  id: 5,
  title: 'Threads',
  sub: 'Lightweight execution units inside a process, multicore parallelism, Amdahl’s Law, multithreading models, and threading pitfalls.',
  topics: ['Shared vs private thread state', 'Data vs task parallelism', 'Amdahl’s Law', 'Multithreading models', 'Implicit threading & issues'],
  sections: [
    {
      h: 'What is a Thread? (Shared vs. Private Resources)',
      p: [
        'A <b>thread</b> (or lightweight process) is the basic unit of CPU utilization[cite: 24]. Think of a process as a restaurant kitchen and threads as multiple chefs working inside that same kitchen at once: one chops vegetables, one grills, and one plates dishes[cite: 24].',
        'Threads within the same process <b>share</b> the <b>code (text)</b> section, <b>data</b> section (global variables), heap, and open files — which makes thread creation and context switching far cheaper than spawning full processes[cite: 8, 9, 24]. However, each thread must keep its own private execution state[cite: 8, 24]:'
      ],
      list: [
        '<b>Thread ID (TID):</b> unique identifier for the thread[cite: 8].',
        '<b>Program Counter (PC):</b> tracks which instruction <i>this</i> thread is currently executing[cite: 8, 24].',
        '<b>Register set:</b> holds the thread’s current working variables[cite: 8, 24].',
        '<b>Stack:</b> private call stack for each thread’s local variables and function calls[cite: 8, 24].'
      ],
      callout: { kind: 'tip', label: 'Benefits (R-R-E-S)', text: 'Remember the four multithreading benefits: <b>Responsiveness</b> (UI stays alive while background thread loads), <b>Resource sharing</b>, <b>Economy</b> (fast creation/switching), and <b>Scalability</b> across multiple CPU cores[cite: 9].' }
    },
    {
      h: 'Multicore Programming & Amdahl’s Law',
      p: [
        'A <b>multicore</b> system places multiple computing cores on a single chip, whereas a <b>multiprocessor</b> system uses multiple physical CPU chips[cite: 25]. On a single core, threads take turns (<i>concurrency</i>); on multiple cores, threads execute simultaneously (<i>parallelism</i>)[cite: 25].',
        '<b>Data parallelism</b> splits subsets of the same data across cores running the same operation (e.g., summing halves of an array), while <b>task parallelism</b> distributes distinct tasks/functions across cores[cite: 25, 26].',
        '<b>Amdahl’s Law</b> warns us that adding more cores has diminishing returns because of the strictly <b>serial portion ($S$)</b> of a program that cannot be parallelized[cite: 27]: $$\\text{speedup} \\le \\frac{1}{S + \\frac{1 - S}{N}}$$'
      ],
      callout: { kind: 'warn', label: 'Exam trap', text: 'If a program is 25% serial ($S = 0.25$), even with infinite cores ($N \\to \\infty$), the maximum possible speedup is $1 / 0.25 = 4\\times$[cite: 27]. Always convert percentages to decimals first!' }
    },
    {
      h: 'Multithreading Models & Libraries',
      p: [
        '<b>User-level threads</b> are managed above the kernel by a thread library, while <b>kernel-level threads</b> are scheduled directly by the OS[cite: 28]. Three models map user threads to kernel threads[cite: 28]:'
      ],
      list: [
        '<b>Many-to-One:</b> fast user-space switching, but if one thread makes a blocking system call, the <i>entire process blocks</i>, and threads cannot run in parallel on multicore CPUs[cite: 28].',
        '<b>One-to-One:</b> each user thread gets a kernel thread; true multicore parallelism and non-blocking isolation, used by <b>Windows</b> and <b>Linux</b> (via <code>clone()</code>)[cite: 28, 32].',
        '<b>Many-to-Many:</b> multiplexes many user threads onto a smaller or equal pool of kernel threads, balancing flexibility and concurrency[cite: 28].'
      ]
    },
    {
      h: 'Implicit Threading & Threading Issues',
      p: [
        'Rather than manually managing hundreds of threads, developers rely on <b>implicit threading</b> via compilers and runtimes: <b>Thread Pools</b> (pre-created worker threads that eliminate creation/destruction overhead and bound thread count), <b>OpenMP</b> (compiler directives for C/C++), and Apple’s <b>Grand Central Dispatch (GCD)</b>[cite: 30].',
        'Finally, multithreading introduces subtle OS edge cases[cite: 31]:'
      ],
      list: [
        '<b>fork() & exec():</b> UNIX systems provide two versions of <code>fork()</code> — one duplicates all threads, while another duplicates <i>only</i> the calling thread (used when <code>exec()</code> follows immediately)[cite: 31].',
        '<b>Thread Cancellation:</b> <i>asynchronous</i> cancellation kills a target thread immediately (risking locked resources), whereas <i>deferred</i> cancellation lets the thread check cancellation points and clean up safely[cite: 31].',
        '<b>Thread-Local Storage (TLS):</b> gives each thread its own private copy of static/global-like data when thread pools are used[cite: 31].'
      ]
    }
  ],
  acts: [
    { key: 'amdahl', title: 'Amdahl’s Law Step-by-Step Solver', desc: 'Adjust serial fraction (S) and core count (N) and step through the speedup equation.', lab: amdahlLab },
    { key: 'tmodels', title: 'Multithreading Models Simulator', desc: 'Compare Many-to-One, One-to-One, and Many-to-Many when a user thread blocks on I/O.', lab: threadModelsLab }
  ]
});