'use strict';
// Solenary study-plan engine (v13).
// Pure functions only: no DOM, no network. cannon.js uses these to turn a
// test, project or assignment into dated prep steps and a progress number.
(function(root){
  const pad=n=>String(n).padStart(2,'0');
  const keyOf=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const dateOf=k=>{const[y,m,d]=String(k).split('-').map(Number);return new Date(y,m-1,d,12)};
  const addDays=(k,n)=>{const d=dateOf(k);return keyOf(new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12))};
  const daysBetween=(a,b)=>Math.round((dateOf(b)-dateOf(a))/86400000);
  const round5=n=>Math.max(5,Math.round(n/5)*5);
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));

  const ASSESSMENTS=['Quiz','Test','Exam'];
  const LEVELS={1:'Lost',2:'Shaky',3:'Okay',4:'Solid',5:'Mastered'};
  const SIZES={small:{label:'Small',factor:0.6},medium:{label:'Medium',factor:1},large:{label:'Large',factor:1.6}};
  const defaultSize=type=>type==='Exam'?'large':type==='Quiz'||type==='Homework'||type==='Reading'?'small':'medium';
  const isAssessment=type=>ASSESSMENTS.includes(type);

  // Parse a "one topic per line" textarea. Accepts "Topic - 2" or "Topic (2)"
  // so a pasted list can carry its own understanding level.
  function parseTopics(text,levels={}){
    const seen=new Set();
    return String(text||'').split(/\n|;/).map(s=>s.replace(/^\s*[-*•\d.)]+\s*/,'').trim()).filter(Boolean).slice(0,30).map(raw=>{
      let name=raw,level=null;
      const m=/^(.*?)\s*(?:[-–:]\s*|\()([1-5])\)?\s*$/.exec(raw);
      if(m&&m[1].trim()){name=m[1].trim();level=Number(m[2]);}
      name=name.slice(0,80);
      if(seen.has(name.toLowerCase()))return null;
      seen.add(name.toLowerCase());
      const chosen=Number(levels[name]);
      return {name,level:clamp(chosen||level||3,1,5)};
    }).filter(Boolean);
  }

  // Ordered list of sessions BEFORE they get dates.
  function sessionsFor({type,topics,size}){
    const f=(SIZES[size]||SIZES.medium).factor;
    const list=[];
    if(isAssessment(type)){
      const ts=topics.length?topics:[{name:'All material',level:3}];
      const weakFirst=[...ts].sort((a,b)=>a.level-b.level);
      // Learn / strengthen: weakest topics get the most time.
      for(const t of weakFirst){
        const verb=t.level<=2?'Re-learn':t.level===3?'Strengthen':'Refresh';
        list.push({text:`${verb}: ${t.name}`,minutes:round5((10+(5-t.level)*12)*f),phase:'learn',topic:t.name});
      }
      // Spaced review: a separate, later session with active recall for anything not yet solid.
      const strong=[];
      for(const t of weakFirst){
        if(t.level<=3)list.push({text:`Practice problems / self-quiz: ${t.name}`,minutes:round5((8+(4-t.level)*8)*f),phase:'review',topic:t.name});
        else strong.push(t.name);
      }
      for(let i=0;i<strong.length;i+=3)list.push({text:`Quick recall: ${strong.slice(i,i+3).join(', ')}`,minutes:10,phase:'review'});
      list.push({text:type==='Quiz'?'Practice quiz under time — then fix mistakes':'Full timed practice test — then review every mistake',minutes:clamp(round5((20+ts.length*6)*f),15,90),phase:'final',pin:'last'});
      list.push({text:'Morning-of: skim notes / formula sheet, sleep well the night before',minutes:10,phase:'dayof',pin:'due'});
      return list;
    }
    const base={small:90,medium:240,large:540}[size]||240;
    const parts=topics.map(t=>({...t,weight:1+(5-t.level)*0.35}));
    const milestones={
      Project:[['Read the requirements & rubric; pick a direction',0.06],['Research & gather materials',0.2],['Outline / plan the pieces',0.1],['BUILD',0.4],['Revise & polish against the rubric',0.16],['Final check & submit',0.08]],
      Presentation:[['Read the requirements; choose your angle',0.06],['Research & collect key points',0.2],['Outline / storyboard',0.1],['BUILD',0.32],['Rehearse out loud (run 1)',0.12],['Fix weak spots; rehearse (run 2)',0.12],['Final run-through & tech check',0.08]],
      Assignment:[['Read instructions; list what is required',0.08],['BUILD',0.72],['Check work against instructions & submit',0.2]],
      Homework:[['BUILD',0.85],['Check answers & pack it',0.15]],
      Reading:[['Skim headings & questions first',0.1],['BUILD',0.75],['Write a 3-sentence summary',0.15]],
      'Class note':[['BUILD',1]]
    }[type]||[['BUILD',0.85],['Final check',0.15]];
    for(const [label,share] of milestones){
      const minutes=base*share;
      if(label!=='BUILD'){list.push({text:label,minutes:round5(minutes),phase:'work'});continue;}
      const verb=type==='Reading'?'Read':type==='Presentation'?'Make slides':type==='Project'?'Build':'Work on';
      if(!parts.length){list.push({text:type==='Project'?'Build / draft the main work':type==='Presentation'?'Make the slides':type==='Reading'?'Read the assigned pages':'Do the work',minutes:round5(minutes),phase:'work'});continue;}
      const totalW=parts.reduce((s,p)=>s+p.weight,0);
      for(const p of parts)list.push({text:`${verb}: ${p.name}`,minutes:round5(minutes*p.weight/totalW),phase:'work',topic:p.name});
    }
    return list;
  }

  // Split anything longer than the daily budget so a single day is never one giant block.
  function splitLong(list,daily){
    const out=[];
    for(const s of list){
      if(s.pin||s.minutes<=daily){out.push(s);continue;}
      const parts=Math.ceil(s.minutes/daily);
      for(let i=0;i<parts;i++)out.push({...s,text:`${s.text} (part ${i+1}/${parts})`,minutes:round5(s.minutes/parts)});
    }
    return out;
  }

  function suggestedStart({type,topics,size,dailyMinutes,due,today}){
    const daily=clamp(Number(dailyMinutes)||45,10,480);
    const total=sessionsFor({type,topics,size}).reduce((s,x)=>s+x.minutes,0);
    const minLead={Quiz:2,Test:4,Exam:7,Project:5,Presentation:4,Assignment:2}[type]||1;
    // 20% slack for missed days, plus the due day itself.
    const lead=clamp(Math.max(minLead,Math.ceil(total*1.2/daily)+1),1,28);
    const start=addDays(due,-lead);
    return start<today?today:start;
  }

  // Build dated steps. Sessions keep their order and are spread evenly across the
  // available days by where their midpoint falls on the cumulative timeline.
  function buildPlan(opts){
    const type=opts.type||'Test';
    const topics=Array.isArray(opts.topics)?opts.topics:[];
    const size=SIZES[opts.size]?opts.size:defaultSize(type);
    const daily=clamp(Number(opts.dailyMinutes)||45,10,480);
    const today=opts.today, due=opts.due;
    let start=opts.start&&opts.start>=today?opts.start:suggestedStart({type,topics,size,dailyMinutes:daily,due,today});
    if(start>due)start=due;
    const raw=splitLong(sessionsFor({type,topics,size}),daily).map(s=>s.pin?{...s,minutes:Math.min(s.minutes,Math.max(daily,20))}:s);
    const pinnedDue=raw.filter(s=>s.pin==='due'),pinnedLast=raw.filter(s=>s.pin==='last'),flow=raw.filter(s=>!s.pin);
    // Work days end the day before it is due (you do not cram on the due date).
    const lastWork=due>start?addDays(due,-1):due;
    const allDays=[];for(let k=start;k<=lastWork;k=addDays(k,1))allDays.push(k);
    // Keep the last work day for the practice test when there is room; on a short
    // runway the practice test simply becomes the final session in the sequence.
    const sum=list=>list.reduce((s,x)=>s+x.minutes,0);
    const reserve=pinnedLast.length&&allDays.length>=2&&minimalCap(flow,allDays.length-1)<=daily;
    const ordered=reserve?flow:[...flow,...pinnedLast];
    const flowDays=reserve?allDays.slice(0,-1):allDays;
    const assigned=assign(ordered,flowDays.length,daily);
    // The practice test always lands on the last work day (it is last in order, so this keeps order).
    if(!reserve&&pinnedLast.length)for(let i=ordered.length-pinnedLast.length;i<ordered.length;i++)assigned[i]=flowDays.length-1;
    const steps=ordered.map((s,i)=>({...s,date:flowDays[assigned[i]]}));
    if(reserve)for(const s of pinnedLast)steps.push({...s,date:allDays[allDays.length-1]});
    for(const s of pinnedDue)steps.push({...s,date:due});
    // Smallest per-day maximum that fits the ordered sessions into n days (contiguous groups).
    function minimalCap(list,n){
      if(!list.length)return 0;
      let lo=Math.max(...list.map(x=>x.minutes)),hi=sum(list);
      const fits=c=>{let groups=1,cur=0;for(const x of list){if(cur+x.minutes>c){groups++;cur=0;}cur+=x.minutes;}return groups<=n};
      while(lo<hi){const mid=Math.floor((lo+hi)/2);if(fits(mid))hi=mid;else lo=mid+1;}
      return lo;
    }
    // Returns a day index per session. Order is preserved (learn → review → practice).
    function assign(list,n,budget){
      if(!list.length||n<=1)return list.map(()=>0);
      const total=sum(list),best=minimalCap(list,n);
      // Tight runway: pack contiguously at the smallest achievable daily maximum.
      const strict=()=>{const out=[];let d=0,cur=0,left=total;
        for(const x of list){
          // Move to the next day when this one is full, or already holds its fair share of what is left.
          if(cur>0&&d<n-1&&(cur+x.minutes>best||cur>=(left+cur)/(n-d)))d++,cur=0;
          cur+=x.minutes;left-=x.minutes;out.push(d);
        }
        return out};
      if(best>=budget)return strict();
      // Room to spare: drift forward along the timeline so work is spread out, not front-loaded.
      const cap=Math.max(best,Math.min(budget,Math.ceil(total/n)+15));
      const out=[],used=new Array(n).fill(0);let d=0,cum=0;
      for(const x of list){
        d=Math.max(d,Math.min(n-1,Math.floor(cum/total*n)));
        if(d<n-1&&used[d]>0&&used[d]+x.minutes>cap)d++;
        used[d]+=x.minutes;cum+=x.minutes;out.push(d);
      }
      return Math.max(...used)>Math.max(budget,best)?strict():out;
    }
    const load={};for(const s of steps)load[s.date]=(load[s.date]||0)+s.minutes;
    const heavy=Object.entries(load).filter(([,m])=>m>daily+5).map(([d])=>d).sort();
    const totalMinutes=steps.reduce((s,x)=>s+x.minutes,0);
    let warning='';
    if(heavy.length)warning=`Some days go over your ${daily}-minute budget (${heavy.length} day${heavy.length===1?'':'s'}). Start earlier or allow more time per day.`;
    if(start===today&&daysBetween(today,due)<=1&&isAssessment(type))warning='This is a short runway — focus on your weakest topics first and get sleep.';
    return {
      steps:steps.map((s,i)=>({id:'p'+i+'-'+Math.random().toString(36).slice(2,7),text:s.text.slice(0,160),date:s.date,minutes:s.minutes,done:false,kind:'plan'})),
      meta:{type,size,dailyMinutes:daily,start,topics:topics.map(t=>({name:t.name,level:t.level})),totalMinutes,days:Object.keys(load).length},
      warning
    };
  }

  const stepWeight=s=>Math.max(5,Number(s.minutes)||10);
  // 0–100. Completed tasks are always 100. Steps (weighted by minutes) beat the manual slider.
  function progressOf(task){
    if(!task)return 0;
    if(task.completed)return 100;
    const steps=task.cannon?.steps||[];
    if(steps.length){
      const total=steps.reduce((s,x)=>s+stepWeight(x),0);
      const done=steps.filter(x=>x.done).reduce((s,x)=>s+stepWeight(x),0);
      return Math.round(done/total*100);
    }
    return clamp(Math.round(Number(task.cannon?.progress)||0),0,100);
  }
  // Where you "should" be by the end of today if following the plan.
  // Pass `before: true` for "by the start of today" (what you should already have done).
  function expectedProgress(task,today,{before=false}={}){
    const steps=task?.cannon?.steps||[];
    if(!steps.length||!steps.some(s=>s.date))return null;
    const total=steps.reduce((s,x)=>s+stepWeight(x),0);
    const due=steps.filter(x=>x.date&&(before?x.date<today:x.date<=today)).reduce((s,x)=>s+stepWeight(x),0);
    return Math.round(due/total*100);
  }
  function pace(task,today){
    if(task?.completed)return {label:'Done',tone:'done'};
    const actual=progressOf(task),tonight=expectedProgress(task,today),already=expectedProgress(task,today,{before:true});
    if(task?.date&&task.date<today)return {label:'Overdue',tone:'late'};
    if(tonight===null)return null;
    if(actual>=100)return {label:'Prep complete',tone:'done'};
    // Behind only counts sessions from earlier days — today's are still doable.
    if(actual+5<already)return {label:'Behind plan',tone:'late'};
    if(actual>tonight+10)return {label:'Ahead',tone:'ahead'};
    if(actual>=tonight&&tonight>already)return {label:'Done for today',tone:'ahead'};
    return {label:'On track',tone:'ok'};
  }

  const api={LEVELS,SIZES,ASSESSMENTS,isAssessment,defaultSize,parseTopics,sessionsFor,suggestedStart,buildPlan,progressOf,expectedProgress,pace,addDays,daysBetween};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.SolenaryStudyPlan=api;
})(typeof window!=='undefined'?window:globalThis);
