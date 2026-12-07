/* ================= LESSON 4 : PROCESSES ================= */
const PSTATES = [
  { id: 'New', an: 'Filling out onboarding paperwork', d: 'The OS is creating the process and allocating its initial Process Control Block (PCB).' },
  { id: 'Ready', an: 'Sitting in the waiting room with your file ready', d: 'Loaded in main memory and waiting for the short-term scheduler to assign a CPU core.' },
  { id: 'Running', an: 'Actively meeting with the doctor', d: 'Instructions are currently being executed on a CPU core.' },
  { id: 'Waiting', an: 'Waiting for lab results before returning', d: 'Paused until an external event occurs (such as disk I/O completion or a child signal).' },
  { id: 'Terminated', an: 'Checked out and discharged', d: 'Finished execution; the OS deallocates resources and leaves an exit status for the parent.' }
];

function statePcbLab(done) {
  let state = 'New', pc = 0x0400, regs = 'R0=0, R1=0', ctxSwitches = 0;
  const seen = new Set(['New']);
  const box = h('div', { class: 'bitbox user' });
  const pcb = h('div', { class: 'panel' });
  const log = h('div', { class: 'log' });
  const say = (t, c) => log.prepend(h('div', { class: 'lg ' + (c || ''), html: t }));

  function paint() {
    const info = PSTATES.find(s => s.id === state);
    box.className = 'bitbox ' + (state === 'Running' ? 'kern' : 'user');
    box.innerHTML = `<span class="mb">STATE: ${state.toUpperCase()}</span><span class="mn">Like: ${info.an}</span>`;
    pcb.innerHTML = `<b>Process Control Block (PCB · PID 1042)</b> · Context Switches: <b>${ctxSwitches}</b><br>
      <span class="mono">State: ${state} | PC: 0x${pc.toString(16).padStart(4, '0')} | Registers: [${regs}] | Open Files: [stdin, stdout]</span>
      <div class="cnt" style="margin-top:6px">${info.d}</div>`;
    if (seen.size >= 5) done();
  }

  function step(target, msg, kind) {
    if (state === 'Terminated' && target !== 'Reset') {
      say('Process is already <b>Terminated</b>. Click Reset to spawn a new process.', 't');
      return;
    }
    if (target === 'Reset') {
      state = 'New'; pc = 0x0400; regs = 'R0=0, R1=0'; ctxSwitches = 0;
      say('Spawned fresh process PID 1042 in <b>New</b> state.');
      paint();
      return;
    }
    const valid = {
      New: ['Ready'],
      Ready: ['Running'],
      Running: ['Ready', 'Waiting', 'Terminated'],
      Waiting: ['Ready']
    };
    if (!valid[state] || !valid[state].includes(target)) {
      say(`Invalid transition: cannot go directly from <b>${state}</b> → <b>${target}</b>!`, 't');
      return;
    }
    if (state === 'Running' && (target === 'Ready' || target === 'Waiting')) {
      ctxSwitches++;
      pc += 0x0014;
      regs = `R0=${ctxSwitches * 7}, R1=0xFF`;
      say(`<b>Context Switch #${ctxSwitches}:</b> Saved PC (0x${pc.toString(16)}) & registers into PID 1042's PCB.`, 't');
    } else if (target === 'Running') {
      say(`<b>Dispatcher:</b> Restored PID 1042's PCB into CPU registers and jumped to PC 0x${pc.toString(16)}.`, 'ok');
    }
    state = target;
    seen.add(state);
    say(msg, kind || '');
    paint();
  }

  paint();
  return h('div', null,
    box,
    pcb,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: () => step('Ready', 'Long-term scheduler <b>admitted</b> process to the Ready Queue.', 'ok') }, 'Admit (New→Ready)'),
      h('button', { class: 'btn', type: 'button', onclick: () => step('Running', 'Short-term scheduler <b>dispatched</b> process to CPU.') }, 'Dispatch (Ready→Run)'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => step('Ready', 'Timer <b>interrupt</b> fired! Preempted back to Ready Queue.') }, 'Interrupt (Run→Ready)'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => step('Waiting', 'Process requested disk read; moved to <b>I/O Wait Queue</b>.') }, 'I/O Wait (Run→Wait)'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => step('Ready', 'Disk controller fired <b>I/O completion</b> interrupt; back to Ready.', 'ok') }, 'I/O Done (Wait→Ready)'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => step('Terminated', 'Process called <code>exit(0)</code>; resources reclaimed.', 'ok') }, 'Exit (Run→Term)'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => step('Reset') }, 'Reset')
    ),
    log,
    h('p', { class: 'muted' }, 'Visit all 5 states (including an interrupt or I/O wait) to complete the lab.')
  );
}

