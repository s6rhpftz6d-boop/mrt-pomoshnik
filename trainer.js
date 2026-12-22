"use strict";
const ids=['tr','te','th','mat','fov','nex'];
const $=id=>document.getElementById(id);
const initial=MRIModel.initial;
const read=()=>Object.fromEntries(ids.map(k=>[k,Number($(k).value)]));
function update(){
 const v=read(),r=MRIModel.calculate(v);
 $('trV').textContent=v.tr+' мс'; $('teV').textContent=v.te+' мс';
 $('thV').textContent=v.th+' мм'; $('matV').textContent=v.mat+' × '+v.mat;
 $('fovV').textContent=v.fov+' мм'; $('nexV').textContent=v.nex;
 const preset=Object.entries(MRIModel.presets).find(([,p])=>p.tr===v.tr&&p.te===v.te)?.[0];
 $('contrast').textContent=preset ? 'Учебный пресет '+preset+' (spin echo).' : 'Произвольные TR/TE: контраст зависит от релаксации тканей. Сравни сигнал на схеме.';
 $('pixel').textContent=r.pixel.toFixed(3)+' × '+r.pixel.toFixed(3)+' мм';
 $('voxel').textContent=r.voxel.toFixed(3)+' мм³';
 $('partial').textContent=v.th<=2?'Тонкий срез: меньше частичный объём, но меньше сигнал на воксель.':v.th>=6?'Толстый срез: больше сигнал на воксель, но сильнее частичный объём.':'Промежуточная толщина: компромисс между сигналом и частичным объёмом.';
 $('snrbar').style.width=Math.min(100,r.snr*25)+'%';
 $('snr').textContent='Белое вещество: ×'+r.snr.toFixed(2)+' от исходных настроек (условная оценка).';
 $('geometrySNR').textContent='Без изменения контраста: ×'+r.geometrySNR.toFixed(2);
 const seconds=Math.round(r.seconds);
 $('time').textContent=Math.floor(seconds/60)+' мин '+String(seconds%60).padStart(2,'0')+' сек · ×'+r.timeRatio.toFixed(2)+' от исходного.';
 document.dispatchEvent(new CustomEvent('mri:change',{detail:{v,r,preset}}));
}
ids.forEach(k=>$(k).addEventListener('input',update));
$('reset').onclick=()=>{ids.forEach(k=>$(k).value=initial[k]);$('feedback').textContent='';update();};
const tasks=[
 {q:'Какой параметр напрямую увеличивает усреднение сигнала?',a:['Увеличить NEX','Увеличить FOV','Уменьшить толщину'],c:0,w:'Увеличение NEX повышает SNR примерно как √NEX, но увеличивает время.'},
 {q:'Нужно уменьшить размер пикселя, сохранив FOV. Что изменить?',a:['Уменьшить матрицу','Увеличить толщину','Увеличить матрицу'],c:2,w:'При неизменном FOV большая матрица уменьшает размер пикселя.'},
 {q:'При прочих равных толстый срез чаще приводит к чему?',a:['Уменьшению FOV','Более выраженному частичному объёму','Уменьшению SNR'],c:1,w:'Больший воксель объединяет сигналы большего объёма ткани.'}
];
let q=0;
function drawTask(){
 const t=tasks[q];$('task').textContent=t.q;$('feedback').textContent='';
 document.querySelectorAll('[data-answer]').forEach((b,i)=>{
  b.disabled=false;b.classList.remove('correct','wrong');b.textContent=t.a[i];
  b.onclick=()=>{if(i===t.c){b.classList.add('correct');$('feedback').textContent='Верно. '+t.w;document.querySelectorAll('[data-answer]').forEach(x=>x.disabled=true);}else{b.classList.add('wrong');b.disabled=true;$('feedback').textContent='Не совсем. Попробуй ещё раз.';}};
 });
}
$('next').onclick=()=>{q=(q+1)%tasks.length;drawTask();};
window.addEventListener('mri:preset',e=>{const p=MRIModel.presets[e.detail];if(p){$('tr').value=p.tr;$('te').value=p.te;update();}});
update();drawTask();
