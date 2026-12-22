const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const source=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
function elem(id){const classes=new Set();return {id,style:{},dataset:{},children:[],textContent:"",innerHTML:"",value:"",disabled:false,events:{},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},addEventListener(k,f){this.events[k]=f;},setAttribute(){},appendChild(x){this.children.push(x);},insertBefore(x){this.children.push(x);}};}
test("lessons, retry, progress migration, shuffle and corrupt data",()=>{
 let stored="[0,0,3,99]",answer=[];const els=new Map();
 const get=id=>{if(!els.has(id))els.set(id,elem(id));return els.get(id);};
 const doc={getElementById:get,querySelectorAll:s=>s===".answer"?answer:[]};
 const context=vm.createContext({document:doc,window:{addEventListener(){}},location:{hash:""},localStorage:{getItem:()=>stored,setItem:(k,v)=>{assert.equal(k,"mrt30_done");stored=v;}}});
 vm.runInContext(source("app.js"),context);
 assert.equal(get("progressText").textContent,"2 из 16");
 assert.equal(vm.runInContext("lessons.length",context),16);
 vm.runInContext("openLesson(1)",context);
 answer=[0,1,2].map(n=>({...elem("a"+n),dataset:{a:String(n)}}));
 vm.runInContext("checkAnswer(2)",context);assert.equal(answer[2].disabled,true);assert.equal(answer[0].disabled,false);
 vm.runInContext("checkAnswer(0)",context);assert.deepEqual(JSON.parse(stored),[0,3,1]);assert.ok(answer[0].classList.contains("correct"));
 assert.equal(vm.runInContext("new Set(Array.from({length:50},()=>shuffleAnswers(lessons[0]).map(x=>x.index).join(''))).size>1",context),true);
 assert.deepEqual(JSON.parse(vm.runInContext("JSON.stringify(lessonOrder.slice(0,6))",context)),[0,1,2,9,10,11]);
 vm.runInContext("openLesson(9)",context);
 assert.match(get("lessonNumber").textContent,/УРОК 4 ИЗ 16/);
 for(let i=0;i<3;i++){answer=[0,1,2].map(n=>({...elem("new"+n),dataset:{a:String(n)}}));vm.runInContext("checkAnswer(questionsFor(lessons[current])[questionIndex].correct)",context);if(i<2){assert.ok(!JSON.parse(stored).includes(9));get("quizNext").events.click();}}
 assert.ok(JSON.parse(stored).includes(9));assert.ok(JSON.parse(stored).includes(3));
 stored="garbage";assert.equal(vm.runInContext("readProgress().length",context),0);
});
test("trainer events, presets, FOV, matrix, reset and drawing",()=>{
 const M=require("../mri-model.js"), els=new Map(), listeners={},win={},drawCalls=[];
 const get=id=>{if(!els.has(id))els.set(id,elem(id));return els.get(id);};
 Object.entries(M.initial).forEach(([k,v])=>get(k).value=v);
 const answers=[0,1,2].map(n=>({...elem("a"+n),dataset:{answer:String(n)}}));
 const modes=["T1","T2","PD"].map(mode=>({...elem(mode),dataset:{mode}}));
 const ctx=new Proxy({}, {get(o,k){if(k==="getImageData")return (x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)});return (...args)=>{if(["scale","fillRect","drawImage"].includes(k))drawCalls.push([k,...args.map(a=>typeof a==="object"?"canvas":a)]);};},set(o,k,v){if(k==="fillStyle")drawCalls.push([k,v]);return true;}});
 const doc={getElementById:get,querySelector:s=>get(s),querySelectorAll:s=>s==="[data-answer]"?answers:modes,createElement:t=>t==="canvas"?{...elem(t),getContext:()=>ctx}:elem(t),addEventListener:(k,f)=>listeners[k]=f,dispatchEvent:e=>listeners[e.type]?.(e)};
 const w={addEventListener:(k,f)=>win[k]=f,dispatchEvent:e=>win[e.type]?.(e)};
 const context=vm.createContext({document:doc,window:w,MRIModel:M,CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail;}}});
 vm.runInContext(source("trainer.js"),context);vm.runInContext(source("brain-slice.js"),context);
 assert.match(get("snr").textContent,/×1.00/); assert.match(get("pixel").textContent,/0.938/);
 get("th").value=8;get("th").events.input();assert.match(get("snr").textContent,/×2.00/);
 get("reset").onclick();assert.equal(Number(get("th").value),4);
 drawCalls.length=0;get("fov").value=400;get("fov").events.input();assert.ok(drawCalls.some(x=>x[0]==="scale"&&x[1]===.6));assert.match(get("pixel").textContent,/1.563/);
 modes[1].events.click();assert.equal(Number(get("tr").value),4000);assert.equal(Number(get("te").value),100);assert.match(get("modeInfo").textContent,/T2/);
 get("mat").value=512;get("mat").events.input();assert.match(get("time").textContent,/34 мин 08 сек/);
 answers[1].onclick();assert.ok(!answers[0].disabled);answers[0].onclick();assert.ok(answers.every(x=>x.disabled));
});
test("service worker precaches all files, isolates cache and avoids HTML fallback",async()=>{
 const events={},removed=[],added=[];let cacheHit={ok:true},response;
 const self={registration:{scope:"https://example.test/mrt/"},addEventListener:(k,f)=>events[k]=f,skipWaiting:async()=>{},clients:{claim:async()=>{}}};
 const cache={addAll:async a=>added.push(...a),match:async()=>cacheHit,put:async()=>{}};
 const caches={open:async()=>cache,keys:async()=>["other-app","mrt-helper:https://example.test/mrt/:old","mrt-helper:https://example.test/mrt/:3.2.1"],delete:async k=>removed.push(k)};
 vm.runInNewContext(source("sw.js"),{self,caches,URL,fetch:async()=>({ok:false})});
 let p;events.install({waitUntil:x=>p=x});await p;
 for(const a of added){assert.ok(fs.existsSync(path.join(__dirname,"..",a)));}
 events.activate({waitUntil:x=>p=x});await p;assert.deepEqual(removed,["mrt-helper:https://example.test/mrt/:old"]);
 events.fetch({request:{method:"GET",url:self.registration.scope+"trainer.js"},respondWith:x=>response=x});assert.equal(await response,cacheHit);
 response=undefined;events.fetch({request:{method:"GET",url:self.registration.scope+"unknown.js"},respondWith:x=>response=x});assert.equal(response,undefined);
 cacheHit=undefined;events.fetch({request:{method:"GET",url:self.registration.scope+"trainer.js"},respondWith:x=>response=x});assert.equal((await response).ok,false);
});
