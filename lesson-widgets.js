/* Original educational diagrams. Illustrative numbers, not clinical protocols. */
(function(root){
 "use strict";
 const tissue={white:{pd:.72,t1:650,t2:75},gray:{pd:.85,t1:950,t2:90},fluid:{pd:1,t1:4000,t2:1800},focus:{pd:.90,t1:1300,t2:180}};
 const presets={T1:{tr:600,te:15},T2:{tr:5000,te:100},PD:{tr:10000,te:15},FLAIR:{tr:9000,te:110}};
 const relax=(kind,t,tau)=>kind==="t1"?-Math.expm1(-t/tau):Math.exp(-t/tau);
 const signal=(t,tr,te)=>t.pd*relax("t1",tr,t.t1)*relax("t2",te,t.t2);
 // Ideal repeated inversion recovery spin echo, magnitude signal.
 const nullTI=(tr,t1)=>t1*Math.log(2/(1+Math.exp(-tr/t1)));
 const flair=(t,tr,te,ti)=>t.pd*Math.abs(1-2*Math.exp(-ti/t.t1)+Math.exp(-tr/t.t1))*Math.exp(-te/t.t2);
 function values(mode,p=presets[mode]){
   return Object.fromEntries(Object.entries(tissue).map(([k,t])=>[k,mode==="FLAIR"?flair(t,p.tr,p.te,nullTI(p.tr,tissue.fluid.t1)):signal(t,p.tr,p.te)]));
 }
 const shade=(s)=>{const v=Math.round(255*Math.max(0,Math.min(1,s)));return "rgb("+v+","+v+","+v+")";};
 const pct=n=>Math.round(n*100)+"%";
 function brain(s,focus=false,labels=false){
   const wm=shade(s.white),gm=shade(s.gray),csf=shade(s.fluid),les=shade(s.focus);
   return `<svg viewBox="0 0 240 210" role="img" aria-label="Учебная схема аксиального среза мозга: контраст белого и серого вещества и ликвора">
   <rect width="240" height="210" rx="8" fill="#05090e"/>
   <ellipse cx="120" cy="104" rx="94" ry="99" fill="#343a41" stroke="#68727b" stroke-width="2"/>
   <ellipse cx="120" cy="104" rx="85" ry="92" fill="${gm}"/>
   <path d="M114 20 C66 14 43 48 45 93 C42 146 67 186 112 185 C107 148 105 130 109 106 C107 74 105 48 114 20Z" fill="${wm}"/>
   <path d="M126 20 C174 14 197 48 195 93 C198 146 173 186 128 185 C133 148 135 130 131 106 C133 74 135 48 126 20Z" fill="${wm}"/>
   <path d="M120 15 L120 53 M120 147 L120 196" stroke="${csf}" stroke-width="3" stroke-linecap="round"/>
   <path d="M115 73 C96 51 77 63 81 83 C84 98 99 100 112 121 C103 105 104 91 115 73Z M125 73 C144 51 163 63 159 83 C156 98 141 100 128 121 C137 105 136 91 125 73Z" fill="${csf}"/>
   <ellipse cx="120" cy="118" rx="3" ry="12" fill="${csf}"/>
   ${[[-1,0],[1,0]].map(([side])=>[0,1,2,3,4].map(i=>`<path d="M${120+side*(64+i%2*4)} ${44+i*26} q${side*14} 9 ${side*17} 18" fill="none" stroke="${csf}" stroke-width="2.4" stroke-linecap="round"/>`).join("")).join("")}
   ${focus?`<ellipse cx="164" cy="111" rx="10" ry="7" fill="${les}"/><circle cx="164" cy="111" r="13" stroke="#f8c46b" stroke-dasharray="3 3" fill="none"/>`:""}
   ${labels?`<g font-size="9" fill="#7ee6ff" stroke="#7ee6ff" stroke-width=".6"><path d="M86 78 L25 57" fill="none"/><text x="5" y="51" stroke="none">Ликвор</text><path d="M73 135 L25 154" fill="none"/><text x="4" y="165" stroke="none">Белое</text><path d="M194 113 L228 127" fill="none"/><text x="198" y="138" stroke="none">Серое</text></g>`:""}</svg>`;
 }
 function bars(s){return Object.entries({white:"Белое вещество",gray:"Серое вещество",fluid:"Ликвор"}).map(([k,label])=>`<div class="lw-bar"><span>${label}</span><div><i style="width:${pct(s[k])};background:${shade(s[k])}"></i></div><b>${pct(s[k])}</b></div>`).join("");}
 function mountRelax(el,kind){
   const t1=kind==="t1",max=t1?6000:400,step=t1?50:5,tau1=t1?tissue.white.t1:tissue.white.t2,tau2=t1?tissue.fluid.t1:tissue.fluid.t2;
   let time=0,frame=null,started=0,from=0;
   el.innerHTML=`<section class="lw"><h4>${t1?"Восстановление Mz":"Затухание Mxy"}</h4>
   <div class="lw-figure"></div><div class="lw-legend"><span>● Белое вещество</span><span>● Ликвор</span></div>
   <label class="lw-label">Время после 90° импульса <strong data-time>0 мс</strong><input type="range" min="0" max="${max}" step="${step}" value="0" aria-label="Время после импульса"></label>
   <div class="lw-metrics"><span>Белое вещество <b data-white></b></span><span>Ликвор <b data-fluid></b></span></div>
   <div class="lw-actions"><button type="button" class="btn primary" data-play>Запустить анимацию</button><button type="button" class="btn secondary" data-reset>Сначала</button><button type="button" class="btn secondary" data-tau>Один ${t1?"T1":"T2"} белого вещества</button></div>
   <small>Условная модель, одинаковая шкала времени. ${t1?"Точки показывают долю восстановленной продольной намагниченности.":"Точки показывают оставшуюся долю поперечной намагниченности."}</small></section>`;
   const $=s=>el.querySelector(s), slider=$("input"),play=$("[data-play]");
   function stop(){if(frame!==null)cancelAnimationFrame(frame);frame=null;play.textContent="Запустить анимацию";}
   const x=t=>42+280*t/max,y=v=>154-122*v;
   const curve=tau=>Array.from({length:101},(_,i)=>`${i===0?"M":"L"}${x(i*max/100).toFixed(2)} ${y(relax(kind,i*max/100,tau)).toFixed(2)}`).join(" ");
   function draw(){
     const w=relax(kind,time,tau1),f=relax(kind,time,tau2);
     $("[data-time]").textContent=Math.round(time)+" мс";$("[data-white]").textContent=pct(w);$("[data-fluid]").textContent=pct(f);slider.value=time;
     $(".lw-figure").innerHTML=`<svg viewBox="0 0 344 184" role="img" aria-label="График ${t1?"восстановления":"затухания"} намагниченности белого вещества и ликвора">
       <g stroke="#2b4859" stroke-width="1">${[0,.25,.5,.75,1].map(n=>`<line x1="42" y1="${y(n)}" x2="322" y2="${y(n)}"/>`).join("")}</g>
       <g fill="#a9bfce" font-size="10"><text x="6" y="35">100%</text><text x="14" y="95">50%</text><text x="18" y="157">0%</text><text x="42" y="172">0</text><text x="322" y="172" text-anchor="end">${max} мс</text><text x="42" y="15">${t1?"Mz / M₀":"Mxy / Mxy₀"}</text></g>
       <path d="${curve(tau1)}" fill="none" stroke="#54d4e8" stroke-width="2.8"/><path d="${curve(tau2)}" fill="none" stroke="#f8c46b" stroke-width="2.8"/>
       <line x1="${x(time)}" y1="29" x2="${x(time)}" y2="154" stroke="#d7e5ef" stroke-dasharray="3 4"/>
       <circle cx="${x(time)}" cy="${y(w)}" r="4" fill="#54d4e8"/><circle cx="${x(time)}" cy="${y(f)}" r="4" fill="#f8c46b"/>
     </svg>`;
   }
   function tick(ts){if(!started)started=ts;time=Math.min(max,from+(ts-started)*max/5500);draw();if(time>=max)stop();else frame=requestAnimationFrame(tick);}
   slider.addEventListener("input",()=>{stop();time=Number(slider.value);draw();});
   play.addEventListener("click",()=>{if(frame!==null){stop();return;}if(time>=max)time=0;from=time;started=0;play.textContent="Пауза";frame=requestAnimationFrame(tick);});
   $("[data-reset]").addEventListener("click",()=>{stop();time=0;draw();});
   $("[data-tau]").addEventListener("click",()=>{stop();time=tau1;draw();});
   draw();return stop;
 }
 function mountCompare(el){
   let focus=false,labels=false;
   el.innerHTML=`<section class="lw"><div class="lw-actions"><button type="button" class="btn secondary" data-focus aria-pressed="false">Показать условный очаг</button><button type="button" class="btn secondary" data-labels aria-pressed="false">Подписать ткани</button></div><div class="lw-slices"></div><p class="lw-small">Синтетические учебные схемы одного среза, а не реальные МРТ-снимки. Одинаковая шкала сигнала во всех кадрах. Очаг условный, не изображение конкретного заболевания.</p></section>`;
   const notes={T1:"Ликвор тёмный; белое светлее серого.",T2:"Ликвор яркий; жидкости сохраняют сигнал.",PD:"Плотность протонов преимущественно формирует контраст.",FLAIR:"Ликвор подавлен; условный очаг сохраняет сигнал."};
   const draw=()=>{el.querySelector(".lw-slices").innerHTML=Object.keys(presets).map(m=>`<figure><figcaption>${m}</figcaption>${brain(values(m),focus,labels)}<small>${notes[m]}</small></figure>`).join("");};
   for(const [key,fn] of [["focus",()=>{focus=!focus;return focus;}],["labels",()=>{labels=!labels;return labels;}]]){const b=el.querySelector("[data-"+key+"]");b.addEventListener("click",()=>{const on=fn();b.setAttribute("aria-pressed",String(on));b.textContent=key==="focus"?(on?"Скрыть условный очаг":"Показать условный очаг"):(on?"Скрыть подписи":"Подписать ткани");draw();});}
   draw();return ()=>{};
 }
 function mountContrast(el){
   let tr=600,te=15;
   el.innerHTML=`<section class="lw"><div class="lw-actions" aria-label="Учебные пресеты"><button type="button" class="btn secondary" data-preset="T1">T1</button><button type="button" class="btn secondary" data-preset="T2">T2</button><button type="button" class="btn secondary" data-preset="PD">PD</button></div>
   <label class="lw-label">TR — время повторения <strong data-tr></strong><input data-r="tr" type="range" min="300" max="10000" step="100" value="600"></label>
   <label class="lw-label">TE — время эха <strong data-te></strong><input data-r="te" type="range" min="5" max="150" step="5" value="15"></label>
   <div class="lw-contrast"><div data-slice></div><div data-bars></div></div><small>Процент условного сигнала относительно единицы на общей шкале, не SNR. Классическая spin echo модель. Параметры только для обучения.</small></section>`;
   const $=s=>el.querySelector(s);
   function draw(){const s=values("SE",{tr,te});$("[data-tr]").textContent=tr+" мс";$("[data-te]").textContent=te+" мс";$("[data-r=tr]").value=tr;$("[data-r=te]").value=te;$("[data-slice]").innerHTML=brain(s);$("[data-bars]").innerHTML=bars(s);el.querySelectorAll("[data-preset]").forEach(b=>b.setAttribute("aria-pressed",String(presets[b.dataset.preset].tr===tr&&presets[b.dataset.preset].te===te)));}
   el.querySelectorAll("[data-r]").forEach(i=>i.addEventListener("input",()=>{if(i.dataset.r==="tr")tr=Number(i.value);else te=Number(i.value);draw();}));
   el.querySelectorAll("[data-preset]").forEach(b=>b.addEventListener("click",()=>{({tr,te}=presets[b.dataset.preset]);draw();}));
   draw();return ()=>{};
 }

 const fat={pd:.95,t1:250,t2:85},water={pd:1,t1:1800,t2:240};
 function stirValues(ti){return {fat:flair(fat,5000,80,ti),water:flair(water,5000,80,ti)};}
 function spine(v){return `<svg viewBox="0 0 220 160" role="img" aria-label="Учебная схема костного мозга и условного участка отёка"><rect width="220" height="160" fill="#060a0e"/><rect x="36" y="12" width="145" height="136" rx="20" fill="#3c444b"/><rect x="44" y="22" width="129" height="116" rx="14" fill="${shade(v.fat)}"/><ellipse cx="113" cy="68" rx="25" ry="18" fill="${shade(v.water)}"/><circle cx="113" cy="68" r="28" fill="none" stroke="#f8c46b" stroke-dasharray="4 4"/><text x="110" y="119" font-size="12" text-anchor="middle" fill="#81dbef" stroke="#08141e" stroke-width=".5">Костный мозг</text></svg>`;}
 function mountStir(el){
  const ideal=nullTI(5000,250);let ti=Math.round(ideal);
  el.innerHTML=`<section class="lw"><label class="lw-label">TI — время инверсии <strong data-ti></strong><input type="range" min="0" max="600" step="1" value="${ti}"></label><button class="btn secondary" type="button" data-null>Подавить жир</button><div class="lw-slices"></div><small>Условная модель spin echo и IR, общая шкала интенсивности. Круг — условное изменение с длинным T2, не реальный снимок.</small></section>`;
  const input=el.querySelector("input");
  function draw(){input.value=ti;el.querySelector("[data-ti]").textContent=ti+" мс";const a={fat:signal(fat,5000,80),water:signal(water,5000,80)},b=stirValues(ti);el.querySelector(".lw-slices").innerHTML=`<figure><figcaption>T2</figcaption>${spine(a)}<small>Жир: ${pct(a.fat)}</small></figure><figure><figcaption>STIR</figcaption>${spine(b)}<small>Жир: ${pct(b.fat)}</small></figure>`;}
  input.addEventListener("input",()=>{ti=Number(input.value);draw();});el.querySelector("[data-null]").addEventListener("click",()=>{ti=Math.round(ideal);draw();});draw();return ()=>{};
 }
 const diffusionSignal=(s0,b,adc)=>s0*Math.exp(-b*adc);
 const calcADC=(s1,s2,b1,b2)=>Math.log(s1/s2)/(b2-b1);
 function diffusionValues(b,scenario){
  const adc={white:.00075,gray:.00085,fluid:.003,focus:scenario==="restricted"?.00035:.0013};
  const base={white:.35,gray:.48,fluid:.95,focus:scenario==="restricted"?.66:1};
  const dwi=Object.fromEntries(Object.keys(adc).map(k=>[k,diffusionSignal(base[k],b,adc[k])]));
  return {base,dwi,adc,displayADC:Object.fromEntries(Object.keys(adc).map(k=>[k,adc[k]/.003]))};
 }
 function mountDiffusion(el,kind){
  let b=1000,scenario=kind==="adc"?"shine":"restricted";
  el.innerHTML=`<section class="lw"><div class="lw-actions"><button type="button" class="btn secondary" data-case="restricted">Ограничение</button><button type="button" class="btn secondary" data-case="shine">T2 shine-through</button></div><label class="lw-label">b-фактор <strong data-b></strong><input type="range" min="0" max="1500" step="100" value="1000"></label><div class="lw-slices"></div><p data-explain></p><small>Синтетические схемы. DWI и b=0: общая условная шкала сигнала; ADC — отдельная шкала 0–3 × 10⁻³ мм²/с. Значения не диагностические пороги.</small></section>`;
  const input=el.querySelector("input");
  function draw(){const v=diffusionValues(b,scenario);el.querySelector("[data-b]").textContent=b+" с/мм²";el.querySelector(".lw-slices").innerHTML=`<figure><figcaption>b=0</figcaption>${brain(v.base,true)}<small>Исходный сигнал</small></figure><figure><figcaption>DWI (b=${b})</figcaption>${brain(v.dwi,true)}<small>Сигнал очага: ${pct(v.dwi.focus)}</small></figure><figure><figcaption>ADC-карта</figcaption>${brain(v.displayADC,true)}<small>Очаг: ${(v.adc.focus*1000).toFixed(2)} × 10⁻³ мм²/с</small></figure>`;el.querySelector("[data-explain]").textContent=scenario==="restricted"?"Условный очаг: сигнал затухает медленнее, ADC ниже окружающей ткани.":"Условный очаг: исходный T2-сигнал высок, ADC не снижена.";el.querySelectorAll("[data-case]").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.case===scenario)));}
  input.addEventListener("input",()=>{b=Number(input.value);draw();});el.querySelectorAll("[data-case]").forEach(x=>x.addEventListener("click",()=>{scenario=x.dataset.case;draw();}));draw();return ()=>{};
 }
 function mount(parent,kind){const el=parent.querySelector("[data-widget="+kind+"]");if(!el)return ()=>{};return kind==="t1"||kind==="t2"?mountRelax(el,kind):kind==="compare"?mountCompare(el):kind==="stir"?mountStir(el):kind==="diffusion"||kind==="adc"?mountDiffusion(el,kind):mountContrast(el);}
 const api={tissue,presets,relax,signal,nullTI,flair,values,brain,mount,stirValues,diffusionSignal,calcADC,diffusionValues};
 if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.LessonWidgets=api;
})(typeof globalThis!=="undefined"?globalThis:this);
