// Run with Apple JavaScriptCore from the repository root: jsc tests/analytics-jsc.js
const assert = (condition, message) => { if (!condition) throw Error(message); };
const sender = new Function('globalThis',readFile('analytics-live.js'));
const app = new Function('window','document',readFile('app.js'));
const dataSource = new Function('window',readFile('data.js'));
let passed=0;
function test(name,f){f();passed++;print('PASS '+name);}
function mockWindow(location, failure){
  const calls=[];
  const win={location, matchMedia:()=>({matches:true}), fetch:(url,options)=>{
    calls.push({url,options});
    if(failure==='throw') throw Error('offline');
    if(failure==='reject') return Promise.reject(Error('offline'));
    return Promise.resolve({status:204});
  }};
  return {win,calls};
}
const publicHome={origin:'https://kurtmeehanpro.github.io',pathname:'/survive-titanic/'};
function checkCall(call,event){
  assert(call.url==='https://km-analytics.kurt-meehan-pro.workers.dev/project-event','URL');
  const o=call.options;
  assert(o.credentials==='omit' && o.keepalive===true && o.referrerPolicy==='no-referrer' && o.method==='POST','fetch options');
  assert(o.headers['Content-Type']==='text/plain;charset=UTF-8','content-type');
  assert(o.body===JSON.stringify({project:'survive-titanic',page:'home',event}),'exact payload');
}
test('production sender page_view and one prediction, exact anonymous payload',()=>{
  let {win,calls}=mockWindow(publicHome);
  sender(win);win.TitanicAnalytics.predictionUsed();win.TitanicAnalytics.predictionUsed();
  assert(calls.length===2,'exactly two calls');
  checkCall(calls[0],'page_view');checkCall(calls[1],'prediction');
});
test('local, unrelated and non-home pages excluded',()=>{
  for(const location of [{origin:'http://localhost:8000',pathname:'/survive-titanic/'},{origin:publicHome.origin,pathname:'/survive-titanic/demo.html'},{origin:publicHome.origin,pathname:'/survive-titanic-other/'}]){
    let {win,calls}=mockWindow(location);sender(win);assert(calls.length===0 && !win.TitanicAnalytics,'no sender');
  }
});
test('explicit index.html supported',()=>{
  const {win,calls}=mockWindow({...publicHome,pathname:'/survive-titanic/index.html'});sender(win);checkCall(calls[0],'page_view');
});
function element(value='') {
  return {value:String(value),textContent:'',dataset:{},children:[],listeners:{},hidden:false,
    get valueAsNumber(){return this.value===''?NaN:Number(this.value)},
    addEventListener(event,listener){(this.listeners[event]??=[]).push(listener)},
    emit(event){for (const cb of this.listeners[event]??[])cb()},
    append(...items){this.children.push(...items)},prepend(...items){this.children.unshift(...items)},
    setAttribute(){},replaceChildren(...items){this.children=items}};
}
function home(failure) {
  const {win,calls}=mockWindow(publicHome,failure);
  const ids={sex:element('male'),age:element(25),fare:element(12)};
  for(const id of ['age-reel','fare-reel','prob','result','verdict','range-note','person','person-meta','person-outcome','ticket-context','explorer']) ids[id]=element();
  const doc={getElementById:id=>ids[id]??null,createElement:()=>element(),querySelectorAll:()=>[]};
  dataSource(win);sender(win);app(win,doc);
  return {win,calls,ids};
}
test('actual app initial prediction does not count; invalid control change does not count; valid dials do',()=>{
  const {calls,ids}=home();
  assert(calls.length===1 && ids.prob.textContent!=='—','initial render without prediction metric');
  ids.age.value='';ids.age.emit('input');assert(calls.length===1 && ids.prob.textContent==='—','invalid age');
  ids.age.value='38';ids.age.emit('input');assert(calls.length===2 && ids.prob.textContent!=='—','valid change');
  checkCall(calls[1],'prediction');
  ids.sex.value='female';ids.sex.emit('input');assert(calls.length===2,'no scroll flood');
});
test('actual app reel click counts one use',()=>{
  const {calls,ids}=home();
  ids['age-reel'].children[10].emit('click');
  assert(calls.length===2,'reel usage counts');
  checkCall(calls[1],'prediction');
  ids['fare-reel'].children[2].emit('click');
  assert(calls.length===2,'subsequent reel not counted');
});
test('failed telemetry leaves actual demo functional',()=>{
  for(const failure of ['throw','reject']){
    const {ids,calls}=home(failure);
    ids.age.value='50';ids.age.emit('input');
    assert(calls.length===2 && ids.prob.textContent.match(/%$/),'working estimate');
  }
});
print(passed+' passed');
