(() => {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 340;
  canvas.style.cssText =
    "display:block;width:100%;max-width:420px;margin:12px auto;border-radius:12px;background:#06131e";

  const panel = document.createElement("section");
  panel.className = "panel";
  panel.innerHTML = `
    <h2>Визуализация МРТ-среза</h2>
    <p class="sub">Схематический срез, не диагностическое изображение. Контраст рассчитан по условным T1/T2/PD тканей; масштаб, дискретизация и шум моделируются.</p>
    <p><b>Выбери настройки учебного spin echo:</b></p>
    <div id="contrastModes" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">
      <button type="button" data-mode="T1">T1</button>
      <button type="button" data-mode="T2">T2</button>
      <button type="button" data-mode="PD">PD</button>
    </div>
    <p id="modeInfo" class="sub">Учебный пресет T1.</p>
  `;
  panel.appendChild(canvas);
  const main=document.querySelector("main");
  main.insertBefore(panel,main.children[1]||null);

  const ctx = canvas.getContext("2d");
  const scene = document.createElement("canvas");
  scene.width=420; scene.height=340;
  const paint=scene.getContext("2d");
  function draw(event) {
    const v=event?.detail?.v || Object.fromEntries(["tr","te","th","mat","fov","nex"].map(k=>[k,Number(document.getElementById(k).value)]));
    const r=event?.detail?.r || MRIModel.calculate(v);
    const preset=Object.entries(MRIModel.presets).find(([,p])=>p.tr===v.tr&&p.te===v.te)?.[0];
    const g=s=>{const x=Math.round(Math.max(0,Math.min(255,s*255)));return 'rgb('+x+','+x+','+x+')';};
    const {cortex,white,deep,fluid}=Object.fromEntries(Object.entries(r.signals).map(([k,s])=>[k,g(s)]));
    document.getElementById("modeInfo").textContent=(preset ? "Пресет "+preset : "Свои TR/TE")+" · FOV "+v.fov+" мм · фиксированная шкала яркости";
    document.querySelectorAll("#contrastModes button").forEach(b=>{
      const active=b.dataset.mode===preset;
      b.style.background=active?"#54d4e8":"#1b3a4e";
      b.style.color=active?"#06202c":"#e8f2f7";
      b.setAttribute("aria-pressed",String(active));
    });
    paint.fillStyle="#080808";
    paint.fillRect(0,0,420,340);
    paint.save();
    paint.translate(210,170);
    paint.scale(240/v.fov,240/v.fov);

    // Контур головы
    paint.beginPath();
    paint.ellipse(0, 0, 142, 155, 0, 0, Math.PI * 2);
    paint.fillStyle = "#242424";
    paint.fill();

    // Контур мозга
    paint.beginPath();
    paint.ellipse(0, -4, 126, 139, 0, 0, Math.PI * 2);
    paint.fillStyle = cortex;
    paint.fill();
    paint.lineWidth = 3;
    paint.strokeStyle = cortex;
    paint.stroke();

    // Белое вещество левого полушария
    paint.beginPath();
    paint.moveTo(-5, -116);
    paint.bezierCurveTo(-65, -125, -108, -78, -105, -15);
    paint.bezierCurveTo(-110, 55, -66, 111, -8, 116);
    paint.bezierCurveTo(-25, 60, -24, -55, -5, -116);
    paint.fillStyle = white;
    paint.fill();

    // Белое вещество правого полушария
    paint.beginPath();
    paint.moveTo(5, -116);
    paint.bezierCurveTo(65, -125, 108, -78, 105, -15);
    paint.bezierCurveTo(110, 55, 66, 111, 8, 116);
    paint.bezierCurveTo(25, 60, 24, -55, 5, -116);
    paint.fill();

    // Глубокие структуры
    paint.fillStyle = deep;
    paint.beginPath();
    paint.ellipse(-37, -4, 23, 39, -0.15, 0, Math.PI * 2);
    paint.fill();

    paint.beginPath();
    paint.ellipse(37, -4, 23, 39, 0.15, 0, Math.PI * 2);
    paint.fill();

    // Мозолистое тело
    paint.beginPath();
    paint.ellipse(0, -40, 39, 13, 0, Math.PI, Math.PI * 2);
    paint.strokeStyle = cortex;
    paint.lineWidth = 7;
    paint.stroke();

    // Боковые желудочки
    paint.fillStyle = fluid;
    paint.beginPath();
    paint.moveTo(-5, -19);
    paint.bezierCurveTo(-19, -47, -62, -49, -62, -22);
    paint.bezierCurveTo(-62, -3, -35, 5, -9, 17);
    paint.bezierCurveTo(-17, -1, -12, -10, -5, -19);
    paint.fill();

    paint.beginPath();
    paint.moveTo(5, -19);
    paint.bezierCurveTo(19, -47, 62, -49, 62, -22);
    paint.bezierCurveTo(62, -3, 35, 5, 9, 17);
    paint.bezierCurveTo(17, -1, 12, -10, 5, -19);
    paint.fill();

    // Третий желудочек
    paint.beginPath();
    paint.ellipse(0, 14, 5, 19, 0, 0, Math.PI * 2);
    paint.fill();

    // Мозжечок
    paint.beginPath();
    paint.ellipse(0, 103, 48, 27, 0, 0, Math.PI * 2);
    paint.fillStyle = deep;
    paint.fill();

    // Условные борозды коры
    paint.strokeStyle = "rgba(0,0,0,.35)";
    paint.lineWidth = 2;

    for (let side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        paint.beginPath();
        paint.moveTo(side * (75 + i * 5), -85 + i * 25);
        paint.quadraticCurveTo(
          side * (112 + i * 2),
          -65 + i * 27,
          side * (92 + i * 3),
          -42 + i * 25
        );
        paint.stroke();
      }
    }

    paint.restore();

    // Resample the schematic through a display grid reflecting acquisition matrix.
    const sampled=document.createElement("canvas");
    sampled.width=Math.max(24,Math.round(v.mat/2));
    sampled.height=Math.round(sampled.width*340/420);
    const sc=sampled.getContext("2d");
    sc.drawImage(scene,0,0,sampled.width,sampled.height);
    // Fixed seed; display noise falls with geometric SNR. Signal dependence is
    // already represented by the tissue intensities. Not measured MRI noise.
    const im=sc.getImageData(0,0,sampled.width,sampled.height);
    let seed=123;
    const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    const sigma=Math.min(45,7/r.geometrySNR);
    for(let i=0;i<im.data.length;i+=4){
      const n=(rnd()+rnd()+rnd()+rnd()-2)*sigma;
      for(let j=0;j<3;j++)im.data[i+j]=Math.max(0,Math.min(255,im.data[i+j]+n));
    }
    sc.putImageData(im,0,0);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(sampled,0,0,420,340);
  }
  document.querySelectorAll("#contrastModes button").forEach(button=>{
    button.addEventListener("click",()=>window.dispatchEvent(new CustomEvent("mri:preset",{detail:button.dataset.mode})));
  });
  document.addEventListener("mri:change",draw);
  draw();
})();
