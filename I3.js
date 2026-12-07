/* ================= LESSON 3 : I/O AND DISPLAY ================= */
function ioSim(done){const used=new Set();let N=4,W=6;const O=1;
 const out=h('div');
 const nS=Slider('Words to transfer (N)',1,8,N,v=>{N=v;draw();});
 const wS=Slider('Device wait per word (W units)',2,10,W,v=>{W=v;draw();});
 let mode='poll';
 const seg=Seg([['poll','Polling'],['int','Interrupts'],['dma','DMA']],'poll',m=>{mode=m;used.add(m);draw();if(used.size>=3)done();});
 used.add('poll');
 function lane(label,blocks){return h('div',{class:'lane-row'},h('b',{class:'mono'},label),h('div',{class:'lane'},blocks.map(([c,u,t])=>h('div',{class:'blk '+c,style:`flex:${u}`},t||''))));}
 function draw(){N=+nS.inp.value;W=+wS.inp.value;
  let waste,free,total,note;const dev=[],cpu=[];
  if(mode==='poll'){waste=N*W;free=0;total=N*W;note=`The CPU asks “ready yet?” over and over for ${W} units per word, so waste = N × W = ${N} × ${W} = <b>${waste}</b> units.`;
   for(let i=0;i<N;i++){cpu.push(['busy',W,'wait']);}
   dev.push(['dev',total,'device working']);}
  else if(mode==='int'){waste=N*O;free=N*W;total=N*(W+O);note=`The CPU does other work while waiting, but pays ${O} unit to handle each interrupt. Waste = N × O = <b>${waste}</b>, free time = N × W = <b>${free}</b>.`;
   for(let i=0;i<N;i++){cpu.push(['free',W,'free']);cpu.push(['busy',O,'ISR']);}
   dev.push(['dev',total,'device working']);}
  else{waste=2*O;free=N*W;total=N*W+2*O;note=`The DMA controller moves the whole block. The CPU pays ${O} unit to set it up and ${O} unit for the completion interrupt. Waste = 2 × O = <b>${waste}</b>, free time = N × W = <b>${free}</b>.`;
   cpu.push(['busy',O,'set']);cpu.push(['free',N*W,'free for other work']);cpu.push(['busy',O,'done']);
   dev.push(['dev',total,'DMA moves block']);}
  out.replaceChildren(lane('CPU',cpu),lane('Device',dev),h('p',{class:'msg',html:note}),h('p',{class:'muted'},'Toy model: real costs vary, but the pattern is real — polling wastes CPU, interrupts per word still cost, DMA pays once per block.'));}
 draw();
 return h('div',null,seg.el,nS.el,wS.el,h('p',{class:'muted'},'Interrupt handling costs 1 unit here. Try all three modes to finish.'),out);}

function asyncLab(done){let moves=0;const out=h('div');const L=h('input',{type:'range',min:1,max:12,value:4,'aria-label':'device latency',oninput:()=>{moves++;draw();if(moves>=4)done();}});
 function lane(label,blocks){return h('div',{class:'lane-row'},h('b',{class:'mono'},label),h('div',{class:'lane'},blocks.map(([c,u,t])=>h('div',{class:'blk '+c,style:`flex:${u}`},t))));}
 function draw(){const l=+L.value;const work=6;
  const b=3*l+work,nb=Math.max(3*l,work)+3,as=Math.max(work,l)+1;
  const bl=[];for(let i=0;i<3;i++)bl.push(['busy',l,'wait']);bl.push(['free',work,'work']);
  out.replaceChildren(
   lane('Blocking',bl),
   lane('Non-blocking',[['free',work,'work'],['busy',3,'polls']]),
   lane('Async',[['busy',1,'start'],['free',Math.max(work,l),'work + I/O overlap']]),
   h('p',{class:'msg',html:`Read latency L = <b>${l}</b>. Blocking T = 3L + 6 = <b>${b}</b>. Non-blocking: each poll costs 1 unit, T ≈ <b>${nb}</b>. Async T = max(6, L) + 1 = <b>${as}</b>.`}),
   h('p',{class:'muted'},'Toy model: three reads and 6 units of other work. Move the slider at least four times to finish.'));}
 draw();
 return h('div',null,h('label',{class:'mono'},'How slow is the device? (L)',L),out);}

function spoolLab(done){let on=true,ran=0;const out=h('div');
 const sw=h('button',{class:'btn',type:'button',onclick:()=>{on=!on;sw.textContent=on?'Spooling: ON':'Spooling: OFF';ran++;draw();if(ran>=2)done();}},'Spooling: ON');
 function lane(label,blocks){return h('div',{class:'lane-row'},h('b',{class:'mono'},label),h('div',{class:'lane'},blocks.map(([c,u,t])=>h('div',{class:'blk '+c,style:`flex:${u}`},t||''))));}
 function draw(){
  const seq=on?['A','A','A','A','A','B','B','B','B','B','C','C','C','C','C']:['A','B','C','A','B','C','A','B','C','A','B','C','A','B','C'];
  const printer=seq.map(x=>['dev',1,x]);
  const cpu=on?[['busy',3,'queue'],['free',12,'other work']]:[['busy',15,'blocked on printer']];
  const jobs=h('div',{class:'jobs'},['A','B','C'].map(j=>h('span',{class:'job'},`Job ${j}: 5 pages`)));
  out.replaceChildren(jobs,lane('CPU',cpu),lane('Printer',printer),
   h('p',{class:'msg '+(on?'good':''),html:on
    ?'<b>Spooling ON:</b> each job is copied to a queue on disk. The CPU spends 3 units enqueueing all three jobs, then is free for 12 units of other work. The printer never idles and jobs print in order.'
    :'<b>Spooling OFF:</b> every process waits for the printer directly. The CPU is blocked for the whole 15 units and the printed pages interleave across jobs.'}),
   h('p',{class:'muted'},'Toggle the switch twice to finish the lab.'));
 }
 draw();
 return h('div',null,h('div',{class:'btnrow'},sw),out);}

