const test=require("node:test"),assert=require("node:assert/strict"),L=require("../lesson-widgets.js");
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8);
test("T1 and T2 time constants, monotonic curves",()=>{
 near(L.relax("t1",0,650),0);near(L.relax("t2",0,75),1);
 near(L.relax("t1",650,650),1-Math.exp(-1));near(L.relax("t2",75,75),Math.exp(-1));
 assert.ok(L.relax("t1",600,650)>L.relax("t1",600,4000));
 assert.ok(L.relax("t2",100,75)<L.relax("t2",100,1800));
});
test("four contrast images reflect idealized tissue signal and FLAIR nulling",()=>{
 const a=L.values("T1"),b=L.values("T2"),c=L.values("PD"),d=L.values("FLAIR");
 assert.ok(a.white>a.gray&&a.fluid<a.white);
 assert.ok(b.fluid>b.gray&&b.gray>b.white);
 assert.ok(c.fluid>c.gray&&c.gray>c.white);
 near(d.fluid,0);assert.ok(d.focus>d.white&&d.focus>d.fluid);
 near(L.flair(L.tissue.fluid,9000,110,L.nullTI(9000,4000)),0);
 assert.notEqual(L.brain(a),L.brain(b));assert.match(L.brain(d,true,true),/Ликвор/);
});
test("TR and TE independently affect signal",()=>{
 const t=L.tissue.white;
 assert.ok(L.signal(t,3000,15)>L.signal(t,600,15));
 assert.ok(L.signal(t,600,100)<L.signal(t,600,15));
});
test("all four widgets render, compare controls and sliders work",()=>{
 function mock(){
 const elems=new Map();const get=key=>{if(!elems.has(key))elems.set(key,{innerHTML:"",textContent:"",value:"",events:{},dataset:{},addEventListener(k,f){this.events[k]=f;},setAttribute(k,v){this[k]=v;}});return elems.get(key);};
 const el={innerHTML:"",querySelector:get,querySelectorAll:s=>s==="[data-r]"?["tr","te"].map(x=>Object.assign(get("[data-r="+x+"]"),{dataset:{r:x}})):["T1","T2","PD"].map(x=>Object.assign(get(x),{dataset:{preset:x}}))};
 return {el,get,parent:{querySelector:()=>el}};
 }
 // RAF used only on pressing play; slider should work without running animation.
 for(const k of ["t1","t2"]){const m=mock();L.mount(m.parent,k);assert.match(m.get(".lw-figure").innerHTML,/<svg/);m.get("[data-tau]").events.click();assert.equal(m.get("[data-white]").textContent,k==="t1"?"63%":"37%");}
 const m=mock();L.mount(m.parent,"compare");assert.equal((m.get(".lw-slices").innerHTML.match(/<figure>/g)||[]).length,4);m.get("[data-focus]").events.click();assert.match(m.get(".lw-slices").innerHTML,/stroke-dasharray/);
 const n=mock();L.mount(n.parent,"contrast");const before=n.get("[data-slice]").innerHTML;n.get("T2").events.click();assert.equal(n.get("[data-te]").textContent,"100 мс");assert.notEqual(before,n.get("[data-slice]").innerHTML);
});
test("STIR nulls fat and retains water signal",()=>{
 const v=L.stirValues(L.nullTI(5000,250));near(v.fat,0);assert.ok(v.water>.3);
});
test("DWI signal and ADC distinguish restriction from shine-through",()=>{
 const r=L.diffusionValues(1000,"restricted"),s=L.diffusionValues(1000,"shine");
 assert.ok(r.dwi.focus>r.dwi.white&&r.adc.focus<r.adc.white);
 assert.ok(s.dwi.focus>s.dwi.white&&s.adc.focus>s.adc.white);
 near(L.calcADC(r.base.focus,r.dwi.focus,0,1000),r.adc.focus);
 assert.ok(L.diffusionSignal(1,1000,.003)<L.diffusionSignal(1,1000,.00035));
});
test("STIR and DWI/ADC widget controls render and update",()=>{
 const mock=()=>{const nodes=new Map();const get=k=>{if(!nodes.has(k))nodes.set(k,{innerHTML:"",textContent:"",value:"",events:{},dataset:{},addEventListener(k,f){this.events[k]=f;},setAttribute(k,v){this[k]=v;}});return nodes.get(k)};const el={querySelector:get,querySelectorAll:()=>["restricted","shine"].map(k=>Object.assign(get(k),{dataset:{case:k}}))};return {get,parent:{querySelector:()=>el}};};
 const m=mock();L.mount(m.parent,"stir");assert.match(m.get(".lw-slices").innerHTML,/STIR/);m.get("input").value=500;m.get("input").events.input();assert.equal(m.get("[data-ti]").textContent,"500 мс");m.get("[data-null]").events.click();assert.equal(m.get("[data-ti]").textContent,"173 мс");
 for(const k of ["diffusion","adc"]){const n=mock();L.mount(n.parent,k);assert.match(n.get(".lw-slices").innerHTML,/ADC-карта/);n.get("restricted").events.click();assert.match(n.get("[data-explain]").textContent,/ADC ниже/);n.get("shine").events.click();assert.match(n.get("[data-explain]").textContent,/ADC не снижена/);n.get("input").value=500;n.get("input").events.input();assert.match(n.get(".lw-slices").innerHTML,/DWI \(b=500\)/);}
});
