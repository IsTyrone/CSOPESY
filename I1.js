/* ================= LESSON 1 : INTRODUCTION ================= */
const LAD=[
 {n:'Registers',tier:'Primary storage',vol:true,an:'The pencil in your hand',spd:'well under a nanosecond',sz:'a few hundred bytes',d:'Tiny storage inside the CPU itself. The CPU works directly on these.'},
 {n:'Cache',tier:'Primary storage',vol:true,an:'Sticky notes on your monitor',spd:'a few nanoseconds',sz:'KBs to a few MBs',d:'Small, super-fast memory next to the CPU that keeps copies of what you used lately. It speeds things up without the OS lifting a finger.'},
 {n:'Main memory (RAM)',tier:'Primary storage',vol:true,an:'Books open on your desk',spd:'about 100 nanoseconds',sz:'GBs',d:'The only big storage the CPU can read directly. It is volatile: when the power goes off, everything in it vanishes.'},
 {n:'Nonvolatile memory (NVM)',tier:'Secondary storage',vol:false,an:'The bookshelf in your room',spd:'tens of microseconds',sz:'hundreds of GBs',d:'Flash/SSD-style storage. It remembers your stuff even with the power off.'},
 {n:'Hard-disk drives',tier:'Secondary storage',vol:false,an:'The library down the street',spd:'several milliseconds',sz:'terabytes',d:'Spinning platters: big and cheap, but you wait while the arm moves to the right spot.'},
 {n:'Optical disk',tier:'Tertiary storage',vol:false,an:'A box in the attic',spd:'slower than a hard disk',sz:'a few GBs per disc',d:'CDs/DVDs. Fine for archives and sharing, painful for everyday work.'},
 {n:'Magnetic tapes',tier:'Tertiary storage',vol:false,an:'A warehouse across town',spd:'seconds or more to find your data',sz:'terabytes per tape',d:'The biggest, cheapest, slowest shelf. Used for backups and archives.'}];

function ladderLab(done){const seen=new Set();const info=h('div',{class:'panel'});
 const sl=h('input',{type:'range',min:0,max:6,value:2,'aria-label':'distance from CPU',oninput:()=>sel(+sl.value)});
 const btns=LAD.map((L,i)=>h('button',{class:'lad',style:`width:${46+i*9}%`,onclick:()=>{sl.value=i;sel(i);}},L.n));
 function sel(i){btns.forEach((b,j)=>b.classList.toggle('on',i===j));const L=LAD[i];seen.add(i);
  info.innerHTML=`<b>${L.n}</b> · ${L.tier} · <b>${L.vol?'volatile (forgets at power-off)':'nonvolatile (remembers)'}</b><br>Like: <i>${L.an}</i>. ${L.d}
  <div class="mini"><span>Speed</span><div class="bar sm"><i style="width:${(7-i)/7*100}%"></i></div></div>
  <div class="mini"><span>Capacity</span><div class="bar sm"><i style="width:${(i+1)/7*100}%"></i></div></div>
  <div class="cnt" style="margin-top:8px">Ballpark only — real numbers vary by hardware. Typical access: ${L.spd}; typical size: ${L.sz}.</div>`;
  if(seen.size>=5)done();}
 sel(2);
 return h('div',null,h('div',{class:'ladder'},btns),h('label',{class:'mono'},'← close to the CPU     ·     far from the CPU →',sl),info);}

function modesLab(done){let mode=1,didSys=false,didPriv=false,busy=false;
 const bit=h('div'),log=h('div',{class:'log'});
 const paint=()=>{bit.className='bitbox '+(mode?'user':'kern');bit.innerHTML=`<span class="mb">mode bit = ${mode}</span><span class="mn">${mode?'USER MODE':'KERNEL MODE'}</span>`;};
 const say=(t,c)=>log.prepend(h('div',{class:'lg '+(c||''),html:t}));
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const chk=()=>{if(didSys&&didPriv)done();};
 async function sys(){if(busy)return;busy=true;say('Your program asks: <code>read(file)</code>. That needs the disk, which is off-limits to you.');await wait(700);
  mode=0;paint();say('<b>Trap!</b> The hardware flips the mode bit to 0 and jumps into the kernel.','t');await wait(900);
  say('The kernel checks your request is legal and talks to the disk for you.');await wait(900);
  say('The driver moves the data into your buffer, then the kernel executes a return-from-trap.');await wait(800);
  mode=1;paint();say('The mode bit flips back to 1 and your program continues — with the data.','ok');
  didSys=true;busy=false;chk();}
 async function priv(){if(busy)return;busy=true;say('You try to execute <code>disable interrupts</code> directly in user mode.');await wait(750);
  mode=0;paint();say('<b>Privileged-instruction trap!</b> The CPU refuses to run it and switches to the kernel.','t');await wait(900);
  say('The kernel sees an illegal privileged instruction and terminates your process.','t');await wait(900);
  mode=1;paint();say('The OS starts a fresh process in user mode. Lesson: only the kernel may touch privileged instructions.','ok');
  didPriv=true;busy=false;chk();}
 paint();
 const btnSys=h('button',{class:'btn',type:'button',onclick:sys},'Make a system call (read)');
 const btnPriv=h('button',{class:'btn ghost',type:'button',onclick:priv},'Try a privileged instruction');
 return h('div',null,bit,h('div',{class:'btnrow'},btnSys,btnPriv),log,
  h('p',{class:'muted'},'Do both to finish the lab.'));}

