import {coordinates as nodes,nodes as metadata,edgeRecords} from './network.js';
export const metricCalibration={metresPerPixel:null,walkingSpeedMetresPerSecond:1.2};
export function length(path,from=0){return path.slice(from+1).reduce((sum,id,i)=>{const a=nodes[path[from+i]],b=nodes[id];return sum+Math.hypot(b[0]-a[0],b[1]-a[1]);},0);}
export function distanceText(path,from=0){const pixels=length(path,from),scale=metricCalibration.metresPerPixel;return scale?Math.round(pixels*scale)+' m · about '+Math.max(1,Math.ceil(pixels*scale/metricCalibration.walkingSpeedMetresPerSecond/60))+' min':Math.round(pixels)+' plan units · physical scale uncalibrated';}
export function directions(path,destination){
 if(!path.length)return [];
 if(path.length===1)return [{index:0,icon:'✓',text:'You have arrived at '+destination.displayName+'.'}];
 const steps=[{index:0,icon:'↑',text:'Continue down the hallway.'}];
 for(let i=1;i<path.length-1;i++){
  const edge=edgeRecords.find(e=>(e.a===path[i]&&e.b===path[i+1])||(e.b===path[i]&&e.a===path[i+1]));
  if(edge?.kind==='stairs'){
   steps.push({index:i,icon:'↗',text:'Use the short stairs, then continue along the hallway.'});
   continue;
  }
  const a=nodes[path[i-1]],b=nodes[path[i]],c=nodes[path[i+1]];
  const u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]];
  if(i===path.length-2&&Math.hypot(...v)<18)continue;
  const angle=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1])*180/Math.PI;
  if(Math.abs(angle)<35)continue;
  const turn=Math.abs(angle)>155?'Turn around':angle>0?'Turn right':'Turn left';
  const icon=Math.abs(angle)>155?'↶':angle>0?'↱':'↰';
  steps.push({index:i,icon,text:turn+' at the next intersection.'});
 }
 steps.push({index:path.length-1,icon:'✓',text:'You have arrived at '+destination.displayName+'.'});
 return steps;
}
export function instruction(path,index,destination){
 const steps=directions(path,destination);
 if(!steps.length)return {icon:'⌖',text:''};
 return [...steps].reverse().find(step=>step.index<=index)||steps[0];
}