function forkIpcLab(done) {
  let didFork = false, didExec = false, didWait = false, ipcMode = 'shm';
  const tree = h('div', { class: 'panel' });
  const ipcBox = h('div', { class: 'panel' });
  const log = h('div', { class: 'log' });
  const say = (t, c) => log.prepend(h('div', { class: 'lg ' + (c || ''), html: t }));
  const chk = () => { if (didFork && didExec && didWait) done(); };

  function renderTree() {
    tree.innerHTML = `<b>Process Tree & Return Values</b><br>
      <span class="mono">Parent (PID 200)</span> → calls <code>pid = fork()</code> → receives <code>pid = 201</code> (child's PID)<br>
      ${didFork ? `<span class="mono">└─ Child (PID 201)</span> → receives <code>pid = 0</code> · Address space: <b>${didExec ? 'Replaced via exec() (/bin/ls)' : 'Exact duplicate of Parent (Copy-on-Write)'}</b> · Status: <b>${didWait ? 'Reaped via wait()' : 'Running concurrently'}</b>` : '<span class="muted">Click fork() below to spawn a child process.</span>'}`;
  }

  function renderIpc() {
    if (ipcMode === 'shm') {
      ipcBox.innerHTML = `<b>IPC Model: Shared Memory</b> · <i>Like a shared whiteboard between desks</i><br>
        Kernel sets up a shared RAM region once; processes read/write directly at memory speed without kernel intervention per message.
        <div class="mini"><span>Speed</span><div class="bar sm"><i style="width:95%"></i></div></div>
        <div class="mini"><span>Kernel Overhead</span><div class="bar sm"><i style="width:15%"></i></div></div>`;
    } else {
      ipcBox.innerHTML = `<b>IPC Model: Message Passing</b> · <i>Like sending letters through the post office</i><br>
        Processes call <code>send()</code> and <code>receive()</code> system calls; kernel copies data into a message queue. Ideal for small data & distributed systems.
        <div class="mini"><span>Speed</span><div class="bar sm"><i style="width:45%"></i></div></div>
        <div class="mini"><span>Kernel Overhead</span><div class="bar sm"><i style="width:85%"></i></div></div>`;
    }
  }

  renderTree();
  renderIpc();

  return h('div', null,
    tree,
    h('div', { class: 'btnrow' },
      h('button', {
        class: 'btn', type: 'button', onclick: () => {
          didFork = true;
          say('<code>fork()</code> called! Parent gets <b>201</b>; Child gets <b>0</b>.', 'ok');
          renderTree(); chk();
        }
      }, '1. Call fork()'),
      h('button', {
        class: 'btn ghost', type: 'button', onclick: () => {
          if (!didFork) return say('Call <code>fork()</code> first so a child exists!', 't');
          didExec = true;
          say('Child called <code>exec("/bin/ls")</code>: its memory image is overwritten with a new program.', 'ok');
          renderTree(); chk();
        }
      }, '2. Child calls exec()'),
      h('button', {
        class: 'btn ghost', type: 'button', onclick: () => {
          if (!didFork) return say('Call <code>fork()</code> first!', 't');
          didWait = true;
          say('Parent called <code>wait()</code>: collected child exit status (prevented a <b>zombie</b> process!).', 'ok');
          renderTree(); chk();
        }
      }, '3. Parent calls wait()')
    ),
    ipcBox,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { ipcMode = 'shm'; renderIpc(); } }, 'Inspect Shared Memory'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { ipcMode = 'msg'; renderIpc(); } }, 'Inspect Message Passing')
    ),
    log,
    h('p', { class: 'muted' }, 'Step through fork(), exec(), and wait() to finish the lab.')
  );
}

