/* ================= LESSON 7 : SYNCHRONIZATION TOOLS ================= */
function raceMutexLab(done) {
  let balance = 1000, useMutex = false, busy = false;
  let didRace = false, didSafe = false;
  const view = h('div', { class: 'panel' });
  const log = h('div', { class: 'log' });
  const say = (t, c) => log.prepend(h('div', { class: 'lg ' + (c || ''), html: t }));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const chk = () => { if (didRace && didSafe) done(); };

  function paint(p1 = 'IDLE', p2 = 'IDLE', lockOwner = 'FREE') {
    view.innerHTML = `<b>Shared Bank Balance:</b> <code>₱${balance}</code> · Protection: <b>${useMutex ? 'Mutex Lock ON' : 'Unprotected (Race Condition)'}</b> · Lock: <code>${lockOwner}</code><br>
      <span class="mono">Thread A (+₱500 deposit): ${p1} | Thread B (−₱300 withdraw): ${p2}</span>`;
  }

  async function runSim() {
    if (busy) return;
    busy = true;
    balance = 1000;
    if (!useMutex) {
      paint('Reading balance (1000)', 'IDLE');
      say('<b>Thread A</b> enters critical section and reads <code>balance = 1000</code>.');
      await wait(650);
      paint('Holding regA = 1000 (PREEMPTED!)', 'Reading balance (1000)');
      say('<b>Context Switch!</b> Before Thread A writes back, <b>Thread B</b> reads stale <code>balance = 1000</code>.', 't');
      await wait(700);
      balance = 1000 - 300;
      paint('Waiting...', 'Wrote 700 & exited');
      say('<b>Thread B</b> computes <code>1000 − 300 = 700</code> and writes <code>balance = 700</code>.');
      await wait(700);
      balance = 1000 + 500;
      paint('Wrote 1500 & exited', 'Done');
      say('<b>Race Condition Bug!</b> Thread A resumes with its stale <code>1000</code> and overwrites <code>balance = 1500</code>! Thread B’s −₱300 vanished (expected ₱1200).', 't');
      didRace = true;
    } else {
      paint('acquire(lock) → ENTERED CS', 'acquire(lock) → BLOCKED', 'HELD BY A');
      say('<b>Thread A</b> acquires <code>mutex</code>; <b>Thread B</b> blocks on <code>acquire()</code>.', 'ok');
      await wait(650);
      balance = 1000 + 500;
      paint('Wrote 1500 → release(lock)', 'Waiting for lock...', 'HELD BY A');
      say('<b>Thread A</b> updates <code>balance = 1500</code> and calls <code>release(lock)</code>.');
      await wait(700);
      paint('Done', 'acquire(lock) → ENTERED CS', 'HELD BY B');
      say('<b>Thread B</b> acquires <code>mutex</code> and reads the fresh <code>balance = 1500</code>.', 'ok');
      await wait(650);
      balance = 1500 - 300;
      paint('Done', 'Wrote 1200 → release(lock)', 'FREE');
      say('<b>Consistent Result!</b> Thread B writes <code>balance = 1200</code>. Mutual exclusion preserved data integrity.', 'ok');
      didSafe = true;
    }
    busy = false;
    chk();
  }

  paint();
  return h('div', null,
    view,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: () => { useMutex = false; runSim(); } }, 'Run WITHOUT Mutex (Trigger Race)'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { useMutex = true; runSim(); } }, 'Run WITH Mutex Lock')
    ),
    log,
    h('p', { class: 'muted' }, 'Run both scenarios to see how interleaving corrupts shared state and how a mutex fixes it.')
  );
}

function boundedBufferLab(done) {
  const N = 4;
  let empty = N, full = 0, mutex = 1, ops = 0;
  const view = h('div', { class: 'panel' });
  const log = h('div', { class: 'log' });
  const say = (t, c) => log.prepend(h('div', { class: 'lg ' + (c || ''), html: t }));

  function paint() {
    const slots = Array.from({ length: N }, (_, i) => i < full ? '[ ITEM ]' : '[ .... ]').join(' ');
    view.innerHTML = `<b>Bounded Buffer (Size N = ${N})</b><br>
      <span class="mono">Buffer: ${slots}</span><br>
      <span class="mono">Semaphores → <b>empty</b>: ${empty} | <b>full</b>: ${full} | <b>mutex</b>: ${mutex}</span>
      <div class="mini"><span>Buffer Occupancy</span><div class="bar sm"><i style="width:${(full / N) * 100}%"></i></div></div>`;
  }

  function produce() {
    if (empty === 0) {
      say('<b>Producer Blocked!</b> <code>wait(empty)</code> saw <code>empty = 0</code> (buffer full). Producer sleeps until Consumer frees a slot.', 't');
      return;
    }
    empty--; mutex = 0;
    full++; mutex = 1; ops++;
    say(`<b>Producer:</b> <code>wait(empty)</code> → <code>wait(mutex)</code> → inserted item → <code>signal(mutex)</code> → <code>signal(full)</code> (full=${full}, empty=${empty}).`, 'ok');
    paint();
    if (ops >= 4) done();
  }

  function consume() {
    if (full === 0) {
      say('<b>Consumer Blocked!</b> <code>wait(full)</code> saw <code>full = 0</code> (buffer empty). Consumer sleeps until Producer adds an item.', 't');
      return;
    }
    full--; mutex = 0;
    empty++; mutex = 1; ops++;
    say(`<b>Consumer:</b> <code>wait(full)</code> → <code>wait(mutex)</code> → removed item → <code>signal(mutex)</code> → <code>signal(empty)</code> (full=${full}, empty=${empty}).`, 'ok');
    paint();
    if (ops >= 4) done();
  }

  paint();
  return h('div', null,
    view,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: produce }, 'Producer: Produce Item'),
      h('button', { class: 'btn ghost', type: 'button', onclick: consume }, 'Consumer: Consume Item')
    ),
    log,
    h('p', { class: 'muted' }, 'Produce and consume items (and test empty/full blocking) to finish the lab.')
  );
}

