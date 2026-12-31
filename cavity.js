/* Orthographic camera. Each cylindrical segment, orbit rail and fastener
   projects from an (x,y,z) construction. This is not a field solution. */
((root)=>{
'use strict'
function scene(id,w,tilt=0,elevation=.335){
 const sic=id==='sic',beam=sic?'#ff9961':'#65ffc2',material=sic?'#ffa768':'#f693e2'
 const cx=310,cy=260,s=Math.sin(elevation),c=Math.cos(elevation),rad=Math.PI/180
 const p=(r,a,z)=>[cx+r*Math.cos((a+tilt)*rad),cy-z*c+r*Math.sin((a+tilt)*rad)*s]
 const pair=a=>a.map(x=>+x.toFixed(2)).join(',')
 const line=(pts)=>pts.map(pair).join(' ')
 const circle=(r,z,da=-180,db=180)=>{let res=[],n=Math.max(2,Math.ceil(Math.abs(db-da)/5));for(let i=0;i<=n;i++)res.push(p(r,da+(db-da)*i/n,z));return res}
 const grad=(k,colors)=>'<linearGradient id="'+k+'">'+colors.split(' ').map((co,i,arr)=>'<stop offset="'+i/(arr.length-1)+'" stop-color="'+co+'"/>').join('')+'</linearGradient>'
 const fill=co=>co.startsWith('#')||co==='none'?co:'url(#'+co+')'
 let f='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 465" aria-hidden="true"><defs>'+
 grad('steel','#354361 #79879e #636d8e #26324e #101c33 #607597 #9db2cc #334466 #14223a')+
 grad('rim','#8e9fbd #4e6484 #dae2f2 #8399bd #aec1db #405573')+
 grad('brass','#8b4d36 #e79b6b #e4ad80 #874634 #b2673f #f5b879 #ffdeb0 #ab663b #6e382b')+
 grad('shell','#5b322b #bd7d5a #90533d #4b2c30 #261e28 #914e3a #c87a51 #4e3331')+
 grad('gold','#dda56d #ffe3af #a9684c #ebb186 #f7ce95')+
 grad('sapp','#6083cb #abcbe4 #526ca4 #849fee #c2e4f8 #708dda')+
 grad('optic','#1c547c #6fcbec #482866 #808ff2')+
 grad('beam',beam+'10 '+beam+'c7 #fafffd '+beam+'c7 '+beam+'10')+
 '<radialGradient id="glow"><stop stop-color="'+beam+'" stop-opacity=".48"/><stop offset="1" stop-color="'+beam+'" stop-opacity="0"/></radialGradient>'+
 '<radialGradient id="shade"><stop stop-color="#010816"/><stop offset="1" stop-color="#010816" stop-opacity="0"/></radialGradient></defs>'
 const shape=(pts,color,edge='none',width=.8,op=1)=>f+='<polygon points="'+line(pts)+'" fill="'+fill(color)+'" stroke="'+edge+'" stroke-width="'+width+'" opacity="'+op+'"/>'
 const trace=(pts,color,width=1,op=1,dash='')=>f+='<polyline points="'+line(pts)+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" opacity="'+op+'" stroke-linejoin="round" stroke-dasharray="'+(dash||'none')+'"/>'
 const oval=(x,y,rx,ry,color,edge='none',op=1)=>f+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill(color)+'" stroke="'+edge+'" opacity="'+op+'"/>'
 const disk=(r,z,color,edge='none',op=1)=>oval(cx,cy-z*c,r,r*s,color,edge,op)
 function tube(r,b,t,color,cap,opacity=1){
  shape([...circle(r,b,0,180),...circle(r,t,180,0)],color,'#ccdfff35',.6,opacity)
  disk(r,t,cap,'#dfedff66',opacity)
 }
 const catchline=(r,z,col='#fff',alpha=.4)=>trace(circle(r,z,0,180),col,.9,alpha)
 function annulus(outer,inner,h,col,op=1,from=-180,to=180){
  shape([...circle(outer,h,from,to),...circle(inner,h,to,from)],col,'#fff5',.8,op)
 }
 function bolt(r,a,z,k=1){
   let [x,y]=p(r,a,z),R=8*k
   oval(x,y,R+1,R*s+1,'#111b31','#dac8ab')
   oval(x,y-1.8,R*.82,R*s,'rim','#131d34')
   shape(Array.from({length:6},(_,i)=>[x+R*.44*Math.cos(i*Math.PI/3),y-1.8+R*s*.52*Math.sin(i*Math.PI/3)]),'#172239')
 }
 oval(311,393,256,70,'shade','none',.92)
 for(const r of [216,227,246]) trace(circle(r,-109),'#84d9ff',.7,.28,r===227?'3 8':'')
 for(let a=0;a<360;a+=5)trace([p(230,a,-109),p(a%30===0?243:234,a,-109)],'#93d5ff',.85,.48)
 for(const a of [32,148,219,320]){const [x,y]=p(147,a,-104);f+='<rect x="'+(x-19)+'" y="'+(y-10)+'" width="38" height="28" rx="7" fill="url(#steel)"/>';oval(x,y+13,19,6,'#14243a','#70819d')}
 tube(198,-112,-100,'steel','rim');tube(191,-100,-94,'#0a112a','rim')
 tube(199,-94,-82,'steel','rim');catchline(198,-90)
 tube(177,-82,-73,'brass','gold');tube(166,-73,-61,'brass','shell')
 for(let a=0;a<360;a+=24)bolt(186,a,-82,.87)
 const from=-200,to=20
 function wall(lo,hi,outer,inner,face,color,top){
  shape([...circle(outer,lo,from,to),...circle(outer,hi,to,from)],face,'#f5cb9c66')
  shape([...circle(inner,lo,from,to),...circle(inner,hi,to,from)],color,'#ffdbbd66')
  for(let a of [from,to])shape([p(outer,a,lo),p(inner,a,lo),p(inner,a,hi),p(outer,a,hi)],top,'#fff8')
  annulus(outer,inner,hi,top,1,from,to)
 }
 wall(-62,82,164,151,'brass','shell','gold')
 for(let z=-51;z<82;z+=13)trace(circle(151,z,from,to),'#ffc98e',.65,.23)
 wall(82,97,179,148,'brass','brass','gold')
 for(let a=from+10;a<to;a+=20)bolt(164,a,97)
 // Coupling port behind the stage
 const [jx,jy]=p(148,-36,12)
 let port='<g transform="translate('+jx+' '+jy+') rotate(-7)"><rect x="-24" y="-12" width="154" height="24" fill="url(#brass)"/><rect x="64" y="-18" width="33" height="36" rx="4" fill="url(#steel)"/><rect x="96" y="-14" width="23" height="28" rx="3" fill="url(#brass)"/>'
 for(let j=99;j<119;j+=4)port+='<path d="M'+j+' -13 v26" stroke="#582f27" />'
 port+='<ellipse cx="130" rx="5" ry="12" fill="#81543e" stroke="#eab185"/><ellipse cx="130" rx="3" ry="8" fill="#e8bd89"/></g>'
 f=f.replace('</defs>','</defs>'+port)
 oval(jx,jy,13,21,'#251a27','#f6ac71');oval(jx,jy,8,16,'brass','#f5b579')
 tube(114,-62,-46,'steel','rim')
 for(let a=0;a<360;a+=45)bolt(101,a,-46,.7)
 tube(81,-46,-31,'steel','steel')
 tube(52,-31,-14,'steel','rim');tube(42,-14,-5,'brass','gold')
 // The front window exposes the defect ensemble.
 function sapphire(start,stop) {
  shape([...circle(93,-31,start,stop),...circle(93,29,stop,start)],'sapp','#c6e6ff',.9,.69)
  shape([...circle(61,-31,start,stop),...circle(61,29,stop,start)],'optic','#e3f7ff',.6,.54)
  annulus(93,61,29,'sapp',.88,start,stop)
  for(let a of [start,stop])shape([p(93,a,-31),p(93,a,29),p(61,a,29),p(61,a,-31)],'#a4c9ff','#d7eeff',.9,.69)
 }
 sapphire(-226,46)
 const facet=(a,z)=>p(sic?32:30,a,z),zTop=sic?4:16
 for(let i=0;i<6;i++){
   const a=60*i+18, b=a+60
   shape([facet(a,-4),facet(a,zTop),facet(b,zTop),facet(b,-4)],i%2?'#885478':material,'#ffe8f8',1,.88)
 }
 shape(Array.from({length:6},(_,i)=>facet(60*i+18,zTop)),material,'#fff',1,.97)
 const strength=Math.min(1,w)
 oval(cx,cy-zTop*c,97,68,'glow','none',strength)
 if(w>0){
   const y=cy-214*c,Y=cy-zTop*c
   shape([[298,y],[322,y],[331,Y],[289,Y]],'beam','none',0,Math.min(1,.3+strength))
   trace([[310,y],[310,Y]],'#fff',2,strength)
   oval(310,Y,28,8,beam,'#fff',Math.min(1,.35+strength))
 }
 for(let r=75;r<94;r+=6)trace(circle(r,29,-226,46),'#dbeeff',.8,.5)
 // Optical injection collar
 tube(33,146,164,'steel','rim');disk(24,146,'optic','#a3c7ff')
 if(w>0)disk(15,145,'beam','none',.5+.5*strength)
 tube(39,162,184,'steel','rim');tube(37,184,190,'brass','gold');tube(32,190,211,'steel','rim')
 for(let z=167;z<184;z+=4)catchline(39,z)
 disk(19,211,'#102239','#e5f1ff');disk(14,211,'optic')
 // Optical/cavity labels
 function label(text,x,y,q,side,col='#c9daf6'){
   const align=side===1?'start':'end'
   trace([q,[x+4*side,y+8],[x+text.length*8*side,y+8]],col,.9,.64)
   oval(...q,3,3,col)
   f+='<text x="'+x+'" y="'+y+'" fill="'+col+'" font-size="16.5" font-family="Inter, sans-serif" font-weight="500" text-anchor="'+align+'">'+text+'</text>'
 }
 label(sic?'808 nm · IR':'532 nm',389,71,[310,cy-138*c],1,beam)
 label('Sapphire',92,174,p(88,-152,26),-1)
 label('Cu cavity',109,335,p(161,from,-34),-1)
 label(sic?'V₂ · SiC':'NV⁻',539,341,facet(80,3),1,'#ffe4fb')
 return f+'</svg>'
}
if(typeof module==='object'&&module.exports){module.exports=scene;return}
const target=document.getElementById('cad')
let tilt=0,elevation=.335,start,material='nv',strength=.58
const draw=()=>{target.innerHTML=scene(material,strength,tilt,elevation)}
function orbit(a,b){tilt=Math.max(-21,Math.min(21,a));elevation=Math.max(.19,Math.min(.475,b));draw()}
target.onpointerdown=e=>{start=[e.clientX,e.clientY,tilt,elevation];target.setPointerCapture(e.pointerId)}
target.onpointermove=e=>{if(start)orbit(start[2]+(e.clientX-start[0])*.22,start[3]-(e.clientY-start[1])*.0022)}
target.onpointerup=target.onpointercancel=target.onlostpointercapture=()=>{start=null}
target.onkeydown=e=>{const keys={ArrowLeft:[tilt-4,elevation],ArrowRight:[tilt+4,elevation],ArrowUp:[tilt,elevation+.035],ArrowDown:[tilt,elevation-.035],Home:[0,.335]};if(keys[e.key]){e.preventDefault();orbit(...keys[e.key])}}
root.showCavity=(i,frac)=>{if(i===material&&frac===strength&&target.firstChild)return;material=i;strength=frac;draw()}
})(globalThis)

