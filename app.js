"use strict";
(() => {
  const D = window.TITANIC;
  const $ = id => document.getElementById(id);
  const controls = {sex:$('sex'), age:$('age'), fare:$('fare')};
  const face = {male:'Male',female:'Female'};
  const rmg = 'https://www.rmg.co.uk/stories/maritime-history/rms-titanic-facts';
  const factsheet = 'https://www.rmg.co.uk/collections/research-guides/research-guide-d1-rms-titanic-fact-sheet';
  const archives = 'https://www.archives.gov/publications/prologue/2012/spring/titanic.html';
  const smithsonian = 'https://www.si.edu/spotlight/titanic';
  const facts = [
    ['Name','Royal Mail Ship','The letters RMS indicate that Titanic carried mail under contract.','https://www.rmg.co.uk/stories/maritime-history/rms-titanic-facts'],
    ['Shipyard','Built in Belfast','Harland and Wolff built Titanic in Belfast for the White Star Line.',factsheet],
    ['Hull','A hull nearly 883 feet long','Her registered dimensions were 882 feet 9 inches long and 92 feet 6 inches wide.',factsheet],
    ['Launch','31 May 1911','Titanic was launched in Belfast in 1911 and fitted out before her first voyage.',factsheet],
    ['Funnels','Four funnels','The fourth funnel was not a boiler smokestack like the first three; it served ventilation and other exhausts.',rmg],
    ['Wireless','Distress calls','Wireless operators sent distress calls after the collision. Carpathia answered and took survivors aboard.',archives],
    ['Lifeboats','Twenty lifeboats','The boats could carry about 1,178 people, less than the number aboard.',rmg],
    ['Voyage','Southampton to New York','Titanic sailed on 10 April 1912, calling at Cherbourg and Queenstown before crossing the Atlantic.',factsheet],
    ['Collision','The night of 14 April','Titanic struck an iceberg in the North Atlantic late on 14 April and sank in the early hours of 15 April 1912.',smithsonian],
    ['Rescue','Carpathia','The rescue ship brought survivors to New York, where they arrived on 18 April.',archives]
  ];
  const bySplit = D.passengers.filter(p => p[5]!=='neither');
  const money = n => '£' + n.toLocaleString('en-GB',{maximumFractionDigits:2});
  function infer(x) {
    let node=D.tree;
    while(node.length>1) {
      const [f,t,left,right]=node;
      node=x[f]<=t?left:right;
    }
    return node[0];
  }
  const cap=Math.round(D.fareMax*100)/100, minimumAge=Math.round(D.ageMin*10000)/10000;
  function display(p,message=''){
    $('prob').textContent=p===null?'—':Math.round(100*p)+'%';
    $('result').dataset.state=p===null?'none':p>=.5?'survival':'non-survival';
    $('verdict').textContent=p===null?'No estimate':p>=.5?'Survival more likely':'Non-survival more likely';
    $('range-note').hidden=!message;$('range-note').textContent=message;
  }
  function noMatch(message) {
    display(null,message);
    $('person').textContent='No passenger match';
    $('person-meta').textContent='Choose a profile within the supported range.';
    $('person-outcome').textContent='';
    $('ticket-context').textContent='Closest profile based on your settings';
  }
  function result(userInitiated = false){
    const sex=controls.sex.value, age=controls.age.valueAsNumber, fare=controls.fare.valueAsNumber;
    if(!Number.isFinite(age)||!Number.isFinite(fare)) return noMatch('Enter an age and fare to see an estimate.');
    if(fare>cap) {
      display(null,'No estimate. The highest fare in these records was '+money(cap)+'.');
      $('ticket-context').textContent='RMS TITANIC · HISTORICAL CONTEXT';
      $('person').textContent='Charlotte Drake Cardeza';
      $('person-meta').replaceChildren('She occupied the most expensive stateroom. ');
      const src=document.createElement('a');src.href=archives;src.textContent='Read the record';$('person-meta').append(src);
      $('person-outcome').textContent='Recorded outcome: Survived · Lifeboat 3';
      return;
    }
    if(fare<D.fareMin||age<minimumAge||age>D.ageMax)return noMatch('No estimate. Use an age from 2 months to '+D.ageMax+' years and a fare from '+money(D.fareMin)+' to '+money(cap)+'.');
    const p=infer([+(sex==='female'),Math.max(age,D.ageMin),Math.log1p(Math.min(fare,D.fareMax))]);
    display(p);
    $('ticket-context').textContent='Closest profile based on your settings';
    const distance=q=>Math.abs(q[2]-age)/25 + Math.abs(Math.log1p(q[3])-Math.log1p(fare))/2 + +(q[1]!==sex)*2;
    let near=null,best=Infinity;
    for(const q of bySplit){const d=distance(q); if(d<best){near=q;best=d;}}
    $('person').textContent=near[0];
    $('person-meta').textContent=face[near[1]]+' · Age '+near[2]+' · '+money(near[3])+' recorded fare · '+near[6];
    $('person-outcome').textContent='Recorded outcome: '+(near[4]?'Survived':'Died');
    if (userInitiated) window.TitanicAnalytics?.predictionUsed();
  }
  function registerReel(key,values,format) {
    const el=$(key+'-reel'), field=controls[key];
    const opts=values.map((value,i)=>{
      const item=document.createElement('div');item.className='reel-step';item.textContent=format(value);
      if(i===0||i===values.length-1)item.textContent='⚓︎ '+item.textContent;
      item.setAttribute('aria-hidden','true');return item;
    });
    el.append(...opts);
    let active=false;
    function paint(i){el.dataset.index=String(i);}
    function step(){return opts[0].offsetHeight||36;}
    function seek(value){
      if(!Number.isFinite(value))return;
      let i=0;for(let j=1;j<values.length;j++)if(Math.abs(values[j]-value)<Math.abs(values[i]-value))i=j;
      active=false;el.scrollTop=i*step();paint(i);
    }
    function choose(i){
      i=Math.max(0,Math.min(values.length-1,i));field.value=String(values[i]);paint(i);result(true);
    }
    for(const event of ['pointerdown','wheel','touchstart'])el.addEventListener(event,()=>{active=true;},{passive:true});
    el.addEventListener('scroll',()=>{if(active)choose(Math.round(el.scrollTop/step()));},{passive:true});
    opts.forEach((option,i)=>option.addEventListener('click',()=>{seek(values[i]);choose(i);}));
    field.addEventListener('input',()=>seek(field.valueAsNumber));
    seek(field.valueAsNumber);
  }
  if(controls.sex) {
    for(const input of Object.values(controls))input.addEventListener('input',()=>result(true));
    registerReel('age',[minimumAge,.5,...Array.from({length:D.ageMax},(_,i)=>i+1)],n=>n===minimumAge?'2 mo.':n===.5?'6 mo.':n);
    // The reel is a shortcut; the number field still accepts exact fares.
    const fares=[];
    for(let value=0;value<cap;value+=value<50?1:10)fares.push(value);
    registerReel('fare',[...fares,cap],money);
    result();
    const fin=document.createElement('span');fin.className='sea-fin';fin.setAttribute('aria-hidden','true');$('explorer').prepend(fin);
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      function drift(){
        fin.style.setProperty('--fin-top',(25+Math.random()*6)+'rem');
        fin.style.setProperty('--fin-x',(12+Math.random()*70)+'%');
        fin.animate([{opacity:0,transform:'translateX(0)'},{opacity:.44,offset:.35},{opacity:0,transform:'translateX(5rem)'}],{duration:4500+Math.random()*3000});
        window.setTimeout(drift,25000+Math.random()*30000);
      }
      window.setTimeout(drift,18000+Math.random()*16000);
    }
  }
  if($('rows')) {
  let mode='';
  const buttons=[...document.querySelectorAll('[data-mode]')];
  const rows=[];
  function td(text){const a=document.createElement('td');a.textContent=text;return a;}
  const frag=document.createDocumentFragment();
  for(const p of D.passengers){
    const tr=document.createElement('tr');
    tr.append(td(p[0]),td(p[4]?'Survived':'Died'),td(p[6]));frag.append(tr);rows.push([p,tr]);
  }
  $('rows').append(frag);
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  function roster(){
    const q=norm($('search').value.trim());let visible=0,marked=0;
    for(const [p,tr] of rows){
      tr.hidden=Boolean(q && !norm(p[0]).includes(q));
      const active=mode==='lived'?Boolean(p[4]):mode==='died'?!p[4]:mode===p[5];
      tr.className=active?'mark '+mode:'';
      if(!tr.hidden){visible++;if(active)marked++;}
    }
    $('roster-count').textContent=visible.toLocaleString('en-GB')+' passenger '+(visible===1?'record':'records')+(mode?' · '+marked.toLocaleString('en-GB')+' highlighted':'');
  }
  const helps={lived:'Green highlights passengers recorded as having survived.',died:'Red highlights passengers recorded as having died.',train:'Training records were used to fit the model.',test:'Testing records were held back and used only to measure accuracy.'};
  buttons.forEach(b=>b.onclick=()=>{
    mode=mode===b.dataset.mode?'':b.dataset.mode;
    buttons.forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.mode===mode)));
    $('filter-help').textContent=mode?helps[mode]:'';
    roster();
  });
  $('search').addEventListener('input',roster);
  roster();
  }
  function selectFact(i) {
    const [_,title,copy,url]=facts[i];$('fact-title').textContent=title;$('fact-text').textContent=copy;$('fact-link').href=url;
    document.querySelectorAll('[data-fact]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.fact)===i)));
  }
  if($('facts')) {
  facts.forEach(([label],i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.fact=i;$('facts').append(b);
  });
  document.querySelectorAll('[data-fact]').forEach(b=>{
    b.onclick=()=>selectFact(Number(b.dataset.fact));
    if(b.classList.contains('point'))b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')selectFact(Number(b.dataset.fact));});
  });
  selectFact(0);
  }
  if($('metrics')) $('metrics').textContent='Fitted on '+D.train+' passengers. On '+D.test+' held-out passengers it correctly classified '+D.correct+' ('+(100*D.correct/D.test).toFixed(1)+'%). Always predicting the training set’s majority outcome would get '+(100*D.baseline/D.test).toFixed(1)+'%.';
})();
