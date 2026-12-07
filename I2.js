/* ================= LESSON 2 : OS STRUCTURE ================= */
function paramsLab(done){const seen={lo:false,hi:false};const out=h('div');const R=4;
 const sl=h('input',{type:'range',min:1,max:8,value:2,oninput:draw});
 function draw(){const n=+sl.value;if(n<=R)seen.lo=true;else seen.hi=true;
  const regs=Array.from({length:R},(_,i)=>{let v='';if(n<=R&&i<n)v='p'+(i+1);if(n>R&&i===0)v='&amp;X';return h('div',{class:'reg'+(v?' full':''),html:`<small>register ${i+1}</small>${v}`});});
  const kids=[h('div',{class:'regs'},regs)];
  if(n<=R)kids.push(h('p',{class:'msg good'},'Everything fits in registers: the fastest, simplest way.'));
  else{kids.push(h('div',{class:'memtable',html:`<b>table X in memory</b><br>${Array.from({length:n},(_,i)=>'p'+(i+1)).join(' | ')}`}));
   kids.push(h('p',{class:'msg'},`Too many for ${R} registers! Pack the ${n} values into a table in memory and pass just its address (X) in one register. The third option: the program pushes them onto the stack.`));}
  out.replaceChildren(...kids);if(seen.lo&&seen.hi)done();}
 draw();return h('div',null,h('label',{class:'mono'},'How many values does the system call need?',sl),h('p',{class:'muted'},'Pretend our CPU has only 4 spare registers (real CPUs differ).'),out);}

const STRUCTS=[
 {k:'Monolithic',desc:'Everything in the kernel lives in one big program sharing one address space (early UNIX, Linux). Efficient, but hard to manage and extend.',
  zones:[{t:'User space',p:[['apps','Your apps']]},{t:'ONE big kernel program',p:[['sch','Scheduler'],['fs','File system'],['net','Networking'],['drv','Device drivers']]}],
  crash:{crash:['drv'],risk:['sch','fs','net','apps']},msg:'All parts share one address space, so one broken driver can drag the whole kernel (and every app) down.'},
 {k:'Layered',desc:'The OS is cut into layers; each layer only uses the layers below it. Debugging is simpler, but passing through layers costs speed.',
  zones:[{t:'Layer 4',p:[['l4','User programs']]},{t:'Layer 3',p:[['l3','File system']]},{t:'Layer 2',p:[['l2','Memory management']]},{t:'Layer 1',p:[['l1','Device drivers']]},{t:'Layer 0',p:[['l0','Hardware']]}],
  crash:{crash:['l1'],risk:['l2','l3','l4']},msg:'Every layer above relies on the one below, so the damage climbs upward. The upside: you know exactly which layer to test first.'},
 {k:'Microkernel',desc:'Only the essentials stay in the kernel; everything else runs in user space and talks by message passing. More secure and extensible, but messages cost performance.',
  zones:[{t:'User space',p:[['apps','Your apps'],['fsrv','File server'],['nsrv','Network server'],['drv','Driver']]},{t:'Kernel',p:[['core','Tiny kernel: messages, scheduling, basic memory']]}],
  crash:{crash:['drv'],risk:[]},msg:'Only the driver (a normal user-space process) died. The kernel and other services keep running, and the driver can be restarted.'},
 {k:'Modules',desc:'A small set of core components plus extra services that can be linked in at run time. Common in modern OSes (Linux, macOS, Windows).',
  zones:[{t:'Kernel',p:[['core','Core kernel'],['mfs','File-system module'],['mnet','Network module'],['mdrv','Driver module']]}],
  crash:{crash:['mdrv'],risk:['core','mfs','mnet']},msg:'Modules plug in at run time without rebuilding the kernel, but they run inside the kernel, so a buggy one still puts the core at risk.'},
 {k:'Hybrid',desc:'Mixes structures to balance speed, security and usability. macOS combines a microkernel and monolithic parts; Android is a Linux kernel with lots of middleware.',
  zones:[{t:'User space',p:[['apps','Your apps'],['mw','Middleware / services']]},{t:'Kernel',p:[['micro','Message-passing core'],['mono','Monolithic chunk (drivers, files)']]}],
  crash:{crash:['mono'],risk:['micro','mw','apps']},msg:'The monolithic chunk takes drivers and file systems down with it. The microkernel core may survive, which is the whole point of a hybrid design.'}
];

function structLab(done){
 const seen=new Set(['Monolithic']);let cur=STRUCTS[0],crashed=null,didCrash=false;
 const diag=h('div'),note=h('div',{class:'msg'});
 const check=()=>{if(seen.size>=STRUCTS.length&&didCrash)done();};
 function target(){return cur.crash.crash[0];}
 function targetLabel(){for(const z of cur.zones)for(const [id,label] of z.p)if(id===target())return label;return target();}
 function inject(id){
  if(id!==target()){toast(`This demo injects the fault into: ${targetLabel()}`);return;}
  crashed=id;didCrash=true;draw();check();
 }
 function draw(){
  const risk=new Set(crashed?cur.crash.risk:[]);
  diag.replaceChildren(...cur.zones.map(z=>h('div',{class:'zone'},
   h('div',{class:'zone-t'},z.t),
   h('div',{class:'zone-p'},z.p.map(([id,label])=>h('button',{
    class:'comp'+(id===crashed?' crashed':risk.has(id)?' risk':crashed?' safe':''),
    type:'button',onclick:()=>inject(id)},label))))));
  note.className='msg '+(crashed?'':'good');
  note.innerHTML=crashed?`<b>${cur.k}</b> — ${cur.msg}`:`<b>${cur.k}</b> — ${cur.desc}`;
  btn.textContent=`Inject a fault into ${targetLabel()}`;
  btn.disabled=!!crashed;
 }
 const tabs=Seg(STRUCTS.map(s=>[s.k,s.k]),cur.k,k=>{
  cur=STRUCTS.find(s=>s.k===k);seen.add(k);crashed=null;draw();check();
 });
 const btn=h('button',{class:'btn',type:'button',onclick:()=>inject(target())},`Inject a fault into ${targetLabel()}`);
 draw();
 return h('div',null,tabs.el,h('p',{class:'muted'},'Click a component to inject a fault, or use the button. Visit all five structures and break at least one to finish.'),diag,h('div',{class:'btnrow'},btn),note);
}