/* ---------- lesson definition ---------- */
registerLesson({
  id: 4,
  title: 'Processes',
  sub: 'How a passive program becomes an active process, its memory layout, PCB context switches, process creation, and IPC.',
  topics: ['Process memory layout', 'Process states & PCB', 'Schedulers & context switch', 'fork(), exec(), zombies & orphans', 'Shared memory vs message passing'],
  sections: [
    {
      h: 'Program vs. Process & Memory Layout',
      p: [
        'A <b>program</b> is a passive file sitting on disk (like an unbaked recipe); a <b>process</b> is a program in active execution (the chef actively cooking with ingredients on the counter). Opening two browser tabs creates two separate processes with their own states and resources[cite: 3].',
        'Inside RAM, a process is organized into four distinct sections from low to high memory addresses[cite: 4, 5]:'
      ],
      list: [
        '<b>Text section:</b> the compiled executable program instructions (read-only)[cite: 4].',
        '<b>Data section:</b> global and static variables (split into initialized and uninitialized/BSS data)[cite: 4, 5].',
        '<b>Heap:</b> memory dynamically allocated at runtime (e.g., via <code>malloc()</code> or <code>new</code>); grows upward[cite: 4, 5].',
        '<b>Stack:</b> temporary storage for function parameters, return addresses, and local variables; grows downward toward the heap[cite: 4, 5].'
      ],
      callout: { kind: 'tip', label: 'Exam trap', text: 'Local variables inside <code>main()</code> live on the <b>stack</b>, global variables live in <b>data</b>, and pointers returned by <code>malloc()</code> point to the <b>heap</b>[cite: 5].' }
    },
    {
      h: 'Process States & The Process Control Block (PCB)',
      p: [
        'As a process runs, it transitions among five states: <b>New</b> (being created), <b>Ready</b> (in RAM waiting for CPU), <b>Running</b> (executing on CPU), <b>Waiting</b> (blocked for I/O or an event), and <b>Terminated</b> (finished)[cite: 6].',
        'The OS tracks every process using a kernel data structure called the <b>Process Control Block (PCB)</b> — think of it as the process’s medical chart[cite: 7]. It stores the process state, PID, <b>Program Counter (PC)</b>, CPU registers, scheduling priority, memory-management tables, accounting info, and open I/O files[cite: 7].'
      ],
      callout: { kind: 'warn', label: 'Common mistake', text: 'Only <b>one</b> process can be <i>Running</i> per CPU core at any instant, whereas many processes can sit in the <i>Ready</i> or <i>Waiting</i> queues simultaneously[cite: 6, 37].' }
    },
    {
      h: 'Process Scheduling & Context Switching',
      p: [
        'Processes move between three main queues: the <b>job queue</b> (all processes in the system), the <b>ready queue</b> (in RAM waiting for CPU), and <b>device queues</b> (waiting for specific I/O devices)[cite: 12].',
        'Three schedulers manage this flow: the <b>Long-Term Scheduler</b> admits jobs from disk into RAM and controls the <i>degree of multiprogramming</i> (balancing I/O-bound and CPU-bound jobs); the <b>Short-Term Scheduler</b> picks the next Ready process for the CPU milliseconds at a time; and the <b>Medium-Term Scheduler</b> temporarily swaps processes out of RAM to relieve memory pressure[cite: 13].',
        'Switching the CPU from one process to another requires a <b>context switch</b>: saving the old process’s state into its PCB and loading the new process’s PCB[cite: 14]. Context switching is <b>pure overhead</b> — the CPU does zero useful user work during the switch[cite: 14].'
      ]
    },
    {
      h: 'Process Creation & Termination',
      p: [
        'In UNIX/Linux, a parent process spawns a child using <code>fork()</code>[cite: 16]. Both continue executing right after <code>fork()</code>, distinguished only by its return value: <code>fork()</code> returns <b>0</b> to the child and the <b>child’s positive PID</b> to the parent. Often the child immediately calls <code>exec()</code> to replace its duplicated memory space with a brand-new program[cite: 16].',
        'When a child finishes via <code>exit()</code>, its parent collects its exit status via <code>wait()</code>[cite: 17].'
      ],
      list: [
        '<b>Zombie process:</b> a child that has terminated via <code>exit()</code>, but its parent has not yet called <code>wait()</code> — its PCB entry still lingers in the process table[cite: 17].',
        '<b>Orphan process:</b> a running child whose parent terminated early without calling <code>wait()</code>; the OS re-parents it to <code>init</code> (PID 1), which periodically calls <code>wait()</code> to reap it[cite: 17].',
        '<b>Cascading termination:</b> in some OSes, terminating a parent automatically terminates all of its descendants[cite: 17].'
      ],
      callout: { kind: 'tip', label: 'Exam trap', text: 'Don’t confuse zombies and orphans! A <b>zombie</b> is dead (terminated) waiting for a living parent to call <code>wait()</code>; an <b>orphan</b> is alive after its parent died[cite: 17].' }
    },
    {
      h: 'Interprocess Communication (IPC)',
      p: [
        '<b>Independent</b> processes share no data; <b>cooperating</b> processes exchange data for information sharing, speedup, and modularity using two primary IPC models[cite: 18, 19]:',
        '<b>Shared Memory</b> establishes a region of RAM mapped into both processes’ address spaces[cite: 19]. After initial setup by the kernel, reads and writes happen at full memory speed without syscalls, though processes must synchronize access themselves[cite: 19]. <b>Message Passing</b> uses kernel-mediated <code>send()</code> and <code>receive()</code> calls — slower due to syscall overhead, but safer and essential across networks via <b>Sockets</b> (IP + port) and <b>Remote Procedure Calls (RPC)</b>[cite: 19, 20]. On a single machine, <b>ordinary pipes</b> allow one-way parent-child communication, while <b>named pipes (FIFOs)</b> allow bidirectional communication between unrelated processes[cite: 21].'
      ]
    }
  ],
  acts: [
    { key: 'pcb', title: 'Process State & PCB Simulator', desc: 'Transition a process across all 5 states and watch its PCB and context-switch counter update.', lab: statePcbLab },
    { key: 'forkipc', title: 'fork() Tree & IPC Explorer', desc: 'Trace parent/child return values through fork(), exec(), and wait(), and compare Shared Memory vs Message Passing.', lab: forkIpcLab }
  ]
});