/* ---------- lesson definition ---------- */
registerLesson({
  id: 7,
  title: 'Synchronization Tools',
  sub: 'Preventing race conditions in critical sections using Peterson’s solution, atomic hardware instructions, mutex locks, semaphores, and monitors.',
  topics: ['Race conditions & critical section', 'Peterson’s solution & atomic hardware', 'Mutex locks & spinlocks', 'Semaphores & classic problems', 'Monitors, deadlock & starvation'],
  sections: [
    {
      h: 'Race Conditions & The Critical-Section Problem',
      p: [
        'When multiple threads or processes read and write shared data concurrently, the final result depends on the exact timing of execution — a bug known as a <b>race condition</b>[cite: 161]. Think of two roommates editing the same shared grocery list at the exact same moment without telling each other: one person’s edit accidentally overwrites the other’s[cite: 161].',
        'The segment of code that accesses shared resources is called the <b>critical section</b>[cite: 161]. Any valid protocol solving the critical-section problem must satisfy three strict rules[cite: 162]:'
      ],
      list: [
        '<b>Mutual Exclusion:</b> at most one process can execute inside its critical section at a time[cite: 162].',
        '<b>Progress:</b> if no one is in the critical section, only processes that actually want in can decide who goes next, and the decision cannot be postponed forever[cite: 162].',
        '<b>Bounded Waiting:</b> there must be a finite limit on how many times other processes can enter the critical section after a process has requested entry[cite: 162].'
      ]
    },
    {
      h: 'Software & Hardware Synchronization',
      p: [
        '<b>Peterson’s Solution</b> is a classic software algorithm for two processes using shared <code>flag[2]</code> (intent) and <code>turn</code> (politeness) variables[cite: 163]. While theoretically sound, modern CPUs reorder memory instructions out of order, breaking pure software approaches[cite: 163].',
        'Instead, modern processors provide uninterruptible <b>atomic hardware instructions</b>[cite: 164]: <code>TestAndSet()</code> (reads a boolean and sets it to <code>true</code> in one indivisible step) and <code>CompareAndSwap()</code> / CAS (updates a variable only if it still matches an expected value)[cite: 164].'
      ]
    },
    {
      h: 'Mutex Locks & Semaphores',
      p: [
        'A <b>mutex lock</b> is the simplest OS synchronization tool: a thread calls <code>acquire()</code> before entering a critical section and <code>release()</code> upon exiting[cite: 165]. If <code>acquire()</code> loops continuously checking the lock, it is a <b>spinlock</b> (busy waiting)[cite: 165]. Spinlocks waste CPU cycles on long waits, but avoid context-switch overhead on multicore systems when locks are held only briefly[cite: 165].',
        'A <b>semaphore</b> is an integer variable accessed strictly via two atomic operations[cite: 166]: <code>wait()</code> (decrements; blocks the process in a waiting queue if value &lt; 0) and <code>signal()</code> (increments; wakes a blocked process if value ≤ 0)[cite: 166]. <b>Binary semaphores</b> (0 or 1) act like mutexes, while <b>counting semaphores</b> manage pools of multiple identical resources[cite: 166].'
      ],
      callout: { kind: 'warn', label: 'Exam trap', text: 'In the <b>Bounded-Buffer Problem</b>, the producer must call <code>wait(empty)</code> <i>before</i> <code>wait(mutex)</code>[cite: 168]. Reversing that order causes <b>deadlock</b> if the buffer is full while the producer holds <code>mutex</code>!' }
    },
    {
      h: 'Classic Problems, Monitors & Deadlock',
      p: [
        'Beyond the <b>Bounded-Buffer</b> problem (<code>mutex = 1</code>, <code>empty = N</code>, <code>full = 0</code>), textbooks test synchronization using the <b>Readers-Writers Problem</b> (multiple concurrent readers allowed, but writers require exclusive access) and the <b>Dining-Philosophers Problem</b> (illustrating circular resource deadlock)[cite: 168, 169, 170].',
        'Because raw semaphores are error-prone, high-level languages provide <b>Monitors</b> — abstract data types that automatically enforce mutual exclusion so only one thread is active inside the monitor at a time, using <b>condition variables</b> (<code>wait()</code> and <code>signal()</code>) to coordinate state[cite: 171].',
        'Be careful to distinguish <b>Deadlock</b> (two or more processes permanently blocked waiting for each other’s held resources — zero progress) from <b>Starvation</b> (one low-priority process indefinitely skipped while others keep progressing)[cite: 172].'
      ]
    }
  ],
  acts: [
    { key: 'racemutex', title: 'Race Condition vs. Mutex Simulator', desc: 'Watch interleaved threads corrupt a shared bank balance, then fix it with a mutex lock.', lab: raceMutexLab },
    { key: 'buffer', title: 'Bounded-Buffer Semaphore Lab', desc: 'Step through Producer and Consumer semaphore operations (empty, full, mutex) on a 4-slot buffer.', lab: boundedBufferLab }
  ]
});