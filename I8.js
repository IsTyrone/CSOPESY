/* ================= LESSON 8 : MAIN MEMORY ================= */
function pagingTlbLab(done) {
  const PAGE_SIZE = 1024; // 1 KB pages
  const pageTable = [5, 2, 9, 1]; // Page 0->Frame 5, Page 1->Frame 2, Page 2->Frame 9, Page 3->Frame 1
  const tlb = new Set([0, 2]); // Pages 0 and 2 cached in TLB
  let stepIdx = 0, tested = 0;

  const selAddr = h('select', { onchange: () => { stepIdx = 0; tested++; paint(); if (tested >= 2) done(); } },
    h('option', { value: 2500 }, 'Logical Address 2500 (Page 2 — TLB Hit)'),
    h('option', { value: 1200 }, 'Logical Address 1200 (Page 1 — TLB Miss)'),
    h('option', { value: 512 }, 'Logical Address 512 (Page 0 — TLB Hit)'),
    h('option', { value: 4500 }, 'Logical Address 4500 (Page 4 — Out of Bounds Trap!)')
  );
  const setupBox = h('div', { class: 'panel' });
  const stepsBox = h('div', { class: 'panel' });

  function paint() {
    const la = +selAddr.value;
    const p = Math.floor(la / PAGE_SIZE);
    const d = la % PAGE_SIZE;
    const valid = p >= 0 && p < pageTable.length;
    const inTlb = valid && tlb.has(p);
    const f = valid ? pageTable[p] : null;
    const pa = valid ? f * PAGE_SIZE + d : null;

    setupBox.innerHTML = `<b>Hardware Config:</b> Page Size = <code>1024 bytes (1 KB)</code> · TLB Cached Pages: <code>[0, 2]</code><br>
      <span class="mono">Page Table: [ P0→Frame 5 | P1→Frame 2 | P2→Frame 9 | P3→Frame 1 ] (Valid pages: 0–3)</span>`;

    const allSteps = [
      `<b>Step 1 — Split Logical Address (${la}):</b> Page <code>p = floor(${la} / 1024) = ${p}</code>, Offset <code>d = ${la} mod 1024 = ${d}</code>`,
      !valid
        ? `<b>Step 2 — Bounds Check:</b> Page <code>${p}</code> exceeds limit (valid pages 0–3) → <b style="color:crimson">HARDWARE TRAP (Segmentation/Addressing Error)!</b>`
        : inTlb
          ? `<b>Step 2 — TLB Lookup:</b> <b style="color:green">TLB HIT!</b> Found <code>P${p} → Frame ${f}</code> immediately in associative hardware cache (1 memory access total).`
          : `<b>Step 2 — TLB Lookup:</b> <b style="color:#b45309">TLB MISS!</b> Must read Page Table in RAM first → finds <code>P${p} → Frame ${f}</code> and caches it in TLB (2 memory accesses total).`,
      valid
        ? `<b>Step 3 — Physical Address:</b> Combine Frame <code>${f}</code> + Offset <code>${d}</code> → <code>(${f} × 1024) + ${d} = <b>${pa}</b></code> (Notice offset <code>${d}</code> never changes!).`
        : `<b>Step 3 — Aborted:</b> OS terminates offending process for illegal memory reference.`
    ];

    stepsBox.innerHTML = stepIdx === 0
      ? '<span class="muted">Click <b>Next Step</b> to trace MMU + TLB address translation step-by-step.</span>'
      : allSteps.slice(0, stepIdx).join('<br>');

    if (stepIdx >= allSteps.length) done();
  }

  paint();
  return h('div', null,
    h('label', { class: 'mono' }, 'Select CPU Logical Address: ', selAddr),
    setupBox,
    stepsBox,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: () => { if (stepIdx < 3) stepIdx++; paint(); } }, 'Next Step →'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => { stepIdx = 3; paint(); } }, 'Reveal Translation')
    ),
    h('p', { class: 'muted' }, 'Step through the MMU translation (try both a TLB hit and a TLB miss) to finish the lab.')
  );
}

function allocFitLab(done) {
  const holes = [100, 500, 200, 300, 600]; // KB
  const reqs = [212, 417, 112, 426]; // KB
  const tried = new Set();
  const out = h('div', { class: 'panel' });

  function run(strategy) {
    tried.add(strategy);
    const rem = [...holes];
    const logRows = [];

    reqs.forEach(req => {
      let chosen = -1;
      if (strategy === 'First-Fit') {
        chosen = rem.findIndex(h => h >= req);
      } else if (strategy === 'Best-Fit') {
        let bestDiff = Infinity;
        rem.forEach((h, i) => {
          if (h >= req && (h - req) < bestDiff) { bestDiff = h - req; chosen = i; }
        });
      } else if (strategy === 'Worst-Fit') {
        let worstDiff = -1;
        rem.forEach((h, i) => {
          if (h >= req && (h - req) > worstDiff) { worstDiff = h - req; chosen = i; }
        });
      }

      if (chosen !== -1) {
        const before = rem[chosen];
        rem[chosen] -= req;
        logRows.push(`Process (${req} KB) → placed in Hole #${chosen + 1} (${before} KB) → leftover hole: <b>${rem[chosen]} KB</b>`);
      } else {
        logRows.push(`Process (${req} KB) → <b style="color:crimson">MUST WAIT!</b> (Total free = ${rem.reduce((a, b) => a + b, 0)} KB, but no single hole ≥ ${req} KB → External Fragmentation!)`);
      }
    });

    out.innerHTML = `<b>Strategy: ${strategy}</b> · Initial Free Holes: <code>[100, 500, 200, 300, 600] KB</code><br>
      <span class="mono">${logRows.join('<br>')}</span><br>
      <div class="cnt" style="margin-top:6px">Remaining Holes: <code>[${rem.join(', ')}] KB</code></div>`;
    if (tried.size >= 3) done();
  }

  run('First-Fit');
  return h('div', null,
    h('div', { class: 'btnrow' },
      h('button', { class: 'btn', type: 'button', onclick: () => run('First-Fit') }, 'First-Fit'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => run('Best-Fit') }, 'Best-Fit'),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => run('Worst-Fit') }, 'Worst-Fit')
    ),
    out,
    h('p', { class: 'muted' }, 'Compare First-Fit, Best-Fit, and Worst-Fit on the classic [212, 417, 112, 426] KB workload to finish.')
  );
}

