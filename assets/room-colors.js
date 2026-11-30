// Colors and the west-wing exceptions follow Holt-colored-plan.png.
export const roomGroups=[
 {label:'#100–120',color:'#be8af2'},
 {label:'#121–140',color:'#f79bc5'},
 {label:'#141–160',color:'#ff9e31'},
 {label:'#161–180',color:'#a9d477'},
 {label:'#180–190',color:'#ffed75'}
];
export function roomColor(number){
 const n=Number.parseInt(number,10);
 if([113,115,117,119].includes(n))return roomGroups[1].color;
 if(n<=120)return roomGroups[0].color;
 if(n<=140)return roomGroups[1].color;
 if(n<=160)return roomGroups[2].color;
 if(n<=180)return roomGroups[3].color;
 return roomGroups[4].color;
}