/* ---------- lesson definition ---------- */
registerLesson({
 id:2,title:'Operating System Structure',sub:'The services an OS offers, how programs ask for them, how code gets loaded, and how kernels are organised internally.',
 topics:['OS services','System calls & APIs','Linkers and loaders','Monolithic, layered, microkernel','Booting & debugging'],
 sections:[
  {h:'OS services',
   p:['A modern OS offers services to two audiences. <b>User-facing services</b> make programs usable: a user interface (GUI, shell, touch), program execution, I/O operations, file-system manipulation, and communication between processes. <b>System-facing services</b> keep the machine healthy: error detection, resource allocation, accounting, and protection/security.',
      'A <b>system program</b> is a normal user-mode program that ships with the OS (shell, file manager, compiler). It is not part of the kernel; it simply uses system calls like every other program.']},
  {h:'System calls and APIs',
   p:['A <b>system call</b> is the only legal way for a user program to ask the kernel to do something. The program does not usually write raw system calls; it calls a library function in an <b>API</b> such as POSIX, Windows API, or the Java API, and the library performs the trap.',
      'Arguments have to cross the user/kernel boundary. There are three classic ways: keep them in <b>registers</b> (fast, but limited), put them in a <b>block or table</b> in memory and pass its address in a register (the usual choice for many arguments), or <b>push them onto the stack</b> (simple, but the kernel must validate the stack carefully).',
      'Common categories: process control (<code>fork</code>, <code>exec</code>, <code>wait</code>, <code>exit</code>), file management (<code>open</code>, <code>read</code>, <code>write</code>, <code>close</code>), device management, information maintenance, and communication (pipes, shared memory, sockets).'],
   callout:{kind:'tip',label:'Exam trap',text:'A system call is a mechanism; an API is the programming interface. One API function may make several system calls, and the same API can exist on very different kernels.'}},
  {h:'Linkers and loaders',
   p:['Source code becomes a running program in stages: <b>compile</b> to object code, <b>link</b> object files and libraries into an executable, then <b>load</b> it into memory before execution.',
      'A <b>static linker</b> copies library code into the executable at build time. A <b>dynamic linker</b> resolves shared libraries (DLLs / <code>.so</code> files) at load time or even at first call, so many programs share one copy in memory. Dynamic linking saves space and allows library updates without rebuilding — but it creates dependency problems such as “DLL hell” when the wrong version is found.',
      'The <b>loader</b> maps the executable into the address space, sets up the stack and heap, and jumps to the entry point. Modern systems combine linking and loading in one dynamic loader.']},
  {h:'Kernel designs',
   p:['<b>Monolithic:</b> one large kernel in one address space. Fast because everything can call everything directly; risky because one bad driver can crash everything.',
      '<b>Layered:</b> each layer may only use the layers below. Easy to debug and reason about, but every request may pass through many layers, costing performance.',
      '<b>Microkernel:</b> keep only scheduling, basic memory management, and message passing in the kernel; move file systems, drivers, and network stacks into user space. More reliable and secure because a crashed service can restart without killing the kernel, but message passing is slower than a direct function call.',
      '<b>Modules:</b> a small core plus loadable modules that can be added at run time (Linux kernel modules, macOS kexts). Flexible, but modules still run in kernel space, so a buggy module can still take the core down.',
      '<b>Hybrid:</b> mix the approaches. macOS uses a Mach microkernel plus BSD and driver code in the kernel; Windows and Android also blend designs.']},
  {h:'Booting and debugging',
   p:['<b>Booting</b> starts with firmware (BIOS/UEFI) running a <b>bootstrap loader</b>, which loads the kernel. The kernel initialises hardware and data structures, then starts the first user process (<code>init</code> / <code>systemd</code>), which starts the rest of the system.',
      'When things go wrong, the OS gives you tools: <b>core dumps</b> and <b>crash dumps</b> for post-mortem analysis, <b>tracing</b> (strace, dtrace, perf) to watch system calls and kernel events, <b>logging</b>, and <b>profiling</b> to find hot spots. Knowing these tools is part of understanding the OS, not an afterthought.']}
 ],
 acts:[
  {key:'params',title:'Passing system-call parameters',desc:'Change how many arguments a call needs and watch them move from registers to a memory table.',lab:paramsLab},
  {key:'struct',title:'Kernel structure fault injector',desc:'Visit five kernel designs, break a component, and see how far the damage spreads.',lab:structLab}
 ]
});
