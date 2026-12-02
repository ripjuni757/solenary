'use strict';
// Cannon US Planner: independent student-built timetable from photographed 2026–27 planner pages.
(async function(){
  const $=id=>document.getElementById(id);
  const boot=$('cannonBoot');
  const client=window.daymarkClient;
  if(!client){boot.textContent='Supabase configuration is missing. Open the main Solenary planner first.';return;}
  let user;
  try{const {data,error}=await client.auth.getUser();if(error||!data?.user){location.replace('login.html');return;}user=data.user;}
  catch(e){boot.textContent='Could not verify your account. Check your connection and reload.';return;}
  const school=user.user_metadata?.solenary_school;
  const division=user.user_metadata?.solenary_school_division;
  if(school!=='cannon' || division!=='upper'){
    boot.innerHTML='This workspace is for Cannon Upper School accounts. To enable it, open <a href="index.html">Solenary → Settings → School affiliation</a> and select Cannon School / Upper School.';
    return;
  }
  const USER_ID=user.id;
  const PROFILE_ID='__solenary_cannon_us_profile_v1__';
  const emptyClass=()=>({name:'',teacher:'',room:'',subject:''});
  const SUBJECTS=['','Math','English','Science','Social Studies','World Language','Arts','Other'];
  const schoolTaskPrefix='cannon-';
  let schoolTasks=[];
  const validSchoolDate=k=>/^20\d{2}-\d{2}-\d{2}$/.test(String(k||''))&&!Number.isNaN(new Date(k+'T12:00:00').getTime());
  const inferSubject=(name)=>{
    const n=String(name||'').toLowerCase().replace(/[^a-z0-9]+/g,' ');
    if(/\b(history|social studies|social science|civics|government|geography|economics|economy|apush|politics|world history|us history|american history)\b/.test(n))return 'Social Studies';
    if(/\b(spanish|french|latin|mandarin|chinese|german|italian|japanese|arabic|portuguese|world language|foreign language)\b/.test(n))return 'World Language';
    if(/\b(math|algebra|geometry|calculus|statistics|precalculus|pre calculus|trigonometry)\b/.test(n))return 'Math';
    if(/\b(english|literature|writing|reading|language arts|composition)\b/.test(n))return 'English';
    if(/\b(science|biology|chemistry|physics|anatomy|ecology|environmental|astronomy|biotech)\b/.test(n))return 'Science';
    if(/\b(arts|art|music|band|ensemble|orchestra|choir|chorus|theater|theatre|drama|acting|guitar|piano|photography|drawing|painting|ceramics|dance)\b/.test(n))return 'Arts';
    return 'Other';
  };
  const classSubject=letter=>{const c=profile.classes[letter]||emptyClass();return c.subject||inferSubject(c.name)};
  const defaults=()=>({version:1,classes:Object.fromEntries('ABCDEF'.split('').map(a=>[a,emptyClass()])),advisory:'',zeroHour:'',overrides:{},daily:{}});
  let profile=defaults();
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad=n=>String(n).padStart(2,'0');
  const dateKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const parseDate=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12)};
  const plusDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
  const monday=d=>plusDays(d,-((d.getDay()+6)%7));
  const fmt=(d,opts)=>new Intl.DateTimeFormat('en-US',opts).format(d);
  const make=(mode,drop,notice='',variant='')=>({mode,drop,notice,variant});
  // One-week school-announced drop flop (Nov 9–13, 2026): Math and World Language swap Nov 10–13.
  const printed={
    '2026-11-09':make('six','Social Studies Drop','Six-block / Success Day','core'),
    '2026-11-10':make('1','Math Drop'),
    '2026-11-11':make('2','Math Drop (E, F)'),
    '2026-11-12':make('3','World Language Drop'),
    '2026-11-13':make('1','World Language Drop (A, C)'),
    '2026-11-16':make('2','Social Studies Drop'),
    '2026-11-17':make('3','Social Studies Drop (D, B)'),
    '2026-11-18':make('six','Arts Drop','Six-block day','student'),
    '2026-11-19':make('1','No Drop','Special schedule — start cycle'),
    '2026-11-20':make('early','No Drop','Special schedule — finish cycle. Buses at 11:45.'),
    '2026-11-30':make('1','English Drop'),
    '2026-12-01':make('2','English Drop (E, F)'),
    '2026-12-02':make('3','Science Drop'),
    '2026-12-03':make('1','Science Drop (A, C)'),
    '2026-12-04':make('2','World Language Drop'),
    '2026-12-07':make('3','World Language Drop (D, B)'),
    '2026-12-08':make('1','Math Drop'),
    '2026-12-09':make('2','Math Drop (E, F)'),
    '2026-12-10':make('3','Social Studies Drop'),
    '2026-12-11':make('assembly','No Drop','Project Wrap-In • Stadium assembly • Pancake breakfast • Talent show • Buses leave 11:45'),
    '2026-12-14':make('1','Social Studies Drop (A, C)'),
    '2026-12-15':make('2','Arts Drop'),
    '2026-12-16':make('3','Arts Drop (D, B)','Special schedule: Student Life 11:40–12:25','student-early'),
    '2026-12-17':make('1','No Drop','Special schedule — start cycle'),
    '2026-12-18':make('early','No Drop','Special schedule — finish cycle / early dismissal. Buses 11:45.')
  };
  for(let d=parseDate('2026-11-23');dateKey(d)<='2026-11-27';d=plusDays(d,1))printed[dateKey(d)]=make('closed','', 'No school — Thanksgiving Break');
  for(let d=parseDate('2026-12-21');dateKey(d)<='2027-01-01';d=plusDays(d,1)){
    if(d.getDay()!==0&&d.getDay()!==6)printed[dateKey(d)]=make('closed','', 'No school — Winter Break');
  }
  for(let d=parseDate('2027-01-04');dateKey(d)<='2027-01-08';d=plusDays(d,1))printed[dateKey(d)]=make('winterm','', 'Winterm — no regular A–F block rotation');
  printed['2026-11-06']=make('closed','','Parent conferences — no classes');
  // January–March 2027 transcribed from user-supplied 2026–27 printed planner pages 60–83.
  // Day 2 of Feb 10 has two separately labeled drops; newline keeps both rules.
  Object.assign(printed,{
    '2027-01-11':make('six','English Drop','Six-block day','core'),
    '2027-01-12':make('1','Science Drop'),
    '2027-01-13':make('2','Science Drop (E, F)'),
    '2027-01-14':make('3','World Language Drop'),
    '2027-01-15':make('1','World Language Drop (A, C)'),
    '2027-01-18':make('closed','','No school — Martin Luther King Jr. Day'),
    '2027-01-19':make('2','Math Drop'),
    '2027-01-20':make('3','Math Drop (D, B)'),
    '2027-01-21':make('1','Social Studies Drop'),
    '2027-01-22':make('2','Social Studies Drop (E, F)'),
    '2027-01-25':make('3','Arts Drop'),
    '2027-01-26':make('1','Arts Drop (A, C)'),
    '2027-01-27':make('2','English Drop'),
    '2027-01-28':make('3','English Drop (D, B)'),
    '2027-01-29':make('six','Science Drop','Six-block day','student'),
    '2027-02-01':make('1','World Language Drop'),
    '2027-02-02':make('2','World Language Drop (E, F)'),
    '2027-02-03':make('3','Math Drop'),
    '2027-02-04':make('1','Math Drop (A, C)'),
    '2027-02-05':make('2','Social Studies Drop'),
    '2027-02-08':make('3','Social Studies Drop (D, B)'),
    '2027-02-09':make('1','Arts Drop'),
    '2027-02-10':make('2','Arts Drop (E, F)\nEnglish Drop (C, A)'),
    '2027-02-11':make('3','English Drop'),
    '2027-02-12':make('closed','','No classes — Teacher Workday'),
    '2027-02-15':make('closed','','No school — Presidents Day'),
    '2027-02-16':make('closed','','No classes — Educator Professional Development Day'),
    '2027-02-17':make('six','World Language Drop','Six-block day','student'),
    '2027-02-18':make('1','Science Drop'),
    '2027-02-19':make('2','Science Drop (E, F)'),
    '2027-02-22':make('3','Math Drop'),
    '2027-02-23':make('1','Math Drop (A, C)'),
    '2027-02-24':make('2','Social Studies Drop'),
    '2027-02-25':make('3','Social Studies Drop (D, B)'),
    '2027-02-26':make('1','Arts Drop'),
    '2027-03-01':make('2','Arts Drop (E, F)'),
    '2027-03-02':make('3','English Drop'),
    '2027-03-03':make('1','English Drop (A, C)'),
    '2027-03-04':make('2','World Language Drop'),
    '2027-03-05':make('3','World Language Drop (D, B)'),
    '2027-03-08':make('six','Science Drop','Six-block day • Juniors and Sophomores off-campus','core'),
    '2027-03-09':make('1','Math Drop'),
    '2027-03-10':make('2','Math Drop (E, F)'),
    '2027-03-11':make('service','','Day of Service • Early dismissal'),
    '2027-03-12':make('closed','','No classes — Parent Conferences'),
    '2027-03-15':make('3','Social Studies Drop'),
    '2027-03-16':make('1','Social Studies Drop (A, C)'),
    '2027-03-17':make('2','Arts Drop'),
    '2027-03-18':make('3','Arts Drop (D, B)'),
    '2027-03-19':make('six','English Drop','Six-block day','student')
  });
  const knownMin='2026-11-09',knownMax='2027-03-19';
  let chosen=dateKey(new Date())<knownMin?knownMin:dateKey(new Date());
  let week=monday(parseDate(chosen));
  let toastTimer;
  let toastHandler=null;
  // Toasts can carry one action (e.g., Undo). Messages with an action stay up longer.
  function alertUser(message,action){
    const el=$('toast'),btn=$('toastAction');
    $('toastText').textContent=message;el.hidden=false;
    toastHandler=action?.run||null;btn.hidden=!action;btn.textContent=action?.label||'Undo';
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.hidden=true;toastHandler=null},action?7000:3000);
  }
  $('toastAction').addEventListener('click',()=>{const run=toastHandler;toastHandler=null;$('toast').hidden=true;clearTimeout(toastTimer);if(run)run();});
  function normClass(raw){return {name:String(raw?.name??'').slice(0,140),teacher:String(raw?.teacher??'').slice(0,120),room:String(raw?.room??'').slice(0,80),subject:SUBJECTS.includes(raw?.subject)?raw.subject:''}}
  function normalize(saved){const base=defaults(); if(!saved||saved.version!==1)return base;
    for(const l of 'ABCDEF')base.classes[l]=normClass(saved.classes?.[l]);
    base.advisory=String(saved.advisory??'').slice(0,120);
    base.zeroHour=String(saved.zeroHour??'').slice(0,120);
    if(saved.overrides&&typeof saved.overrides==='object'){
      for(const [k,v] of Object.entries(saved.overrides).slice(0,400)){
        if(/^20\d{2}-\d\d-\d\d$/.test(k)&&v&&typeof v==='object')base.overrides[k]={mode:['1','2','3','six','early','closed','special','service'].includes(v.mode)?v.mode:'',drop:String(v.drop??'').slice(0,140),notice:String(v.notice??'').slice(0,350)};
      }
    }
    if(saved.daily&&typeof saved.daily==='object'){
      for(const [k,v] of Object.entries(saved.daily).slice(0,450)){
        if(/^20\d{2}-\d\d-\d\d$/.test(k)&&v&&typeof v==='object')base.daily[k]={priorities:Array.from({length:3},(_,i)=>String(v.priorities?.[i]??'').slice(0,180)),notes:String(v.notes??'').slice(0,3000)};
      }
    }
    return base;
  }
  try{
    const {data,error}=await client.from('daymark_tasks').select('task').eq('user_id',USER_ID).eq('task_id',PROFILE_ID).maybeSingle();
    if(error)throw error;
    if(data?.task)profile=normalize(data.task);
  }catch(e){boot.textContent=`Could not load Cannon planner: ${e.message||'Database error'}. Please check your account and Supabase setup.`;return;}
  // A school assignment is a normal Solenary task with school metadata.
  // This means Daily Compass, the main calendar, and the Upper School planner all
  // observe the same per-user completion state; no new SQL table is needed.
  // v13 adds cannon.progress (manual 0–100), cannon.steps (checklist / study plan)
  // and cannon.plan (the inputs used to build the plan) inside the same JSON.
  const Plan=window.SolenaryStudyPlan;
  if(!Plan){boot.textContent='Study-plan module failed to load. Reload the page.';return;}
  const todayKey=()=>dateKey(new Date());
  const validKeyOrNull=k=>validSchoolDate(k)?k:null;
  function normSteps(raw){
    if(!Array.isArray(raw))return [];
    return raw.slice(0,80).filter(s=>s&&typeof s==='object'&&String(s.text||'').trim()).map((s,i)=>({
      id:/^[a-zA-Z0-9_-]{1,40}$/.test(String(s.id||''))?String(s.id):'s'+i,
      text:String(s.text).trim().slice(0,160),date:validKeyOrNull(s.date),
      minutes:Math.min(600,Math.max(0,Math.round(Number(s.minutes)||0))),done:s.done===true,kind:s.kind==='plan'?'plan':'custom'}));
  }
  function normPlan(raw){
    if(!raw||typeof raw!=='object')return null;
    return {size:Plan.SIZES[raw.size]?raw.size:'medium',dailyMinutes:Math.min(480,Math.max(10,Number(raw.dailyMinutes)||45)),start:validKeyOrNull(raw.start),
      topics:Array.isArray(raw.topics)?raw.topics.slice(0,30).map(t=>({name:String(t?.name||'').slice(0,80),level:Math.min(5,Math.max(1,Number(t?.level)||3))})).filter(t=>t.name):[]};
  }
  function normSchoolTask(t){
    if(!t||typeof t.title!=='string'||!t.cannon||!validSchoolDate(t.cannon.schoolDate)||!/^[A-F]$/.test(t.cannon.block)||!validSchoolDate(t.date))return null;
    return {...t,cannon:{...t.cannon,progress:Math.min(100,Math.max(0,Math.round(Number(t.cannon.progress)||0))),steps:normSteps(t.cannon.steps),plan:normPlan(t.cannon.plan)}};
  }
  async function refreshSchoolTasks(){
    const list=[];
    for(let offset=0;;offset+=400){
      const {data,error}=await client.from('daymark_tasks')
        .select('task_id,task').eq('user_id',USER_ID)
        .like('task_id',schoolTaskPrefix+'%').order('task_id',{ascending:true})
        .range(offset,offset+399);
      if(error)throw error;
      list.push(...(data||[]));
      if(!data||data.length<400)break;
    }
    schoolTasks=list.map(row=>normSchoolTask(row.task)).filter(Boolean);
  }
  try {await refreshSchoolTasks();}
  catch(e){boot.textContent='Could not load your school assignments: '+(e.message||'Database error');return;}
  const schoolTasksFor=(day,letter)=>schoolTasks.filter(t=>t.cannon.schoolDate===day&&t.cannon.block===letter);
  const schoolTaskKinds=['Assignment','Homework','Quiz','Test','Exam','Project','Reading','Presentation','Class note'];
  const planByDefault=['Quiz','Test','Exam','Project','Presentation'];
  const taskHeading=t=>t.cannon?.title||t.title;
  const className=letter=>profile.classes[letter]?.name||('Block '+letter);
  const findTask=id=>schoolTasks.find(t=>t.id===id);
  const newId=()=>schoolTaskPrefix+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
  // Writes one task and updates the local copy (no full reload, so checking things off feels instant).
  async function storeSchoolTask(task){
    const clean=normSchoolTask(task);if(!clean)throw new Error('Invalid assignment');
    const {error}=await client.from('daymark_tasks').upsert({user_id:USER_ID,task_id:clean.id,task:clean,updated_at:new Date().toISOString()},{onConflict:'user_id,task_id'});
    if(error)throw error;
    const i=schoolTasks.findIndex(t=>t.id===clean.id);
    if(i>=0)schoolTasks[i]=clean;else schoolTasks.push(clean);
    return clean;
  }
  let saving=false,saveQueued=false;
  async function saveProfile(){
    if(saving){saveQueued=true;return;}
    saving=true;
    do{
      saveQueued=false;
      const snapshot=JSON.parse(JSON.stringify(profile));
      try{
        const {error}=await client.from('daymark_tasks').upsert({user_id:USER_ID,task_id:PROFILE_ID,task:snapshot,updated_at:new Date().toISOString()},{onConflict:'user_id,task_id'});
        if(error)throw error;
        $('saveStatus').textContent='Saved to your Solenary account.';
      }catch(e){$('saveStatus').textContent='Save failed. Please try again.';alertUser('Could not save: '+(e.message||'connection error'));}
    }while(saveQueued);
    saving=false;
  }
  const modeName={1:'US Day 1',2:'US Day 2',3:'US Day 3',six:'Six-block day',early:'Early dismissal',assembly:'Special schedule',closed:'No school',winterm:'Winterm',special:'Special schedule',service:'Day of Service'};
  function daySpec(k){const r=printed[k];const override=profile.overrides[k];if(!override)return r||null;
    const mode=override.mode||r?.mode||'';
    if(!mode)return r||null;
    return {mode,drop:override.drop!==''?override.drop:(r?.drop||''),notice:override.notice||r?.notice||'',variant:r?.variant||'student',overridden:true};
  }
  const blocks={1:['A','B','C','D'],2:['E','F','C','A'],3:['D','B','F','E']};
  const block=(type,time,name,extra='')=>({type,time,name,extra});
  function parsedDrops(spec){
    return String(spec?.drop||'').split(/\n|;/).map(s=>s.trim()).filter(Boolean).map(raw=>{
      const m=/^(Math|English|Science|Social Studies|World Language|Arts) Drop(?:\s*\(([^)]*)\))?/i.exec(raw);
      return m?{subject:m[1].replace(/\b\w/g,c=>c.toUpperCase()),letters:m[2]?m[2].toUpperCase().match(/[A-F]/g):null,label:m[1]+' Drop'}:null;
    }).filter(Boolean);
  }
  function matchingDrop(spec,label){const subject=classSubject(label);
    return parsedDrops(spec).find(drop=>drop.subject.toLowerCase()===subject.toLowerCase()&&(!drop.letters||drop.letters.includes(label)))||null;
  }
  function course(label,time,k,spec){
    const c=profile.classes[label]||emptyClass(),drop=matchingDrop(spec,label),count=schoolTasksFor(k,label).length;
    const entries=schoolTasksFor(k,label).sort((a,b)=>Number(a.completed)-Number(b.completed)||a.date.localeCompare(b.date));
    const detail=[c.name&&drop?`${label} · ${c.name}`:'',c.teacher,c.room].filter(Boolean).join(' • ');
    const result=block(drop?'drop':'course',time,drop?drop.label:`${label} · ${c.name||'Add class name'}`,detail||'Click to add classwork or edit this block');
    result.letter=label;result.day=k;result.count=count;result.entries=entries.slice(0,2);result.drop=Boolean(drop);return result;
  }
  function schoolBlocks(k,spec){
    if(!spec)return [];
    if(spec.mode==='closed'||spec.mode==='winterm')return [block('closed','',spec.notice||'No regular classes')];
    if(spec.mode==='special')return [block('special','',spec.notice||'Special schedule — see school announcements')];
    if(spec.mode==='service')return [block('zero','7:25–8:05',profile.zeroHour||'Zero Hour'),block('advisory','8:10–8:20',profile.advisory||'Advisory'),block('notice','After advisory','Day of Service'),block('special','', 'Early dismissal — confirm time with school')];
    const base=[block('zero','7:25–8:05',profile.zeroHour||'Zero Hour'),block('advisory','8:10–8:20',profile.advisory||'Advisory')];
    if(spec.mode==='assembly')return [...base,block('notice','8:30–9:15','Project Wrap-In'),block('notice','9:30–10:00','Assembly in stadium'),block('notice','10:00–10:30','Pancake breakfast'),block('notice','10:30–11:30','Talent show'),block('special','11:45','Buses leave • early dismissal')];
    if(spec.mode==='early')return [...base,course('E','8:25–9:35',k,spec),course('F','9:40–10:50',k,spec),block('lunch','10:50–11:35','Lunch / early dismissal'),block('special','11:45','Buses leave')];
    if(spec.mode==='six'){
      return [...base,course('A','8:25–9:10',k,spec),course('E','9:15–10:00',k,spec),course('B','10:05–10:50',k,spec),block('lunch','10:50–11:35','Lunch'),course('C','11:40–12:25',k,spec),block('flex','12:30–1:15',spec.variant==='core'?'CoRE Time':'Student Life'),course('F','1:20–2:05',k,spec),course('D','2:10–2:55',k,spec),block('flex','3:00–3:45','Office Hours')];
    }
    const sequence=blocks[spec.mode];if(!sequence)return [];
    const wd=parseDate(k).getDay();
    let flex={1:'CoRE Time',2:'Office Hours',3:'Student Life',4:'Office Hours',5:'Student Life'}[wd]||'Flex period';
    if(spec.variant==='student-early')return [...base,course(sequence[0],'8:25–9:35',k,spec),course(sequence[1],'9:40–10:50',k,spec),block('lunch','10:50–11:35','Lunch'),block('flex','11:40–12:25','Student Life'),course(sequence[2],'12:30–1:40',k,spec),course(sequence[3],'1:45–2:55',k,spec),block('flex','3:00–3:45','Office Hours')];
    return [...base,course(sequence[0],'8:25–9:35',k,spec),course(sequence[1],'9:40–10:50',k,spec),block('lunch','10:50–11:35','Lunch'),course(sequence[2],'11:40–12:50',k,spec),block('flex','12:55–1:40',flex),course(sequence[3],'1:45–2:55',k,spec),block('flex','3:00–3:45','Office Hours')];
  }
  const months=d=>fmt(d,{month:'long',year:'numeric'});
  // ---------- Small helpers for dates relative to the class rotation ----------
  // Dates on which a block actually meets (not dropped, not a closed day).
  function meetsOn(k,letter){const spec=daySpec(k);return schoolBlocks(k,spec).some(r=>r.letter===letter&&!r.drop)}
  function nextMeetings(letter,fromKey,count=2,limit=45){
    const out=[];let d=parseDate(fromKey);
    for(let i=0;i<limit&&out.length<count;i++){d=plusDays(d,1);const k=dateKey(d);if(meetsOn(k,letter))out.push(k);}
    return out;
  }
  function lastMeetingOnOrBefore(letter,k,limit=14){
    let d=parseDate(k);
    for(let i=0;i<=limit;i++){const key=dateKey(d);if(meetsOn(key,letter))return key;d=plusDays(d,-1);}
    return null;
  }
  const shortDate=k=>fmt(parseDate(k),{weekday:'short',month:'short',day:'numeric'});
  function relativeDue(k){
    const n=Plan.daysBetween(todayKey(),k);
    if(n===0)return 'due today';if(n===1)return 'due tomorrow';if(n===-1)return 'was due yesterday';
    if(n<0)return `${-n} days overdue`;if(n<7)return `due ${fmt(parseDate(k),{weekday:'long'})}`;return `in ${n} days`;
  }
  const bar=(pct,extra='')=>`<span class="c-progress ${extra}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${pct}% done"><span style="width:${pct}%"></span></span>`;
  const mins=m=>m>=60?`${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}`:`${m} min`;

  // ---------- Week grid + daily details ----------
  function render(){
    const end=plusDays(week,6);const sameMonth=week.getMonth()===end.getMonth();
    $('weekRange').textContent=sameMonth?`${fmt(week,{month:'long'})} ${week.getDate()}–${end.getDate()}, ${week.getFullYear()}`:`${fmt(week,{month:'short',day:'numeric'})} – ${fmt(end,{month:'short',day:'numeric',year:'numeric'})}`;
    $('weekStatus').textContent=dateKey(week)==='2026-11-09' ? 'School update: Math and World Language drops switched November 10–13 for the November 12 conference. Tap a class to view assignments.' : 'Click a class block to add work for that class, or a day heading to edit its priorities or schedule.';
    let html='';
    for(let i=0;i<5;i++){
      const d=plusDays(week,i), k=dateKey(d), spec=daySpec(k), active=k===chosen;
      const dayName=fmt(d,{weekday:'long'});
      const dayTitle=spec?modeName[spec.mode]||'School day':'Rotation not in reference';
      const rows=schoolBlocks(k,spec);
      html+=`<article class="c-day ${active?'is-selected':''} ${k===todayKey()?'is-today':''}" data-day="${k}">
        <button type="button" class="c-day-header" data-select="${k}" aria-pressed="${active}" aria-label="Select ${escape(dayName)}, ${escape(k)}">
          <span class="c-day-name">${escape(dayName.toUpperCase())}${k===todayKey()?' · TODAY':''}</span><div class="c-day-date">${escape(fmt(d,{month:'short',day:'numeric'}))}</div>
          <div class="c-day-daytype">${escape(dayTitle)}</div>${active?'<span class="c-selected-badge">SELECTED DAY</span>':''}
        </button>
        <div class="c-day-drop ${!spec?.drop?'none':''}">${escape(spec?.drop|| (spec?'No Drop':'Schedule not yet entered')).replaceAll('\n','<br>')}</div>
        <div class="c-day-blocks">${!spec?'<p class="c-no-reference">No verified day rotation for this date.<br>Select this day and choose “Edit selected date” to set it.</p>':rows.map(r=>r.letter?blockButton(r,k):`<div class="c-block ${escape(r.type)}"><div class="c-time">${escape(r.time||'SCHEDULE NOTICE')}</div><div class="c-name">${escape(r.name)}</div>${r.extra?`<div class="c-extra">${escape(r.extra)}</div>`:''}</div>`).join('')}${spec?.notice&&!['closed','winterm','assembly'].includes(spec.mode)?`<div class="c-block special"><div class="c-name">${escape(spec.notice)}</div></div>`:''}${dueBadges(k)}</div>
        </article>`;
    }
    $('weekGrid').innerHTML=html;
    const day=parseDate(chosen),spec=daySpec(chosen);
    $('selectedDateHeading').textContent=fmt(day,{weekday:'long',month:'long',day:'numeric'});
    $('selectedDateStatus').textContent=spec?(modeName[spec.mode]||''):'No rotation entered';
    const daily=profile.daily[chosen]||{priorities:['','',''],notes:''};
    for(let j=0;j<3;j++)$('priority'+(j+1)).value=daily.priorities?.[j]||'';
    $('dailyNotes').value=daily.notes||'';
    renderTracker();
  }
  function blockButton(r,k){
    const mini=r.entries?.length?`<span class="c-work-tasks">${r.entries.map(t=>{const p=Plan.progressOf(t);return `<span class="c-work-mini ${t.completed?'is-done':''}">${t.completed?'✓ ':''}${escape(t.cannon.type)} · ${escape(taskHeading(t))}<em>Due ${escape(fmt(parseDate(t.date),{month:'short',day:'numeric'}))}${!t.completed&&p?` · ${p}%`:''}</em>${!t.completed&&p?bar(p,'c-progress-thin'):''}</span>`}).join('')}</span>`:'';
    return `<button type="button" class="c-block c-block-button ${r.drop?'drop':''}" data-work-day="${k}" data-work-block="${r.letter}" title="Open ${escape(r.letter)} block on ${k}" aria-label="Classwork for ${escape(r.letter)} block, ${k}"><span class="c-time">${escape(r.time)}</span><span class="c-name">${escape(r.name)}</span>${r.extra?`<span class="c-extra">${escape(r.extra)}</span>`:''}${mini}<span class="c-work-count">${r.count?`${r.count} item${r.count===1?'':'s'} · Open ↗`:'＋ Add classwork'}</span></button>`;
  }
  // Tests/quizzes/projects due on a day are flagged at the bottom of that day, even if added from another block.
  function dueBadges(k){
    const due=schoolTasks.filter(t=>t.date===k&&!t.completed&&t.cannon.schoolDate!==k&&['Quiz','Test','Exam','Project','Presentation'].includes(t.cannon.type));
    return due.map(t=>`<button type="button" class="c-due-flag" data-open-prep="${escape(t.id)}"><strong>DUE · ${escape(t.cannon.type.toUpperCase())}</strong>${escape(taskHeading(t))} <em>${escape(className(t.cannon.block))} · ${Plan.progressOf(t)}% ready</em></button>`).join('');
  }

  // ---------- Assignment tracker ----------
  let trackerFilter='upcoming';
  function trackerBuckets(){
    const today=todayKey(),cls=$('trackerClass').value;
    const pool=schoolTasks.filter(t=>t.cannon.type!=='Class note'&&(!cls||t.cannon.block===cls));
    return {
      // “To do” = everything not finished; overdue work floats to the top so it can’t hide.
      upcoming:pool.filter(t=>!t.completed).sort((a,b)=>a.date.localeCompare(b.date)||a.title.localeCompare(b.title)),
      overdue:pool.filter(t=>!t.completed&&t.date<today).sort((a,b)=>a.date.localeCompare(b.date)),
      done:pool.filter(t=>t.completed).sort((a,b)=>b.date.localeCompare(a.date)),
      all:[...pool].sort((a,b)=>a.date.localeCompare(b.date))
    };
  }
  function renderClassFilter(){
    const sel=$('trackerClass'),cur=sel.value;
    sel.innerHTML='<option value="">All classes</option>'+'ABCDEF'.split('').map(l=>`<option value="${l}">${l} · ${escape(profile.classes[l].name||'Unnamed class')}</option>`).join('');
    sel.value=cur;
  }
  function trackerRow(t){
    const today=todayKey(),p=Plan.progressOf(t),pace=Plan.pace(t,today),late=!t.completed&&t.date<today;
    const steps=t.cannon.steps,doneSteps=steps.filter(s=>s.done).length;
    const planLabel=steps.length?`${doneSteps}/${steps.length} steps`:(Plan.isAssessment(t.cannon.type)?'＋ Study plan':'Track progress');
    return `<div class="c-trow ${t.completed?'is-done':''} ${late?'is-late':''}" data-row="${escape(t.id)}">
      <label class="c-trow-check"><input type="checkbox" data-task-toggle="${escape(t.id)}" ${t.completed?'checked':''} aria-label="Mark ${escape(taskHeading(t))} complete"></label>
      <button type="button" class="c-trow-main" data-open-prep="${escape(t.id)}">
        <span class="c-trow-title"><span class="c-work-type">${escape(t.cannon.type)}</span><strong>${escape(taskHeading(t))}</strong></span>
        <small>${escape(className(t.cannon.block))} · ${escape(shortDate(t.date))} · <span class="${late?'c-late-text':''}">${t.completed?'completed':escape(relativeDue(t.date))}</span></small>
        <span class="c-trow-progress">${bar(p,pace?'tone-'+pace.tone:'')}<span class="c-progress-label">${p}%${pace&&!t.completed?` · <span class="tone-text-${pace.tone}">${escape(pace.label)}</span>`:''}</span></span>
      </button>
      <div class="c-trow-actions">
        <button type="button" class="c-chip-button" data-open-prep="${escape(t.id)}" data-open-builder="${steps.length?'':'1'}">${escape(planLabel)}</button>
        <button type="button" class="c-icon-button" data-edit-task="${escape(t.id)}" aria-label="Edit ${escape(taskHeading(t))}" title="Edit">✎</button>
        <button type="button" class="c-icon-button c-icon-danger" data-delete-task="${escape(t.id)}" aria-label="Delete ${escape(taskHeading(t))}" title="Delete">🗑</button>
      </div></div>`;
  }
  function renderTracker(){
    renderClassFilter();
    const b=trackerBuckets(),today=todayKey();
    for(const tab of $('trackerTabs').querySelectorAll('[data-filter]')){
      const f=tab.dataset.filter;tab.setAttribute('aria-selected',String(f===trackerFilter));tab.classList.toggle('is-active',f===trackerFilter);
      tab.querySelector('span').textContent=b[f].length?b[f].length:'';
      tab.classList.toggle('has-alert',f==='overdue'&&b.overdue.length>0);
    }
    const list=b[trackerFilter];
    const empty={upcoming:'Nothing to do. Press “New assignment” (or N) to add homework, a test, or a project.',overdue:'Nothing overdue — nice work.',done:'Completed work will show up here.',all:'No schoolwork yet. Press “New assignment” to add your first one.'}[trackerFilter];
    $('trackerList').innerHTML=list.length?list.map(trackerRow).join(''):`<p class="c-no-work">${empty}</p>`;
    $('clearCompleted').hidden=!(trackerFilter==='done'&&list.length);
    // Overview: everything due in the next 14 days (including what you already finished).
    const horizon=Plan.addDays(today,13);
    const window14=schoolTasks.filter(t=>t.cannon.type!=='Class note'&&t.date>=today&&t.date<=horizon);
    const avg=window14.length?Math.round(window14.reduce((s,t)=>s+Plan.progressOf(t),0)/window14.length):0;
    const thisWeek=b.upcoming.filter(t=>t.date>=today&&t.date<=Plan.addDays(today,6)).length;
    const assess=b.upcoming.filter(t=>Plan.isAssessment(t.cannon.type)&&t.date>=today&&t.date<=horizon);
    const next=assess[0];
    $('trackerOverview').innerHTML=`<div class="c-overview-top"><div><div class="c-eyebrow">NEXT 14 DAYS</div><div class="c-overview-number">${avg}<small>%</small></div><div class="c-overview-caption">average progress across ${window14.length} item${window14.length===1?'':'s'}</div></div>
      <ul class="c-overview-stats"><li><strong>${thisWeek}</strong> due this week</li><li class="${b.overdue.length?'is-alert':''}"><strong>${b.overdue.length}</strong> overdue</li><li><strong>${assess.length}</strong> test${assess.length===1?'':'s'} / quiz${assess.length===1?'':'zes'} ahead</li></ul></div>
      ${bar(avg,'c-progress-lg')}
      ${next?`<button type="button" class="c-next-assessment" data-open-prep="${escape(next.id)}"><span class="c-eyebrow">NEXT ASSESSMENT</span><strong>${escape(next.cannon.type)}: ${escape(taskHeading(next))}</strong><small>${escape(className(next.cannon.block))} · ${escape(relativeDue(next.date))} · ${Plan.progressOf(next)}% ready${next.cannon.steps.length?'':' · no study plan yet'}</small></button>`:''}`;
    renderTodayPrep();
  }
  function renderTodayPrep(){
    const today=todayKey(),rows=[];
    for(const t of schoolTasks){
      if(t.completed)continue;
      for(const s of t.cannon.steps)if(s.date&&s.date<=today&&(!s.done||s.date===today))rows.push({t,s});
    }
    rows.sort((a,b)=>Number(a.s.done)-Number(b.s.done)||a.s.date.localeCompare(b.s.date)||a.t.date.localeCompare(b.t.date));
    const left=rows.filter(r=>!r.s.done).reduce((m,r)=>m+(r.s.minutes||0),0);
    $('todayPrepTotal').textContent=rows.length?(left?`about ${mins(left)} left`:'all done for today ✓'):'';
    $('todayPrep').innerHTML=rows.length?rows.slice(0,12).map(({t,s})=>`<label class="c-prep-row ${s.done?'is-done':''}"><input type="checkbox" data-step-toggle="${escape(t.id)}|${escape(s.id)}" ${s.done?'checked':''}><span><strong>${escape(s.text)}</strong><small>${escape(t.cannon.type)} · ${escape(taskHeading(t))}${s.minutes?` · ${s.minutes} min`:''}${s.date<today?` · <span class="c-late-text">catch up from ${escape(fmt(parseDate(s.date),{weekday:'short'}))}</span>`:''}</small></span></label>`).join('')+(rows.length>12?`<p class="c-muted-small">+ ${rows.length-12} more — open an assignment to see its full plan.</p>`:'')
      :'<p class="c-no-work">No study sessions scheduled for today. Open a test or project and choose “Build a study plan” to get a day-by-day schedule.</p>';
  }
  $('trackerTabs').addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;trackerFilter=b.dataset.filter;renderTracker();});
  $('trackerClass').addEventListener('change',renderTracker);

  // ---------- Completion, deletion (with undo) ----------
  async function toggleSchoolTask(id,checked,input){
    const current=findTask(id);if(!current)return;
    if(input)input.disabled=true;
    try{await storeSchoolTask({...current,completed:checked,completedAt:checked?new Date().toISOString():null});render();refreshOpenDialogs();
      if(checked)alertUser(`Completed: ${taskHeading(current)}`,{label:'Undo',run:()=>toggleSchoolTask(id,false)});}
    catch(e){if(input)input.checked=!checked;alertUser('Completion save failed: '+(e.message||'network error'));}
    finally{if(input)input.disabled=false;}
  }
  async function deleteTasks(ids,label){
    const removed=schoolTasks.filter(t=>ids.includes(t.id));if(!removed.length)return;
    schoolTasks=schoolTasks.filter(t=>!ids.includes(t.id));render();refreshOpenDialogs();
    try{
      for(let i=0;i<ids.length;i+=150){const {error}=await client.from('daymark_tasks').delete().eq('user_id',USER_ID).in('task_id',ids.slice(i,i+150));if(error)throw error;}
      alertUser(label||`Deleted “${taskHeading(removed[0])}”.`,{label:'Undo',run:async()=>{
        try{const {error}=await client.from('daymark_tasks').upsert(removed.map(t=>({user_id:USER_ID,task_id:t.id,task:t,updated_at:new Date().toISOString()})),{onConflict:'user_id,task_id'});if(error)throw error;
          schoolTasks.push(...removed);render();refreshOpenDialogs();alertUser('Restored.');}
        catch(e){alertUser('Could not restore: '+(e.message||'connection error'));}
      }});
    }catch(e){schoolTasks.push(...removed);render();refreshOpenDialogs();alertUser('Delete failed: '+(e.message||'Connection error'));}
  }
  $('clearCompleted').addEventListener('click',()=>{const ids=trackerBuckets().done.map(t=>t.id);deleteTasks(ids,`Cleared ${ids.length} completed item${ids.length===1?'':'s'}.`)});
  // One delegated handler for every list that shows assignments.
  document.addEventListener('click',e=>{
    const del=e.target.closest('[data-delete-task]');
    if(del){e.preventDefault();const id=del.dataset.deleteTask;if(prepId===id)$('prepDialog').close();if(editingWorkId===id)resetWorkForm();deleteTasks([id]);return;}
    const edit=e.target.closest('[data-edit-task]');
    if(edit){e.preventDefault();const t=findTask(edit.dataset.editTask);if(t){if($('prepDialog').open)$('prepDialog').close();openWork(t.cannon.schoolDate,t.cannon.block,t.id);}return;}
    const prep=e.target.closest('[data-open-prep]');
    if(prep){e.preventDefault();openPrep(prep.dataset.openPrep,prep.dataset.openBuilder==='1');}
  });
  document.addEventListener('change',e=>{
    if(e.target.matches('[data-task-toggle]'))toggleSchoolTask(e.target.dataset.taskToggle,e.target.checked,e.target);
    else if(e.target.matches('[data-step-toggle]')){const [id,sid]=e.target.dataset.stepToggle.split('|');toggleStep(id,sid,e.target.checked,e.target);}
  });

  // ---------- Plan helpers shared by the add form and the plan window ----------
  const levelPickerHTML=(topics,assessment)=>topics.length?`<div class="c-plan-levels-head"><span>${assessment?'Topic':'Part'}</span><span>${assessment?'How well do you understand it?':'How confident are you with it?'}</span></div>`+topics.map(x=>`<div class="c-plan-level"><span>${escape(x.name)}</span><div class="c-level-pick" role="radiogroup" aria-label="Understanding of ${escape(x.name)}">${[1,2,3,4,5].map(n=>`<button type="button" role="radio" aria-checked="${x.level===n}" class="${x.level===n?'is-active':''} lvl-${n}" data-level-topic="${escape(x.name)}" data-level="${n}" title="${Plan.LEVELS[n]}">${n}<small>${Plan.LEVELS[n]}</small></button>`).join('')}</div></div>`).join(''):'';
  // New generated steps replace the old generated ones. Your own steps stay, and any
  // session you already checked off stays checked if it is still in the new plan.
  function mergePlanSteps(oldSteps,planSteps){
    const doneText=new Set(oldSteps.filter(s=>s.kind==='plan'&&s.done).map(s=>s.text));
    return [...oldSteps.filter(s=>s.kind!=='plan'),...planSteps.map(s=>doneText.has(s.text)?{...s,done:true}:s)].slice(0,80);
  }
  const planMeta=plan=>({size:plan.meta.size,dailyMinutes:plan.meta.dailyMinutes,start:plan.meta.start,topics:plan.meta.topics});

  // ---------- Add / edit dialog ----------
  let editingWorkId=null,workDay=null,workLetter=null,workFromBlock=false,dueTouched=false,workLevelDraft={};
  function workPlanInput(){
    const type=$('workType').value,due=$('workDue').value;
    return {type,topics:Plan.parseTopics($('workPlanTopics').value,workLevelDraft),size:Plan.defaultSize(type),dailyMinutes:Number($('workPlanDaily').value)||45,due,today:todayKey()};
  }
  // The plan lives inside the add form: type topics, tap levels, press Enter — one save.
  function renderWorkPlan(){
    const type=$('workType').value,assessment=Plan.isAssessment(type);
    $('workPlanAfterLabel').textContent=assessment?'Make a study plan':'Make a work plan (spread it over several days)';
    $('workPlanTopicsLabel').textContent=assessment?'What’s on it? One topic per line (optional — you can add these later)':'Parts or sections, one per line (optional)';
    const on=$('workPlanAfter').checked&&!$('workPlanAfterWrap').hidden;
    $('workPlanFields').hidden=!on;
    if(!on)return;
    const opts=workPlanInput();
    $('workPlanLevels').innerHTML=levelPickerHTML(opts.topics,assessment);
    if(!validSchoolDate(opts.due)){$('workPlanSummary').textContent='Pick a due date to see the plan.';return;}
    if(opts.due<opts.today){$('workPlanSummary').textContent='That due date has passed, so no plan will be made.';return;}
    const plan=Plan.buildPlan(opts);
    $('workPlanSummary').innerHTML=`<strong>${plan.steps.length} study sessions</strong> from ${escape(shortDate(plan.meta.start))} to ${escape(shortDate(opts.due))} · about ${mins(Math.round(plan.meta.totalMinutes/Math.max(1,plan.meta.days)))} a day${plan.warning?`<br><span class="c-plan-warning-inline">${escape(plan.warning)}</span>`:''}`;
  }
  function fillClassSelect(){ $('workClass').innerHTML='ABCDEF'.split('').map(l=>`<option value="${l}">${l} · ${escape(profile.classes[l].name||'Unnamed class')}</option>`).join(''); }
  function renderDueChips(){
    const letter=$('workClass').value,from=$('workSchoolDate').value||todayKey();
    const [n1,n2]=nextMeetings(letter,from<todayKey()?todayKey():from);
    const chips=[];
    if(n1)chips.push(['Next class',n1]);if(n2)chips.push(['Class after',n2]);
    for(const c of [['Tomorrow',Plan.addDays(todayKey(),1)],['In 1 week',Plan.addDays(todayKey(),7)]])if(!chips.some(x=>x[1]===c[1]))chips.push(c);
    const cur=$('workDue').value;
    $('dueChips').innerHTML=chips.map(([label,k])=>`<button type="button" class="c-chip ${cur===k?'is-active':''}" data-due="${k}">${label} <small>${escape(fmt(parseDate(k),{weekday:'short',month:'short',day:'numeric'}))}</small></button>`).join('');
    return n1;
  }
  function suggestDue(){const n1=renderDueChips();if(!editingWorkId&&!dueTouched){$('workDue').value=n1||Plan.addDays($('workSchoolDate').value||todayKey(),1);renderDueChips();}renderWorkPlan();}
  function showWorkError(msg){$('workError').textContent=msg;$('workError').hidden=!msg;}
  function resetWorkForm(){
    $('workForm').reset();editingWorkId=null;dueTouched=false;showWorkError('');
    fillClassSelect();$('workClass').value=workLetter||'A';$('workBlock').value=workLetter||'A';
    $('workSchoolDate').value=workDay||todayKey();
    $('workDelete').hidden=true;$('workSave').textContent='Add to planner';$('workSaveAnother').hidden=false;$('workFormHeading').textContent=workFromBlock?'Add classwork':'New assignment';
    $('workPlanAfter').checked=planByDefault.includes($('workType').value);$('workPlanAfterWrap').hidden=false;workLevelDraft={};$('workPlanDaily').value=45;
    suggestDue();
  }
  function displayWorkItems(){
    $('workExistingWrap').hidden=!workFromBlock;
    if(!workFromBlock)return;
    const entries=schoolTasksFor(workDay,workLetter).sort((a,b)=>a.date.localeCompare(b.date));
    $('workExisting').innerHTML=entries.length?entries.map(t=>{const p=Plan.progressOf(t);return `<div class="c-work-existing-row ${editingWorkId===t.id?'is-editing':''}"><label class="c-trow-check"><input type="checkbox" data-task-toggle="${escape(t.id)}" ${t.completed?'checked':''} aria-label="Complete ${escape(taskHeading(t))}"></label><button type="button" data-edit-work="${escape(t.id)}" class="c-work-existing-edit"><strong>${escape(t.cannon.type)}: ${escape(taskHeading(t))}</strong><small>Due ${escape(fmt(parseDate(t.date),{month:'short',day:'numeric',year:'numeric'}))}${t.completed?' · Completed':` · ${p}%`}</small>${t.completed?'':bar(p,'c-progress-thin')}</button><button type="button" class="c-chip-button" data-open-prep="${escape(t.id)}">Progress</button><button type="button" class="c-icon-button c-icon-danger" data-delete-task="${escape(t.id)}" aria-label="Delete ${escape(taskHeading(t))}" title="Delete">🗑</button></div>`}).join(''):'<p class="c-no-work">Nothing added to this block yet.</p>';
  }
  function openWork(day,letter,id=null){
    workFromBlock=Boolean(day);workLetter=letter;workDay=day;
    if(day){chosen=day;week=monday(parseDate(chosen));render();}
    const c=profile.classes[letter];
    if(workFromBlock){
      const drop=matchingDrop(daySpec(day),letter);
      $('workEyebrow').textContent='CLASSROOM / YOUR WORK';
      $('workDialogTitle').textContent=`${letter} Block · ${c.name||'Unnamed class'}`;
      $('workDialogDescription').textContent=`${fmt(parseDate(day),{weekday:'long',month:'long',day:'numeric'})}${drop?' · '+drop.label:''} · Personal classwork saved to Solenary`;
    }else{
      $('workEyebrow').textContent='SCHOOLWORK / QUICK ADD';
      $('workDialogTitle').textContent='New assignment';
      $('workDialogDescription').textContent='Pick the class and due date — Solenary suggests the next time that class meets.';
    }
    resetWorkForm();displayWorkItems();
    if(id)editWork(id);
    if(!$('workDialog').open)openDialog('workDialog');
    setTimeout(()=>$('workTitle').focus(),30);
  }
  function openNewWork(){
    // Default to the class you're most likely in right now: first block meeting today, else block A.
    const today=todayKey(),rows=schoolBlocks(today,daySpec(today)).filter(r=>r.letter&&!r.drop);
    const letter=rows[0]?.letter||'A';
    openWork(null,letter);
  }
  function editWork(id){const item=findTask(id);if(!item)return;
    workDay=workFromBlock?workDay:item.cannon.schoolDate;editingWorkId=id;showWorkError('');
    fillClassSelect();$('workClass').value=item.cannon.block;
    $('workSchoolDate').value=item.cannon.schoolDate;$('workBlock').value=item.cannon.block;
    $('workTitle').value=item.cannon.title||'';$('workType').value=item.cannon.type||'Assignment';
    $('workDue').value=item.date;$('workNotes').value=item.notes||'';
    $('workSave').textContent='Save changes';$('workSaveAnother').hidden=true;$('workDelete').hidden=false;$('workFormHeading').textContent='Edit classwork';
    $('workPlanAfterWrap').hidden=item.cannon.steps.length>0;$('workPlanAfter').checked=false;workLevelDraft={};$('workPlanTopics').value='';renderWorkPlan();
    renderDueChips();displayWorkItems();
  }
  function buildTaskFromForm(old,id){
    const type=$('workType').value;
    const workTitle=$('workTitle').value.trim().slice(0,140);
    const dueDate=$('workDue').value;
    const detail=$('workNotes').value.trim().slice(0,3000);
    if(!workTitle)throw new Error('Give it a title (e.g., “Chapter 5 quiz”).');
    if(!schoolTaskKinds.includes(type)||!validSchoolDate(dueDate))throw new Error('Pick a valid due date.');
    const letter=$('workClass').value;
    if(!/^[A-F]$/.test(letter))throw new Error('Pick a class.');
    // Where the item appears on the week grid: the block you clicked, or the most recent time this class met.
    let schoolDate=$('workSchoolDate').value;
    if((!old&&(!workFromBlock||letter!==workLetter))||(old&&old.cannon.block!==letter))schoolDate=lastMeetingOnOrBefore(letter,old?old.cannon.schoolDate:todayKey())||(old?old.cannon.schoolDate:todayKey());
    if(!validSchoolDate(schoolDate))throw new Error('Select a valid school class block.');
    const cname=className(letter);
    return {...(old||{}),id,title:`${type}: ${workTitle} · ${cname}`.slice(0,160),date:dueDate,kind:'task',category:'study',priority:old?.priority||(Plan.isAssessment(type)?'high':'normal'),allDay:true,start:'09:00',end:'10:00',reminder:old?.reminder||'none',location:profile.classes[letter].room||'',notes:detail,completed:Boolean(old?.completed),completedAt:old?.completedAt||null,fixed:true,
      cannon:{...(old?.cannon||{}),schoolDate,block:letter,type,title:workTitle,steps:old?.cannon?.steps||[],progress:old?.cannon?.progress||0,plan:old?.cannon?.plan||null}};
  }
  async function submitWork(addAnother){
    const btn=addAnother?$('workSaveAnother'):$('workSave');btn.disabled=true;showWorkError('');
    try{
      const previous=editingWorkId?findTask(editingWorkId):null;
      const task=buildTaskFromForm(previous,editingWorkId||newId());
      let planNote='';
      if($('workPlanAfter').checked&&!$('workPlanAfterWrap').hidden&&task.date>=todayKey()){
        const plan=Plan.buildPlan(workPlanInput());
        task.cannon.steps=mergePlanSteps(task.cannon.steps,plan.steps);task.cannon.plan=planMeta(plan);
        planNote=` with a ${plan.steps.length}-session plan`;
      }else if(previous?.cannon.plan&&previous.date!==task.date&&task.date>=todayKey()&&task.cannon.steps.some(s=>s.kind==='plan')){
        // Due date moved: re-spread the existing plan to the new date, keeping what you checked off.
        const old=previous.cannon.plan;
        const plan=Plan.buildPlan({type:task.cannon.type,topics:old.topics,size:old.size,dailyMinutes:old.dailyMinutes,due:task.date,today:todayKey()});
        task.cannon.steps=mergePlanSteps(task.cannon.steps,plan.steps);task.cannon.plan=planMeta(plan);
        planNote=' — study plan moved to the new date';
      }
      const saved=await storeSchoolTask(task);
      render();
      if(addAnother){const keepClass=$('workClass').value,keepType=$('workType').value;resetWorkForm();$('workClass').value=keepClass;$('workType').value=keepType;$('workPlanAfter').checked=planByDefault.includes(keepType);suggestDue();displayWorkItems();$('workTitle').focus();alertUser(`Added “${saved.cannon.title}”${planNote}.`,{label:'Undo',run:()=>deleteTasks([saved.id],'Removed.')});return;}
      if(workFromBlock){resetWorkForm();displayWorkItems();}else $('workDialog').close();
      const hasPlan=saved.cannon.steps.length>0;
      alertUser(previous?`Changes saved${planNote}.`:`Added “${saved.cannon.title}”${planNote}.`,hasPlan&&planNote?{label:'View plan',run:()=>{if($('workDialog').open)$('workDialog').close();openPrep(saved.id)}}:previous?null:{label:'Undo',run:()=>deleteTasks([saved.id],'Removed.')});
    }catch(e){showWorkError(e.message||'Could not save. Check your connection.');}
    finally{btn.disabled=false;}
  }
  $('workForm').addEventListener('submit',e=>{e.preventDefault();submitWork(false)});
  $('workSaveAnother').addEventListener('click',()=>submitWork(true));
  $('workExisting').addEventListener('click',e=>{const b=e.target.closest('[data-edit-work]');if(b)editWork(b.dataset.editWork)});
  $('workNew').addEventListener('click',()=>{resetWorkForm();displayWorkItems();$('workTitle').focus();});
  $('workClass').addEventListener('change',()=>{$('workBlock').value=$('workClass').value;suggestDue();});
  $('workType').addEventListener('change',()=>{if(!editingWorkId)$('workPlanAfter').checked=planByDefault.includes($('workType').value);renderWorkPlan();});
  $('workPlanAfter').addEventListener('change',renderWorkPlan);
  for(const id of ['workPlanTopics','workPlanDaily'])$(id).addEventListener('input',renderWorkPlan);
  $('workPlanLevels').addEventListener('click',e=>{const b=e.target.closest('[data-level-topic]');if(!b)return;workLevelDraft[b.dataset.levelTopic]=Number(b.dataset.level);renderWorkPlan();});
  // Enter in the topics box adds a new line; Ctrl/Cmd+Enter saves everything.
  $('workPlanTopics').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();submitWork(false);}});
  $('workDue').addEventListener('input',()=>{dueTouched=true;renderDueChips();renderWorkPlan();});
  $('dueChips').addEventListener('click',e=>{const b=e.target.closest('[data-due]');if(!b)return;$('workDue').value=b.dataset.due;dueTouched=true;renderDueChips();renderWorkPlan();});
  $('workDelete').addEventListener('click',()=>{if(!editingWorkId)return;const id=editingWorkId;resetWorkForm();if(!workFromBlock)$('workDialog').close();deleteTasks([id]);});
  $('trackerNew').addEventListener('click',openNewWork);
  $('sideNewWork').addEventListener('click',openNewWork);
  document.addEventListener('keydown',e=>{
    if(e.key.toLowerCase()!=='n'||e.metaKey||e.ctrlKey||e.altKey)return;
    if(document.querySelector('dialog[open]')||e.target.closest('input,textarea,select,[contenteditable]'))return;
    e.preventDefault();openNewWork();
  });

  // ---------- Progress & study-plan dialog ----------
  let prepId=null,levelDraft={};
  function refreshOpenDialogs(){
    if($('workDialog').open)displayWorkItems();
    if($('prepDialog').open){if(findTask(prepId))renderPrep();else $('prepDialog').close();}
  }
  function openPrep(id,openBuilder=false){
    const t=findTask(id);if(!t)return;
    prepId=id;levelDraft={};
    const plan=t.cannon.plan;
    $('planTopics').value=plan?.topics?.map(x=>x.name).join('\n')||'';
    for(const x of plan?.topics||[])levelDraft[x.name]=x.level;
    $('planSize').value=plan?.size||Plan.defaultSize(t.cannon.type);
    $('planDaily').value=plan?.dailyMinutes||45;
    $('planStart').value='';
    $('planBuilder').open=openBuilder||false;
    renderPrep();renderPlanBuilder();syncPlanButton();
    if(!$('prepDialog').open)openDialog('prepDialog');
    if(openBuilder)setTimeout(()=>$('planTopics').focus(),30);
  }
  function renderPrep(){
    const t=findTask(prepId);if(!t)return;
    const today=todayKey(),p=Plan.progressOf(t),pace=Plan.pace(t,today),expected=Plan.expectedProgress(t,today),steps=t.cannon.steps;
    const assessment=Plan.isAssessment(t.cannon.type);
    $('prepEyebrow').textContent=`${t.cannon.type.toUpperCase()} · PROGRESS & PREP`;
    $('prepTitle').textContent=taskHeading(t);
    $('prepDescription').textContent=`${t.cannon.block} · ${className(t.cannon.block)} · due ${fmt(parseDate(t.date),{weekday:'long',month:'long',day:'numeric'})} (${t.completed?'completed':relativeDue(t.date)})`;
    $('prepProgress').innerHTML=`<div class="c-prep-big"><span class="c-overview-number">${p}<small>%</small></span><span>${t.completed?'Completed ✓':steps.length?`${steps.filter(s=>s.done).length} of ${steps.length} steps done`:'self-reported progress'}${pace&&!t.completed?` · <span class="tone-text-${pace.tone}">${escape(pace.label)}</span>`:''}</span></div>
      <div class="c-progress-wrap">${bar(p,'c-progress-lg '+(pace?'tone-'+pace.tone:''))}${expected!==null&&!t.completed?`<span class="c-progress-marker" style="left:${expected}%" title="Where your plan expects you to be by tonight"></span>`:''}</div>
      ${expected!==null&&!t.completed?`<p class="c-muted-small">The marker shows where your plan expects you to be by tonight (${expected}%).</p>`:''}`;
    $('prepManual').hidden=steps.length>0||t.completed;
    $('prepSlider').value=t.cannon.progress;$('prepSliderValue').textContent=t.cannon.progress+'%';
    $('prepStepsHeading').textContent=steps.some(s=>s.kind==='plan')?(assessment?'Study plan':'Work plan'):'Checklist';
    const total=steps.reduce((m,s)=>m+(s.minutes||0),0),left=steps.filter(s=>!s.done).reduce((m,s)=>m+(s.minutes||0),0);
    $('prepStepsMeta').textContent=total?`${mins(left)} of ${mins(total)} left`:'';
    // Group by date so a plan reads like a calendar.
    const groups=new Map();
    for(const s of [...steps].sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')))(groups.get(s.date||'')||groups.set(s.date||'',[]).get(s.date||'')).push(s);
    $('prepSteps').innerHTML=steps.length?[...groups].map(([d,list])=>`<div class="c-step-group ${d&&d<today&&list.some(s=>!s.done)?'is-late':''} ${d===today?'is-today':''}"><div class="c-step-date">${d?(d===today?'TODAY · ':'')+escape(fmt(parseDate(d),{weekday:'short',month:'short',day:'numeric'}).toUpperCase()):'ANYTIME'}${d===t.date?' · DUE':''}</div>${list.map(s=>`<div class="c-step ${s.done?'is-done':''}"><label><input type="checkbox" data-step-toggle="${escape(t.id)}|${escape(s.id)}" ${s.done?'checked':''}><span>${escape(s.text)}${s.minutes?` <small>${s.minutes} min</small>`:''}</span></label><button type="button" class="c-icon-button" data-remove-step="${escape(s.id)}" aria-label="Remove step" title="Remove step">×</button></div>`).join('')}</div>`).join('')
      :`<p class="c-no-work">${assessment?'No study plan yet. Open “Build a study plan” below — list what’s on it and how well you know each part.':'No steps yet. Add a few, or build a work plan below to break it into dated pieces.'}</p>`;
    $('planBuilderLabel').textContent=steps.some(s=>s.kind==='plan')?'Rebuild the plan':assessment?'Build a study plan':'Build a work plan';
    $('planTopicsLabel').textContent=assessment?'What’s on it? One topic, chapter, or unit per line':'Parts or sections (optional), one per line';
    $('planBuilderHint').textContent=assessment?'Tell Solenary what’s on it and how well you know it.':'Spread the work out so nothing piles up the night before.';
    $('prepComplete').textContent=t.completed?'Reopen':'Mark complete';
  }
  async function mutatePrep(change,{quiet=false}={}){
    const t=findTask(prepId);if(!t)return;
    const next={...t,cannon:{...t.cannon,steps:t.cannon.steps.map(s=>({...s}))}};
    change(next);
    try{await storeSchoolTask(next);renderPrep();render();if($('workDialog').open)displayWorkItems();}
    catch(e){alertUser('Could not save: '+(e.message||'connection error'));renderPrep();}
  }
  async function toggleStep(taskId,stepId,done,input){
    const t=findTask(taskId);if(!t)return;
    if(input)input.disabled=true;
    const next={...t,cannon:{...t.cannon,steps:t.cannon.steps.map(s=>s.id===stepId?{...s,done}:s)}};
    try{await storeSchoolTask(next);render();if($('prepDialog').open)renderPrep();
      const p=Plan.progressOf(next);if(done&&p===100&&!next.completed)alertUser(Plan.isAssessment(next.cannon.type)?'All prep done — you’re ready. 🎯':'Every step is done. Mark it complete?',Plan.isAssessment(next.cannon.type)?null:{label:'Mark complete',run:()=>toggleSchoolTask(next.id,true)});}
    catch(e){if(input)input.checked=!done;alertUser('Could not save: '+(e.message||'connection error'));}
    finally{if(input)input.disabled=false;}
  }
  let sliderTimer;
  $('prepSlider').addEventListener('input',()=>{$('prepSliderValue').textContent=$('prepSlider').value+'%';clearTimeout(sliderTimer);sliderTimer=setTimeout(()=>mutatePrep(n=>{n.cannon.progress=Number($('prepSlider').value)}),350);});
  $('prepSteps').addEventListener('click',e=>{const b=e.target.closest('[data-remove-step]');if(!b)return;const sid=b.dataset.removeStep;mutatePrep(n=>{n.cannon.steps=n.cannon.steps.filter(s=>s.id!==sid)});});
  $('stepForm').addEventListener('submit',e=>{e.preventDefault();const text=$('stepText').value.trim();if(!text){$('stepText').focus();return;}
    const date=validKeyOrNull($('stepDate').value),minutes=Math.min(600,Math.max(0,Number($('stepMinutes').value)||0));
    mutatePrep(n=>{n.cannon.steps.push({id:'c'+Date.now().toString(36),text:text.slice(0,160),date,minutes,done:false,kind:'custom'})});
    $('stepText').value='';$('stepMinutes').value='';$('stepText').focus();});
  $('prepComplete').addEventListener('click',()=>{const t=findTask(prepId);if(t)toggleSchoolTask(t.id,!t.completed);});
  $('prepEdit').addEventListener('click',()=>{const t=findTask(prepId);if(!t)return;$('prepDialog').close();openWork(null,t.cannon.block,t.id);});
  $('prepDelete').addEventListener('click',()=>{const id=prepId;$('prepDialog').close();deleteTasks([id]);});

  // Plan builder: live preview while you type.
  function currentPlanInput(){
    const t=findTask(prepId);
    const topics=Plan.parseTopics($('planTopics').value,levelDraft);
    return {t,opts:{type:t.cannon.type,topics,size:$('planSize').value,dailyMinutes:Number($('planDaily').value)||45,start:validKeyOrNull($('planStart').value),due:t.date,today:todayKey()}};
  }
  function renderPlanBuilder(){
    const {t,opts}=currentPlanInput();if(!t)return;
    const assessment=Plan.isAssessment(t.cannon.type);
    $('planLevels').innerHTML=levelPickerHTML(opts.topics,assessment);
    if(t.date<todayKey()){$('planPreview').innerHTML='<p class="c-form-error">This is already past its due date. Change the due date (Edit details) to build a plan.</p>';$('planApply').disabled=true;return;}
    $('planApply').disabled=false;
    const plan=Plan.buildPlan(opts);
    if(!$('planStart').value)$('planStart').placeholder=plan.meta.start;
    const byDay=new Map();for(const s of plan.steps)(byDay.get(s.date)||byDay.set(s.date,[]).get(s.date)).push(s);
    $('planPreview').innerHTML=`<div class="c-plan-summary"><strong>${plan.steps.length} sessions · ${mins(plan.meta.totalMinutes)} total</strong> across ${plan.meta.days} day${plan.meta.days===1?'':'s'}, starting ${escape(shortDate(plan.meta.start))}${opts.start?'':' (suggested)'}.${assessment&&!opts.topics.length?' Add topics above for a more specific plan.':''}</div>
      ${plan.warning?`<p class="c-plan-warning">${escape(plan.warning)}</p>`:''}
      <ol class="c-plan-days">${[...byDay].map(([d,list])=>`<li><span class="c-step-date">${escape(fmt(parseDate(d),{weekday:'short',month:'short',day:'numeric'}).toUpperCase())}${d===t.date?' · DUE':''} <em>${list.reduce((m,s)=>m+s.minutes,0)} min</em></span><ul>${list.map(s=>`<li>${escape(s.text)} <small>${s.minutes} min</small></li>`).join('')}</ul></li>`).join('')}</ol>`;
  }
  $('planLevels').addEventListener('click',e=>{const b=e.target.closest('[data-level-topic]');if(!b)return;levelDraft[b.dataset.levelTopic]=Number(b.dataset.level);renderPlanBuilder();});
  for(const id of ['planTopics','planSize','planDaily','planStart'])$(id).addEventListener('input',renderPlanBuilder);
  // While the plan editor is open, "Save plan" sits in the dialog's bottom bar so it is always visible.
  function syncPlanButton(){const open=$('planBuilder').open;$('planApply').hidden=!open;$('prepComplete').hidden=open;$('prepEdit').hidden=open;}
  $('planBuilder').addEventListener('toggle',()=>{syncPlanButton();if($('planBuilder').open)renderPlanBuilder();});
  $('planBuilder').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&!$('planApply').disabled){e.preventDefault();$('planApply').click();}});
  $('planApply').addEventListener('click',()=>{
    const {t,opts}=currentPlanInput();if(!t)return;
    const plan=Plan.buildPlan(opts);
    const hadPlan=t.cannon.steps.some(s=>s.kind==='plan');
    mutatePrep(n=>{
      n.cannon.steps=mergePlanSteps(n.cannon.steps,plan.steps);
      n.cannon.plan=planMeta(plan);
    }).then(()=>{$('planBuilder').open=false;syncPlanButton();$('prepDialog').querySelector('.c-dialog-body').scrollTop=0;alertUser(hadPlan?'Plan rebuilt.':`Plan ready: ${plan.steps.length} sessions. They’ll show up in Today’s prep.`);});
  });

  // ---------- Week navigation, classes, day overrides, notes ----------
  $('weekGrid').addEventListener('click',e=>{
    if(e.target.closest('[data-open-prep]'))return;
    const work=e.target.closest('[data-work-block]');
    if(work){openWork(work.dataset.workDay,work.dataset.workBlock);return;}
    const b=e.target.closest('[data-select]');if(!b)return;chosen=b.dataset.select;render();
  });
  function navigate(weeks){week=plusDays(week,weeks*7);chosen=dateKey(week);render();}
  $('prevWeek').addEventListener('click',()=>navigate(-1));$('nextWeek').addEventListener('click',()=>navigate(1));
  $('referenceWeek').addEventListener('click',()=>{chosen='2026-11-09';week=monday(parseDate(chosen));render()});
  $('goToday').addEventListener('click',()=>{const actual=dateKey(new Date());chosen=actual;week=monday(parseDate(actual));render()});
  $('printWeek').addEventListener('click',()=>window.print());
  function openDialog(id){$(id).showModal()}
  document.querySelectorAll('[data-close]').forEach(btn=>btn.addEventListener('click',()=>$(btn.dataset.close).close()));
  for(const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  function openClasses(){
    $('courseFields').innerHTML='ABCDEF'.split('').map(l=>{const c=profile.classes[l];return `<fieldset class="c-course"><legend>BLOCK ${l}</legend><label><span>Class / course</span><input data-block="${l}" data-field="name" maxlength="140" value="${escape(c.name)}" placeholder="Class name"></label><label><span>Subject for automatic drops</span><select data-block="${l}" data-field="subject">${SUBJECTS.map(v=>`<option value="${escape(v)}" ${c.subject===v?'selected':''}>${v||'Auto-detect from class name'}</option>`).join('')}</select></label><label><span>Teacher</span><input data-block="${l}" data-field="teacher" maxlength="120" value="${escape(c.teacher)}" placeholder="Teacher name"></label><label><span>Room</span><input data-block="${l}" data-field="room" maxlength="80" value="${escape(c.room)}" placeholder="Room number"></label></fieldset>`}).join('');
    $('advisorName').value=profile.advisory;$('zeroHourName').value=profile.zeroHour;
    openDialog('courseDialog');
  }
  $('openCourses').addEventListener('click',openClasses);
  $('courseForm').addEventListener('submit',async e=>{e.preventDefault();for(const input of $('courseFields').querySelectorAll('[data-block]'))profile.classes[input.dataset.block][input.dataset.field]=input.value.trim();profile.advisory=$('advisorName').value.trim();profile.zeroHour=$('zeroHourName').value.trim();$('courseDialog').close();render();await saveProfile();alertUser('Your class timetable was saved.')});
  function openDay(){const spec=profile.overrides[chosen];$('dayDialogTitle').textContent=`Edit ${fmt(parseDate(chosen),{month:'short',day:'numeric'})}`;$('dayMode').value=spec?.mode||'';$('dayDrop').value=spec?.drop??'';$('dayNotice').value=spec?.notice??'';openDialog('dayDialog')}
  $('openDayEdit').addEventListener('click',openDay);
  $('dayForm').addEventListener('submit',async e=>{e.preventDefault();let mode=$('dayMode').value;const drop=$('dayDrop').value.trim(),notice=$('dayNotice').value.trim();if(!mode&&!drop&&!notice){delete profile.overrides[chosen]}else{profile.overrides[chosen]={mode,drop,notice}}$('dayDialog').close();render();await saveProfile();alertUser('Day schedule saved.')});
  $('clearDayOverride').addEventListener('click',async()=>{delete profile.overrides[chosen];$('dayDialog').close();render();await saveProfile();alertUser('Restored printed schedule.')});
  $('saveNotes').addEventListener('click',async()=>{const priorities=[1,2,3].map(i=>$('priority'+i).value.trim());const notes=$('dailyNotes').value.trim();if(priorities.some(Boolean)||notes)profile.daily[chosen]={priorities,notes};else delete profile.daily[chosen];$('saveStatus').textContent='Saving…';await saveProfile();});
  $('currentUser').textContent=user.email||'Signed in';
  $('cannonApp').hidden=false;boot.hidden=true;render();
})();
