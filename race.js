'use strict';
const $ = s => document.querySelector(s);
const canvas = $('canvas'), ctx = canvas.getContext('2d');
const course = [
  [12, .62, [-1,0,1]], [23, 1, [0,1]], [30, .55, [-1,0]],
  [43, .9, [-1,0,1]], [52, .62, [-1,1]], [59, 1.05, [0,1]],
  [72, .55, [-1,0,1]], [81, 1.08, [-1,0]], [89, .65, [0,1]], [101, .92, [-1,0,1]]
];
const race = {};
let best=0;
try { best=Number(localStorage.getItem('nightStrideChaseBest'))||0 } catch {}
function reset(){
  Object.assign(race,{phase:'ready',distance:0,time:0,lane:0,x:0,air:-1,land:0,boost:0,cool:0,hit:0,next:0,clear:0,count:1.8,feedback:0,stride:0});
}
reset();
function announce(text,duration){$('#message').textContent=text;race.feedback=duration}
function action(key){
  const r=race;
  if(key==='jump' && ['ready','finish'].includes(r.phase)){
    reset();r.phase='count';announce('준비',2);$('#jump').textContent='점프';return;
  }
  if(r.phase!=='run')return;
  if(key==='left'||key==='right')r.lane=Math.max(-1,Math.min(1,r.lane+(key==='left'?-1:1)));
  if(key==='jump'&&r.air<0){r.air=0;r.land=0}
  if(key==='dash'&&r.cool<=0){r.boost=.95;r.cool=3.6;announce('DASH!',.55)}
}
for(const key of ['left','right','jump','dash'])$('#'+key).onclick=()=>action(key);
canvas.onclick=()=>action('jump');
window.onkeydown=e=>{
  const key=({Space:'jump',ArrowUp:'jump',ArrowLeft:'left',ArrowRight:'right',ShiftLeft:'dash',ShiftRight:'dash'})[e.code];
  if(key){e.preventDefault();if(!e.repeat)action(key)}
};
function elevation(){return race.air<0?0:1.65*Math.sin(Math.PI*race.air/.86)}
function update(dt){
  const r=race;
  if(r.phase==='count'){r.count-=dt;if(r.count<=0){r.phase='run';announce('GO!',.55)}else announce(String(Math.ceil(r.count)),.2);return}
  if(r.phase!=='run')return;
  r.time+=dt;r.distance=Math.min(110,r.distance+dt*(r.hit>0?4:r.boost>0?13:8.4));
  r.stride+=dt*(r.boost>0?22:15);r.x+=(r.lane-r.x)*(1-Math.exp(-11*dt));
  for(const k of ['hit','boost','cool','land','feedback'])r[k]=Math.max(0,r[k]-dt);
  if(!r.feedback)$('#message').textContent='';
  if(r.air>=0){r.air+=dt;if(r.air>=.86){r.air=-1;r.land=.26}}
  const obstacle=course[r.next];
  if(obstacle&&r.distance>=obstacle[0]){
    const blocked=obstacle[2].some(l=>Math.abs(l-r.x)<.62);
    if(blocked&&elevation()<obstacle[1]){r.hit=.8;r.boost=0;announce('허들 접촉',.5)}
    else {r.clear++;announce(blocked?'CLEAR!':'회피!',.45)}
    r.next++;
  }
  if(r.distance===110){r.phase='finish';if(!best||r.time<best){best=r.time;try{localStorage.setItem('nightStrideChaseBest',best)}catch{}}
    announce('FINISH · '+r.time.toFixed(2)+'초',10);$('#jump').textContent='다시 달리기';$('#hint').textContent='무접촉 '+r.clear+'/10 · 개인 최고 '+best.toFixed(2)+'초'}
}
function poly(points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}
function stroke(a,b,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
function oval(x,y,a,b,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);ctx.fill()}
function box(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function render(){
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const r=race,horizon=h*.38,cx=w*.5-r.x*w*.055,unit=Math.min(w*.235,h*.34);
  function project(l,z,up=0){const scale=9/(9+z);return [cx+l*unit*scale,horizon+(h*.47-up*h*.12)*scale]}
  const sky=ctx.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,'#191738');sky.addColorStop(.52,'#665784');sky.addColorStop(1,'#ffa98c');box(0,0,w,h,sky);
  for(let i=0;i<65;i++)oval((i*153.53)%w,(i*51.71)%(horizon*.85),1,.9,'#eedbe4');
  oval(w*.73,h*.17,h*.056,h*.056,'#ffe4bc');
  for(let row=0;row<2;row++)for(let i=-1;i<w/28+2;i++){
    const x=i*28-r.x*(row+1)*4,bh=h*(.04+.12*Math.abs(Math.sin(i*17+row*9)));
    box(x,horizon-bh,25,bh,row?'#393146':'#655473');
    if(row)for(let j=6;j<bh;j+=10)for(let k=3;k<23;k+=7)if(Math.sin(i+j*k)>0)box(x+k,horizon-j,2,3,'#e3ae80')
  }
  box(0,horizon,w,h-horizon,'#1f233b');
  function tile(l1,l2,z1,z2,color){poly([project(l1,z1),project(l2,z1),project(l2,z2),project(l1,z2)],color)}
  for(let i=0;i<3;i++)tile(i-1.5,i-.5,-4,220,['#974c61','#ac596b','#974c61'][i]);
  for(let i=0;i<4;i++)tile(i-1.51,i-1.49,-4,220,'#f1bfaa');
  for(let z=120-r.distance%5;z>=-4;z-=5){for(const l of [-1.6,1.6])tile(l-.035,l+.035,z,z+.95,'#91eadf')}
  for(let z=105-r.distance%14;z>=0;z-=14){for(const side of [-1,1]){
    const p=project(side*2.35,z),q=project(side*2.35,z,3.5),s=9/(9+z);
    stroke(p,q,'#56506c',Math.max(1,5*s));stroke([q[0]-14*s,q[1]],[q[0]+14*s,q[1]],'#fff0b5',5*s)
  }}
  function hurdle([meter,high,lanes]){
    const z=meter-r.distance;if(z< -3||z>110)return;
    const s=9/(9+z),color=high>.85?'#ff875d':'#89e7cd';
    for(const l of lanes){for(const edge of [-.43,.43])stroke(project(l+edge,z),project(l+edge,z,high),'#342e46',Math.max(1,5*s));
      for(let i=0;i<8;i++)stroke(project(l-.46+i*.115,z,high),project(l-.46+(i+1)*.115,z,high),i%2?color:'#fff1c9',Math.max(2,8*s))}
  }
  const finish=110-r.distance;
  for(let i=0;i<12;i++)for(let j=0;j<2;j++)tile(-1.5+i*.25,-1.25+i*.25,finish+j*.45,finish+(j+1)*.45,(i+j)%2?'#292839':'#ffeddb');
  course.slice().reverse().filter(o=>o[0]>=r.distance).forEach(hurdle);
  const [ax,ay]=project(r.x,0),size=Math.min(h*.00255,w*.0028);
  oval(ax,ay+2,24*size/(1+elevation()*.4),6*size,'#472e4999');
  ctx.save();ctx.translate(ax,ay-elevation()*h*.12);ctx.scale(size,size);ctx.lineCap='round';
  const air=r.air>=0, squat=air?0:Math.sin(Math.PI*r.land/.26)*9,step=Math.sin(r.stride),bob=air?0:Math.abs(step)*2;
  ctx.translate(0,squat-bob);const lean=r.boost>0?5:0;
  for(const side of [-1,1]){
    const k=air?(side===1?12:5):step*side*6,knee=[side*(air?13:9),-19-k-squat],foot=[side*(air?18:9),-3-Math.max(0,k)*1.7-squat];
    stroke([side*7,-33],knee,'#333046',9);stroke(knee,foot,'#bc806b',6);stroke(foot,[foot[0]+side*3,foot[1]+1],'#d9ff74',7);
    const elbow=[side*(air?22:18),-43+side*step*4];stroke([side*11,-55+lean],elbow,'#c68e78',6);stroke(elbow,[elbow[0]+side*(air?7:2),elbow[1]-(air?5:9)],'#edac8a',5)
  }
  poly([[-14,-56+lean],[-7,-61+lean],[8,-61+lean],[14,-56+lean],[10,-34],[-10,-34]],r.hit?'#ff916f':'#c9fa65');
  box(-7,-51+lean,14,10,'#fcf2ce');ctx.fillStyle='#302d40';ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.fillText('07',0,-43+lean);
  oval(0,-67+lean,9,10,'#b97b65');oval(0,-71+lean,10,8,'#28243a');box(-10,-69+lean,20,3,'#e2ff84');ctx.restore();
  course.filter(o=>o[0]<r.distance).forEach(hurdle);
  if(r.land>0){const p=1-r.land/.26;for(let i=0;i<8;i++)oval(ax+(i-3.5)*p*12*size,ay-p*(i%3+1)*5*size,2.5*size,1.5*size,'rgba(255,222,173,'+(1-p)+')')}
  if(r.boost>0)for(let i=0;i<12;i++){let y=h*(.45+((i*.132+r.time*1.8)%1)*.6),side=i%2?1:-1;stroke([w*.5+side*w*.38,y],[w*.5+side*w*.49,y+h*.09],'#ecebfa99',2)}
  $('#distance').textContent=Math.floor(r.distance)+' / 110 M';$('#time').textContent=r.time.toFixed(2)+' S';$('progress').value=r.distance;$('#dash').textContent=r.cool>0?'대시 '+r.cool.toFixed(1):'대시';
}
let last=0;
function frame(ms){const dt=Math.min(.05,(ms-last)/1000);last=ms;update(dt);render();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