/* ---------- lesson definition ---------- */
registerLesson({
 id:1,title:'Introduction',sub:'What an operating system is, how it talks to hardware, where data lives, and how the CPU is protected from your code.',
 topics:['What operating systems do','Interrupts & DMA','Storage hierarchy','Kernel vs user mode','Resource management'],
 sections:[
  {h:'What an operating system does',
   p:['An <b>operating system (OS)</b> is the software layer between your programs and the hardware. It plays two roles at once: a <b>resource allocator</b> (it decides who gets the CPU, memory, disk, and devices) and a <b>control program</b> (it stops programs from doing anything dangerous).',
      'The part that always runs with full hardware privileges is the <b>kernel</b>. Everything else — shells, compilers, games, browsers — is a normal program running on top. In this course, “OS” usually means the kernel plus the core system programs that come with it.'],
   list:['<b>Convenience:</b> hide messy hardware behind clean system calls such as <code>read()</code> and <code>write()</code>.','<b>Efficiency:</b> share one machine among many programs and users.','<b>Protection:</b> one buggy program must not corrupt another program or the kernel.']},
  {h:'Interrupts and DMA',
   p:['The CPU is fast; devices are slow. Instead of sitting in a loop asking “are you done yet?”, the CPU lets the device <b>interrupt</b> it. An interrupt pauses the current program, saves its state, and jumps to a handler through the <b>interrupt vector</b>.',
      'A <b>trap</b> (or software interrupt) is the same mechanism triggered on purpose by a program — that is how a system call enters the kernel. <b>Direct memory access (DMA)</b> goes further: a controller moves a whole block between device and memory while the CPU keeps working, then interrupts once when the transfer is finished.'],
   callout:{kind:'tip',label:'Exam trap',text:'An interrupt is <i>asynchronous</i> (it can arrive at any instruction); a trap is <i>synchronous</i> (caused by the current instruction). Both use the same save-state → handler → return path.'}},
  {h:'The storage hierarchy',
   p:['Storage is arranged in layers. Going down, each layer is cheaper per byte, larger, and slower. Going up, each layer is smaller, faster, and more expensive. The CPU can only directly load and store <b>main memory</b>; everything else must first be copied into RAM.',
      '<b>Caching</b> works because programs reuse data: keep a small copy close to the CPU and most accesses never touch the slow layer. The OS and hardware both do this — CPU cache, the page cache in RAM, and disk buffers are all the same idea.',
      '<b>Volatile</b> storage loses its contents at power-off (registers, cache, RAM). <b>Nonvolatile</b> storage keeps them (SSD, hard disk, tape).'],
   callout:{kind:'warn',label:'Common mistake',text:'“The CPU reads a file from disk.” It does not. The file is copied into main memory first, and only then can the CPU work on it.'}},
  {h:'Kernel mode vs user mode',
   p:['Hardware provides a <b>mode bit</b>. When it is 1 the CPU runs user code with a limited instruction set; when it is 0 the CPU runs kernel code and may execute <b>privileged instructions</b> (disable interrupts, change page tables, talk directly to devices).',
      'To ask for a service, a user program executes a <b>system call</b>: a special trap instruction that switches to kernel mode at a fixed, safe entry point. The kernel validates the request, performs it, and returns. A user program can never simply “become” the kernel — that boundary is what keeps the machine stable and secure.',
      'This dual-mode design is the foundation for protection. Without it, any program could overwrite the OS or another process’s memory.'],
   callout:{kind:'tip',label:'Remember',text:'The mode bit lives in hardware, not in software. The trap instruction is the controlled door between user mode and kernel mode.'}},
  {h:'Managing resources',
   p:['The OS schedules the CPU, allocates memory, orders disk requests, and arbitrates access to devices. Because many programs want the same resources, the OS also enforces <b>protection</b> (who may access what) and <b>security</b> (authentication and permissions).',
      'Keep the two questions separate: <i>efficiency</i> asks “are we using the hardware well?”, while <i>protection</i> asks “is anyone using it in a way they should not?” A good OS answer must satisfy both.']}
 ],
 acts:[
  {key:'ladder',title:'Climb the storage ladder',desc:'Slide from registers to tape and compare speed, capacity, volatility, and everyday analogies.',lab:ladderLab},
  {key:'modes',title:'User mode vs kernel mode',desc:'Make a system call and try a privileged instruction to see the mode bit and the trap mechanism in action.',lab:modesLab}
 ]
});
