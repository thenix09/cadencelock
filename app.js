'use strict';
const $ = id => document.getElementById(id);
const icons = {
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17v.1',
 history:'M3 4v6h6 M3 10a9 9 0 1 1 1 7 M12 7v5l3 2',
 finger:'M4 9C7-2 23 2 20 15 M3 13v3 M7 19q2-3 1-7a4 4 0 1 1 8 0q0 6-2 10 M12 12q0 6-2 9 M19 18l-1 2',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 15v2',
 pulse:'M1 12h5l4-10 4 20 4-10h5',
 eye:'M1 12Q12-4 23 12Q12 28 1 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 sliders:'M3 7h4m4 0h10M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 12h.1',
 shield:'M12 2l9 4q0 13-9 16Q3 19 3 6z M8 12l3 3 5-6',
 arrow:'M4 12h16m-6-6 6 6-6 6'
};
function icon(name){
 return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el => el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
$('logo').innerHTML = [8,17,25,14,7].map(h=>`<i style="height:${h}px"></i>`).join('');

const field = $('phrase');
const storageKey = 'cadence.v1';
let profile = null, samples = [], timestamps = [], attempts = [];
let enrolling = true, normalized = false, busy = false, finished = false;
try {
 const saved = JSON.parse(localStorage.getItem(storageKey));
 if(saved && typeof saved.hash === 'string' && Array.isArray(saved.gaps) &&
    saved.gaps.length && saved.gaps.every(n=>Number.isFinite(n) && n>=0)) profile = saved;
} catch { /* Enrollment reports storage errors on save. */ }

const mean = values => values.reduce((sum,n)=>sum+n,0)/values.length;
function getIntervals(times){
 return times.slice(1).map((time,i)=>time-times[i]);
}
function reference(){
 if(!enrolling) return profile?.gaps || [];
 if(!samples.length) return [];
 return samples[0].gaps.map((_,i)=>mean(samples.map(s=>s.gaps[i])));
}
function similarity(expected,actual){
 if(!actual.length || expected.length !== actual.length) return 0;
 const scale = normalized && mean(actual)>0 ? mean(expected)/mean(actual) : 1;
 const scores = expected.map((gap,i)=>{
   const error = Math.abs(actual[i]*scale-gap);
   return gap ? Math.max(0,1-error/gap) : Number(error===0);
 });
 return Math.round(mean(scores)*100);
}
function message(text='',kind=''){
 $('feedback').textContent=text;
 $('feedback').className=kind;
}
function bar(height,kind='',label=''){
 const el=document.createElement('i');
 el.style.height=height+'%';
 el.className=kind;
 el.title=label;
 $('chart').append(el);
}
function draw(){
 const actual=getIntervals(timestamps), expected=reference();
 $('keys').textContent=timestamps.length;
 $('avg').textContent=actual.length ? Math.round(mean(actual))+' ms':'—';
 $('score').textContent=actual.length && expected.length===actual.length ? similarity(expected,actual)+'%':'—';
 $('state').textContent=finished?'Complete':timestamps.length?'Recording':'Waiting';
 $('state').classList.toggle('active',!!timestamps.length);
 const chart=$('chart');
 chart.replaceChildren();
 const length=Math.max(actual.length,expected.length);
 chart.classList.toggle('compare',!!length);
 chart.setAttribute('aria-label',length ? actual.length+' measured gaps, '+expected.length+' expected gaps in milliseconds':'Illustrative waveform, waiting for two keys');
 if(!length){
   for(let i=0;i<51;i++){
     const peak=(x,w)=>Math.exp(-(((i-x)/w)**2));
     bar(4+(32*peak(10,4)+78*peak(24,5)+42*peak(38,4)+8)*(.45+.55*Math.abs(Math.sin(i*2.17))));
   }
   return;
 }
 const max=Math.max(1,...actual,...expected);
 for(let i=0;i<length;i++){
   for(const [name,values] of [['expected',expected],['actual',actual]]){
     const n=values[i];
     bar(n===undefined?0:Math.max(1,92*n/max),name,n===undefined?'':name+' '+(i+1)+' · '+n.toFixed(1)+' ms');
   }
 }
}
function clearInput(){
 if(finished && !enrolling) $('submit').innerHTML='Verify rhythm '+icon('arrow');
 field.value='';
 timestamps=[];
 finished=false;
 message();
 draw();
}
function render(){
 $('status').textContent=profile?'Profile enrolled':'No profile yet';
 $('status').classList.toggle('active',!!profile);
 $('reset').hidden=!profile && !samples.length;
 $('reset').textContent=profile?'Reset profile':'Restart enrollment';
 $('enroll').setAttribute('aria-pressed',enrolling);
 $('unlock').setAttribute('aria-pressed',!enrolling);
 $('heading').textContent=enrolling?'Create your profile':'Unlock with rhythm';
 $('guide').textContent=enrolling?'Type the same passphrase 3 times at your natural pace.':'Type your enrolled passphrase at your usual pace.';
 $('progress').hidden=!enrolling;
 $('sample').textContent='Sample '+(samples.length+1)+' of 3';
 $('count').textContent=samples.length+' completed';
 document.querySelectorAll('.tracks i').forEach((el,i)=>el.classList.toggle('active',i<=samples.length));
 $('submit').innerHTML=(enrolling?'Record sample':'Verify rhythm')+icon('arrow');
 clearInput();
}
function caretEnd(){
 field.setSelectionRange(field.value.length,field.value.length);
}
function handleKeydown(e){
 if(e.key==='Tab') return;
 if(e.repeat || busy){e.preventDefault();return;}
 if(e.ctrlKey || e.metaKey || e.altKey) return;
 if(e.key==='Enter'){e.preventDefault();field.form.requestSubmit();return;}
 if(e.key==='Escape'){e.preventDefault();clearInput();return;}
 const deleting=e.key==='Backspace' || e.key==='Delete';
 if(!deleting && (e.key.length!==1 || e.isComposing)) return;
 e.preventDefault();
 const now=performance.now();
 if(finished || (field.selectionStart===0 && field.selectionEnd===field.value.length && field.value)) clearInput();
 message();
 if(e.key==='Backspace'){
   field.value=field.value.slice(0,-1);
   timestamps.pop();
 }else if(!deleting){
   if(timestamps.length>=64) return message('Maximum 64 characters.','bad');
   field.value+=e.key;
   timestamps.push(now);
 }
 caretEnd();
 draw();
}
field.addEventListener('keydown',handleKeydown);
for(const type of ['paste','copy','cut','drop','beforeinput']){
 field.addEventListener(type,e=>{
   e.preventDefault();
   if(!finished && type!=='beforeinput') message('Use the keyboard to type each character.','bad');
 });
}
field.addEventListener('input',clearInput);
$('clear').onclick=()=>{if(!busy)clearInput();field.focus();};
$('eye').onclick=()=>{
 const show=field.type==='password';
 field.type=show?'text':'password';
 $('eye').setAttribute('aria-label',show?'Hide passphrase':'Show passphrase');
 $('eye').innerHTML=icon('eye')+(show?'<span aria-hidden="true">/</span>':'');
 field.focus();
 caretEnd();
};
async function digest(text){
 const bytes=new TextEncoder().encode(text);
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('.');
}
field.form.onsubmit=async e=>{
 e.preventDefault();
 if(busy)return;
 field.focus();
 if(finished){clearInput();return;}
 if(timestamps.length<2 || !field.value.trim()) return message('Type at least two characters, including a non-space.','bad');
 busy=true;
 try{
   const hash=await digest(field.value);
   const gaps=getIntervals(timestamps);
   if(enrolling){
     if(samples.length && samples[0].hash!==hash){
       clearInput();
       return message('Passphrase differs. Repeat the same sample.','bad');
     }
     if(samples.length===2){
       const next={hash,gaps:gaps.map((gap,i)=>mean([samples[0].gaps[i],samples[1].gaps[i],gap]))};
       localStorage.setItem(storageKey,JSON.stringify(next));
       profile=next;
       samples=[];
       enrolling=false;
       render();
       message('Profile saved. Try unlocking now.','good');
     }else{
       samples.push({hash,gaps});
       render();
       message('Sample saved. Repeat your passphrase.','good');
     }
   }else{
     const score=similarity(profile.gaps,gaps);
     const pass=hash===profile.hash && score>=100-Number($('range').value);
     const result=pass?'Unlocked':'Access denied';
     attempts.unshift({result,score,mode:normalized?'Normalized':'Strict ms',tolerance:$('range').value});
     attempts=attempts.slice(0,5);
     finished=true;
     draw();
     showResult(pass,score,hash===profile.hash);
   }
 }catch{
   message(window.crypto?.subtle?'Save failed. Allow local storage and retry.':'Use localhost or HTTPS to save a profile.','bad');
 }finally{busy=false;}
};
function showResult(pass,score,correct){
 const minimum=100-Number($('range').value);
 const reason=!correct?'Wrong passphrase':pass?'Rhythm matched':'Rhythm below target';
 const feedback=$('feedback');
 feedback.className='verdict '+(pass?'good':'bad');
 feedback.innerHTML=`
   <span class="ring">
     <svg aria-hidden="true" viewBox="0 0 60 60">
       <circle cx="30" cy="30" r="26"/>
       <circle cx="30" cy="30" r="26" pathLength="100" style="stroke-dashoffset:${100-score}"/>
     </svg>
     ${score}%
   </span>
   <span><b>${pass?'Unlocked':'Access denied'}</b>
   <small>${reason} · ${minimum}% minimum</small></span>
   <svg class="bolt" aria-hidden="true" viewBox="0 0 32 32">
     <path d="M10 15V10a6 6 0 0 1 12 0v5"/>
     <rect x="5" y="15" width="22" height="15" rx="4"/>
     <path d="M16 21v3"/>
   </svg>`;
 $('submit').innerHTML='Try again '+icon('arrow');
}
function settings(value){
 if(finished)clearInput();
 normalized=value;
 $('strict').setAttribute('aria-pressed',!value);
 $('normal').setAttribute('aria-pressed',value);
 $('minimum').textContent=(100-$('range').value)+'% minimum';
 $('percent').textContent=$('range').value+'%';
 $('range').setAttribute('aria-valuetext',$('range').value+'% tolerance, minimum match '+(100-$('range').value)+'%');
 draw();
}
$('range').oninput=()=>settings(normalized);
$('strict').onclick=()=>settings(false);
$('normal').onclick=()=>settings(true);
$('unlock').onclick=()=>{
 if(!profile)return message('Complete all three samples to unlock.','bad');
 if(!busy && enrolling){enrolling=false;render();}
 field.focus();
};
$('enroll').onclick=()=>{
 if(profile)confirmReset();
 else field.focus();
};
const modal=document.querySelector('dialog');
function openModal(title,html){
 $('title').textContent=title;
 $('content').innerHTML=html;
 modal.showModal();
}
$('close').onclick=()=>modal.close();
function confirmReset(){
 if(busy)return;
 openModal('Restart enrollment?', '<p>This deletes your current profile, samples and history on this device.</p><button id="remove">Delete and restart</button>');
 $('remove').onclick=()=>{
   modal.close();
   try{localStorage.removeItem(storageKey);}catch{return message('Could not remove local profile.','bad');}
   profile=null;
   samples=[];
   attempts=[];
   enrolling=true;
   render();
   field.focus();
 };
}
$('reset').onclick=confirmReset;
$('help').onclick=()=>openModal('How it works',`
<p>Use a physical keyboard and a practice phrase of 2–64 characters. Never use a real password. Type it three times, pressing Enter after each sample.</p>
<p>Backspace removes the last key. Escape clears the sample. The preview wave changes to measured gaps after two keys. silver bars show the average of saved samples.</p>
<p>Strict ms compares exact gaps. Normalized adjusts for overall speed. A 25% tolerance requires at least 75% similarity and the correct phrase.</p>
<p>This local demo stores a phrase hash and timing data in this browser. It does not secure any files or accounts.</p>`);
$('historyBtn').onclick=()=>openModal('Attempt history',attempts.length?'<p>Last five attempts this session, newest first</p>'+attempts.map(a=>`<div class="row"><div>${a.result}<br><small>${a.mode} · ${a.tolerance}% tolerance</small></div><b>${a.score}%</b></div>`).join(''):'<p>No unlock attempts this session.</p>');
enrolling=!profile;
render();
settings(false);
