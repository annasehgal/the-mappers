import {coordinates as nodes,nodes as metadata,edgeRecords,catalog} from './network.js';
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
  if(path[i]==='e-se'&&path[i+1]==='e-stairs'){
   steps.push({index:i,icon,text:turn+' into the side hallway by Room 175.'});
   continue;
  }
  const nearby=catalog.filter(r=>r.category==='room'&&r.node).map(r=>({room:r,d:Math.hypot(r.door[0]-b[0],r.door[1]-b[1])})).filter(r=>r.d<55).sort((a,b)=>a.d-b.d)[0];
  const landmark=nearby?' by Room '+nearby.room.number:metadata[path[i]].name==='Hallway checkpoint'?' at the upcoming junction':' at '+metadata[path[i]].name.toLowerCase();
  steps.push({index:i,icon,text:turn+landmark+'.'});
 }
 const end=nodes[path.at(-1)],previous=nodes[path.at(-2)],point=destination.point;
 const u=[end[0]-previous[0],end[1]-previous[1]],v=[point[0]-end[0],point[1]-end[1]];
 const side=u[0]*v[1]-u[1]*v[0],relative=Math.abs(side)/(Math.hypot(...u)*Math.hypot(...v)||1);
 const arrival=destination.category==='room'&&relative>.25?(side>0?' on your right':' on your left'):'';
 if(arrival){
  if(steps.at(-1).index<path.length-2)steps.push({index:path.length-2,icon:'↑',text:destination.displayName+' is'+arrival+'.'});
  else steps.at(-1).text+=' '+destination.displayName+' is'+arrival+'.';
 }
 steps.push({index:path.length-1,icon:'✓',text:'You have arrived at '+destination.displayName+'.'});
 const maneuvers=steps.slice();
 for(let i=1;i<maneuvers.length-1;i++){
  const current=maneuvers[i],next=maneuvers[i+1];
  if(!/^(Turn|Use)/.test(current.text)||next.index-current.index<3||length(path.slice(current.index+1,next.index+1))<80)continue;
  const cue=next.text.match(/by Room ([\w]+)/);
  steps.push({index:current.index+1,icon:'↑',text:'Continue straight down the hallway'+(cue?' toward Room '+cue[1]:'')+'.'});
 }
 steps.sort((a,b)=>a.index-b.index);
 const firstTurn=steps.find(step=>step.index>0&&/^(Turn|Use)/.test(step.text));
 if(firstTurn)steps[0].text='Continue down the hallway. Ahead, '+firstTurn.text[0].toLowerCase()+firstTurn.text.slice(1);
 if(path[0]==='holt-entry-a'&&path[1]==='e-se'&&path[2]==='e-175')steps[0].text='Continue straight past the side hallway by Room 175. Stay in this hallway.';
 return steps;
}
export function instruction(path,index,destination){
 const steps=directions(path,destination);
 if(!steps.length)return {icon:'⌖',text:''};
 return [...steps].reverse().find(step=>step.index<=index)||steps[0];
}
