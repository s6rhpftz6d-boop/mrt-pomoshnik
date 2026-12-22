/* Educational 2D Cartesian single-echo spin echo, not a scanner model.
   Fixed receiver bandwidth per pixel, readout time, coil and field.
   Reference: Principles of MRI, Scan Time and Signal to Noise Ratio. */
(function(root){
  "use strict";
  const initial=Object.freeze({tr:600,te:15,th:4,mat:256,fov:240,nex:1});
  // Illustrative 1.5 T-like values, NOT normative tissue measurements.
  const tissues=Object.freeze({
    cortex:{pd:.85,t1:950,t2:90}, white:{pd:.72,t1:650,t2:75},
    deep:{pd:.80,t1:850,t2:85}, fluid:{pd:1,t1:4000,t2:1800}
  });
  const presets=Object.freeze({T1:{tr:600,te:15},T2:{tr:4000,te:100},PD:{tr:4000,te:15}});
  function signal(t,tr,te){return t.pd*(-Math.expm1(-tr/t.t1))*Math.exp(-te/t.t2);}
  function calculate(v){
    for(const k of Object.keys(initial))if(!Number.isFinite(v[k])||v[k]<=0)throw new RangeError(k);
    if(v.te>=v.tr)throw new RangeError("TE must be less than TR");
    const pixel=v.fov/v.mat, voxel=pixel*pixel*v.th;
    const baseVoxel=(initial.fov/initial.mat)**2*initial.th;
    const samples=v.mat*v.nex/(initial.mat*initial.nex);
    const signalRatio=signal(tissues.white,v.tr,v.te)/signal(tissues.white,initial.tr,initial.te);
    return {pixel,voxel,geometrySNR:voxel/baseVoxel*Math.sqrt(samples),snr:signalRatio*voxel/baseVoxel*Math.sqrt(samples),
      seconds:v.tr*v.mat*v.nex/1000,timeRatio:v.tr*v.mat*v.nex/(initial.tr*initial.mat*initial.nex),
      signals:Object.fromEntries(Object.entries(tissues).map(([k,t])=>[k,signal(t,v.tr,v.te)]))};
  }
  const api={initial,tissues,presets,signal,calculate};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.MRIModel=api;
})(typeof globalThis!=="undefined"?globalThis:this);