/* ---------- lesson definition ---------- */
registerLesson({
  id: 8,
  title: 'Main Memory',
  sub: 'Address binding, logical vs physical addresses, MMU hardware, contiguous allocation & fragmentation, paging, TLBs, and page tables.',
  topics: ['Base/limit registers & address binding', 'Logical vs physical addresses (MMU)', 'Contiguous allocation & fragmentation', 'Paging & TLB hardware', 'Hierarchical, hashed & inverted page tables'],
  sections: [
    {
      h: 'Hardware Protection & Address Binding',
      p: [
        'Because the CPU only executes instructions located in main memory (RAM), the OS must isolate processes from each other[cite: 175, 180]. Hardware enforces this using two privileged registers[cite: 179, 181]: the <b>Base (Relocation) Register</b> (smallest valid physical address) and the <b>Limit Register</b> (size of the valid range)[cite: 179]. Any user-mode address outside <code>[base, base + limit)</code> triggers a fatal trap to the OS[cite: 180].',
        'Program addresses bind to physical RAM at one of three stages[cite: 183]: <b>Compile time</b> (fixed absolute code), <b>Load time</b> (relocatable code bound when loaded), or <b>Execution time</b> (bound dynamically on the fly by the hardware <b>Memory-Management Unit (MMU)</b> — the standard in modern OSes)[cite: 183, 184].',
        'The CPU generates <b>logical (virtual) addresses</b>, which the MMU translates into real <b>physical addresses</b> seen by RAM[cite: 184].'
      ]
    },
    {
      h: 'Contiguous Allocation & Fragmentation',
      p: [
        'Early systems placed each process in one single contiguous block of RAM[cite: 189]. When choosing among free memory holes, OSes use <b>First-Fit</b> (first hole big enough — fastest), <b>Best-Fit</b> (smallest hole big enough — leaves tiny unusable slivers), or <b>Worst-Fit</b> (largest hole)[cite: 191].',
        'Contiguous allocation suffers from <b>External Fragmentation</b>: enough total free RAM exists to load a process, but it is shattered into tiny non-contiguous holes[cite: 192]. Conversely, <b>Internal Fragmentation</b> occurs when allocated fixed-size blocks are slightly larger than requested, wasting unused bytes inside the partition[cite: 192].'
      ]
    },
    {
      h: 'Paging & The Translation Look-aside Buffer (TLB)',
      p: [
        '<b>Paging</b> eliminates external fragmentation by allowing a process’s physical memory to be non-contiguous[cite: 195]. Physical RAM is divided into fixed-size <b>frames</b>, and logical memory is divided into same-sized <b>pages</b>[cite: 196].',
        'Every logical address splits into a <b>page number ($p$)</b> and a <b>page offset ($d$)</b>[cite: 196]. The MMU looks up $p$ in the process’s <b>page table</b> to get the physical <b>frame number ($f$)</b>, then appends the unchanged offset $d$[cite: 197].',
        'Because the page table itself sits in RAM, a lookup would normally double memory access time[cite: 200]. Hardware solves this with the <b>Translation Look-aside Buffer (TLB)</b> — a small, ultra-fast associative cache storing recent $(p \\to f)$ mappings[cite: 201].'
      ],
      callout: { kind: 'tip', label: 'Exam trap', text: 'Paging eliminates <b>external</b> fragmentation completely, but still causes a small amount of <b>internal</b> fragmentation in the process’s very last page if it doesn’t fill the whole frame[cite: 195, 197].' }
    },
    {
      h: 'Page Table Structures & Swapping',
      p: [
        'A single-level page table for a 32-bit or 64-bit address space consumes megabytes per process[cite: 206]. OSes shrink this overhead using[cite: 206]:'
      ],
      list: [
        '<b>Hierarchical (Multi-Level) Paging:</b> pages the page table itself (e.g., two-level paging splits $p$ into outer $p_1$ and inner $p_2$)[cite: 207].',
        '<b>Hashed Page Tables:</b> common for sparse 64-bit address spaces; hashes virtual page numbers into linked-list buckets[cite: 208].',
        '<b>Inverted Page Tables:</b> keeps only <i>one</i> entry per physical RAM frame (storing <code>&lt;PID, page-number&gt;</code>), drastically saving RAM at the cost of slower table searches[cite: 209].'
      ]
    }
  ],
  acts: [
    { key: 'paging', title: 'MMU & TLB Address Translator', desc: 'Step through page/offset splitting, TLB hits vs misses, and physical address calculation.', lab: pagingTlbLab },
    { key: 'alloc', title: 'Contiguous Hole Allocation Simulator', desc: 'Test First-Fit, Best-Fit, and Worst-Fit and witness external fragmentation in action.', lab: allocFitLab }
  ]
});