/* ---------- lesson definition ---------- */
registerLesson({
 id:3,title:'I/O and Display Interfaces',sub:'How the CPU talks to devices: buses, controllers, polling, interrupts, DMA, and the difference between blocking, non-blocking, and asynchronous I/O.',
 topics:['Buses & controllers','Polling vs interrupts vs DMA','Blocking / non-blocking / async','Kernel I/O subsystem','Life of a read request'],
 sections:[
  {h:'Buses and controllers',
   p:['A computer is a set of components connected by <b>buses</b>. The CPU, memory, and devices all sit on these wires (or on modern point-to-point links such as PCIe). A <b>device controller</b> is the hardware that operates one device: it has registers the CPU can read and write, plus a local buffer for data.',
      'The CPU never “knows” how a disk works. It writes commands to the controller’s registers and reads status back. A <b>device driver</b> is the kernel code that knows the details of one controller and exposes a uniform interface to the rest of the OS.'],
   callout:{kind:'tip',label:'Mental model',text:'CPU ↔ controller registers = control. Controller ↔ device = the controller’s job. Driver = the translator that hides the difference between controllers.'}},
  {h:'Polling, interrupts, and DMA',
   p:['<b>Polling:</b> the CPU repeatedly reads the status register until the device is ready. Simple, and fine for a very fast device, but it burns CPU cycles while waiting.',
      '<b>Interrupts:</b> the CPU starts the device, then does other work. When the device finishes, it raises an interrupt; the CPU saves state, runs the interrupt service routine (ISR), and resumes. Better CPU utilisation, but every word transferred can cost an interrupt — expensive when there are millions of bytes.',
      '<b>DMA (direct memory access):</b> the CPU programs a DMA controller with the memory address and length, then walks away. The controller moves the whole block directly to or from memory and raises one interrupt when the block is done. This is how disks, network cards, and GPUs move large amounts of data.'],
   callout:{kind:'warn',label:'Common mistake',text:'DMA does not remove the CPU from the transfer — it removes the CPU from <i>copying each word</i>. The CPU still sets up the transfer and handles the completion interrupt.'}},
  {h:'Blocking, non-blocking, and asynchronous I/O',
   p:['<b>Blocking:</b> the process calls <code>read()</code> and sleeps until the data is ready. Easy to program; the process cannot do anything else meanwhile.',
      '<b>Non-blocking:</b> the call returns immediately. If the data is not ready it returns “would block” (or partial data), and the program must poll or try again later. The process stays runnable, but polling still costs time.',
      '<b>Asynchronous:</b> the process starts the operation and continues. The OS completes the transfer in the background and later notifies the process (signal, callback, completion queue, or <code>select</code>/<code>epoll</code> readiness). This gives the best overlap when there is other work to do, but the program must manage in-flight operations.',
      'Rule of thumb: blocking is simplest; non-blocking avoids sleeping but wastes cycles polling; asynchronous maximises overlap but adds complexity.']},
  {h:'The kernel I/O subsystem',
   p:['The kernel sits between applications and drivers and provides common services:',
      '<b>Buffering</b> absorbs speed mismatches and holds data while it is being transferred. <b>Caching</b> keeps recently used data in fast memory. <b>Spooling</b> queues output for a dedicated device (classically a printer) so processes do not wait for it. The subsystem also handles <b>error reporting</b>, <b>device reservation</b>, and <b>scheduling</b> of I/O requests.'],
   list:['<b>Scheduling:</b> reorder requests to improve throughput (e.g. disk elevator algorithms).','<b>Buffering:</b> copy through kernel memory when producer and consumer speeds differ.','<b>Caching:</b> keep a copy of data that is likely to be read again.','<b>Spooling:</b> turn a dedicated device into a queue shared by many processes.']},
  {h:'Life of a read request',
   p:['Trace one <code>read(fd, buf, n)</code> from start to finish:',
      'The program traps into the kernel. The kernel checks the file descriptor and permissions, looks up the file’s data, and checks the page cache. On a hit, it copies data to the user buffer and returns. On a miss, it issues a request to the device driver, blocks the process, and schedules someone else.',
      'The driver programs the controller (or DMA engine). The device transfers data to memory and interrupts. The ISR wakes the waiting process, the kernel copies or maps the data into the user buffer, and the process becomes runnable again. The scheduler eventually resumes it, and <code>read()</code> returns the byte count.'],
   callout:{kind:'tip',label:'Big picture',text:'Every layer adds overhead but buys something: the system call buys protection, buffering buys speed matching, DMA buys CPU freedom, and scheduling buys fairness.'}}
 ],
 acts:[
  {key:'io',title:'Polling vs interrupts vs DMA',desc:'Change the transfer size and device speed, then compare CPU waste and free time across all three strategies.',lab:ioSim},
  {key:'async',title:'Blocking vs non-blocking vs async',desc:'Slide the device latency and compare total time for three reads under each I/O style.',lab:asyncLab},
  {key:'spool',title:'Spooling a printer',desc:'Toggle spooling on and off to see how a queue frees the CPU from a slow dedicated device.',lab:spoolLab}
 ]
});
