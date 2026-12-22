const test=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),P=require("../practice.js");
const source=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
test("nine distinct practical sections with reference cards, quiz and sources",()=>{
 assert.equal(P.sections.length,9);assert.equal(new Set(P.sections.map(s=>s.id)).size,9);
 assert.equal((P.menu([]).match(/href="#section-/g)||[]).length,9);
 for(const s of P.sections){assert.ok(s.items.length>=3);assert.ok(s.quiz.answers[s.quiz.correct]);assert.ok(s.refs.every(k=>P.sources[k][1].startsWith("https://")));assert.match(P.sectionHTML(s,[]),/Проверь себя/);}
 assert.match(P.sectionHTML(P.sections[8],[]),/#theory/);assert.match(P.sectionHTML(P.sections[8],[]),/trainer.html/);
 assert.deepEqual(P.readDone({getItem:()=>JSON.stringify(["basics","basics","unknown"])}),["basics"]);
 assert.deepEqual(P.readDone({getItem:()=>"{broken"}),[]);
});
test("navigation, practical quiz and existing theory progress independently preserved",()=>{
 const items=new Map(),storage=new Map([["mrt30_done","[0,9,15]"]]);let answers=[];
 function make(){const c=new Set();return {style:{},events:{},dataset:{},disabled:false,classList:{add:x=>c.add(x),remove:x=>c.delete(x),contains:x=>c.has(x)},addEventListener(k,f){this.events[k]=f;},querySelector:()=>null};}
 const get=k=>{if(!items.has(k))items.set(k,make());return items.get(k);};
 const loc={hash:""};const ctx=vm.createContext({document:{getElementById:get,querySelectorAll:s=>s==="[data-practice-answer]"?answers:[]},window:{addEventListener(){}},location:loc,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
 vm.runInContext(source("practice.js"),ctx);vm.runInContext(source("app.js"),ctx);
 assert.equal(get("practiceProgressText").textContent,"0 из 9");assert.equal(get("progressText").textContent,"3 из 16");
 for(const s of P.sections){loc.hash="#section-"+s.id;answers=s.quiz.answers.map((_,i)=>Object.assign(make(),{dataset:{practiceAnswer:String(i)}}));vm.runInContext("route()",ctx);assert.ok(!get("practice").classList.contains("hidden"));assert.match(get("practice").innerHTML,new RegExp(s.title.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")));const wrong=(s.quiz.correct+1)%3;answers[wrong].events.click();assert.equal(answers[s.quiz.correct].disabled,false);answers[s.quiz.correct].events.click();assert.ok(answers.every(x=>x.disabled));}
 assert.equal(JSON.parse(storage.get(P.key)).length,9);assert.equal(storage.get("mrt30_done"),"[0,9,15]");
 loc.hash="#theory";vm.runInContext("route()",ctx);assert.ok(!get("theory").classList.contains("hidden"));
 loc.hash="#lesson-10";vm.runInContext("route()",ctx);assert.match(get("lessonTitle").textContent,/T1/);
 loc.hash="#unknown";vm.runInContext("route()",ctx);assert.ok(!get("home").classList.contains("hidden"));assert.equal(get("practiceProgressText").textContent,"9 из 9");
});
