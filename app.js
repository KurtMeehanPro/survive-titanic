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
    let node=D.tree; const path=[];
    while(node.length>1) {
      const [f,t,a,b]=node; const left=x[f]<=t;
      path.push([f,t,left]); node=left?a:b;
    }
    return {p:node[0],path};
  }
  function explain([f,t,left]) {
    if(f===0) return 'recorded sex ('+(left?'male':'female')+')';
    const threshold=f===1? t.toLocaleString('en-GB',{maximumFractionDigits:1})+' years':money(Math.expm1(t));
    return (f===1?'age':'fare')+' '+(left?'at or below ':'above ')+threshold;
  }
  function mutedResult(message){
    $('prob').textContent='—';$('verdict').textContent='No estimate';$('why').textContent=message;
    $('person').textContent='No comparison';$('person-meta').textContent='Use a profile within the model’s observed range.';
    $('prob').closest('.result').style.setProperty('--level',0);
  }
  function result(){
    const sex=controls.sex.value, age=controls.age.valueAsNumber, fare=controls.fare.valueAsNumber;
    if(!Number.isFinite(age)||!Number.isFinite(fare)) return mutedResult('Enter both a valid age and fare.');
    if(fare<D.fareMin || fare>D.fareMax || age<D.ageMin || age>D.ageMax) {
      if(fare>D.fareMax) {
        mutedResult('The model saw fares up to '+money(D.fareMax)+'. It does not estimate fares beyond that range.');
        $('person').textContent='Charlotte Drake Cardeza';
        $('person-meta').replaceChildren('Historical context: the U.S. National Archives records that she occupied the most expensive stateroom and survived in lifeboat 3. ');
        const src=document.createElement('a');src.href=archives;src.textContent='Read the record';$('person-meta').append(src);
        return;
      }
      return mutedResult('Training age range: '+D.ageMin+' to '+D.ageMax+' years. Fare range: '+money(D.fareMin)+' to '+money(D.fareMax)+'.');
    }
    const {p,path}=infer([+(sex==='female'),age,Math.log1p(fare)]);
    $('prob').textContent=Math.round(100*p)+'%';$('verdict').textContent=p>=.5?'Model predicts survival':'Model predicts non-survival';
    $('why').textContent='The tree used '+path.map(explain).join('; ')+'. These are associations, not causes.';
    $('prob').closest('.result').style.setProperty('--level',p);
    const distance=q=>Math.abs(q[2]-age)/25 + Math.abs(Math.log1p(q[3])-Math.log1p(fare))/2 + +(q[1]!==sex)*2;
    let near=null,best=Infinity;
    for(const q of bySplit){const d=distance(q); if(d<best){near=q;best=d;}}
    $('person').textContent=near[0];
    $('person-meta').textContent=face[near[1]]+' · Age '+near[2]+' · '+money(near[3])+' recorded fare · Actual outcome: '+(near[4]?'Survived':'Died')+'.';
  }
  for (const input of Object.values(controls)) input.addEventListener('input', result);
  document.querySelectorAll('[data-dial]').forEach(b=>b.onclick=()=>{
    const k=b.dataset.dial,d=Number(b.dataset.dir),el=controls[k];
    if(k==='sex') el.value=el.value==='male'?'female':'male';
    else {const current=el.valueAsNumber;if(k==='age')el.value=Math.min(D.ageMax,Math.max(D.ageMin,Math.round((Number.isFinite(current)?current:25)+d)));
    else el.value=Math.max(D.fareMin,Math.round((Number.isFinite(current)?current:12)+5*d));}
    result();
  });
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
    $('filter-help').textContent=mode?helps[mode]+' Other names stay visible.':'Highlights leave other names visible.';
    roster();
  });
  $('search').addEventListener('input',roster);
  function selectFact(i) {
    const [_,title,copy,url]=facts[i];$('fact-title').textContent=title;$('fact-text').textContent=copy;$('fact-link').href=url;
    document.querySelectorAll('[data-fact]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.fact)===i)));
  }
  facts.forEach(([label],i)=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.fact=i;$('facts').append(b);
  });
  document.querySelectorAll('[data-fact]').forEach(b=>{
    b.onclick=()=>selectFact(Number(b.dataset.fact));
    if(b.classList.contains('point'))b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')selectFact(Number(b.dataset.fact));});
  });
  $('metrics').textContent='Fitted on '+D.train+' passengers. On '+D.test+' held-out passengers it correctly classified '+D.correct+' ('+(100*D.correct/D.test).toFixed(1)+'%). Always predicting the training set’s majority outcome would get '+(100*D.baseline/D.test).toFixed(1)+'%.';
  result();roster();selectFact(0);
})();
