(() => {
'use strict'
const $=id=>document.getElementById(id)
const profiles=Maser.profiles
let id, profile, state, pinned, metric, bounds, controls
const plot=$('plot')
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const num=(n,k=0)=>Number.isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:k,minimumFractionDigits:k}):'∞'
const tick=v=>v>=1e6?'1M':(v/1000)+'k'
const labels={
  nv:['Optical pump · wʟ','Loaded Q','Relaxation · T₁','Coupling · g / 2π','Spin count · N / N₀'],
  sic:['Effective pump · w','Effective Q','Relaxation · T₁','Coupling · g / 2π','Spin count · N / N₀']
}
const fmt={q:v=>num(v), pump:v=>v+' s⁻¹', t1:v=>num(v,2)+' ms', g:v=>num(v,3)+' Hz', count:v=>v+'%'}
function select(name){
  id=name;profile=profiles[id];state={...profile.preset};pinned=null
  document.body.classList.toggle('sic',id==='sic')
  for(const b of document.querySelectorAll('[data-model]'))b.setAttribute('aria-pressed',String(b.dataset.model===id))
  $('stageTitle').textContent=profile.defect+' ensemble'
  $('temp').textContent=profile.temp
  $('freq').textContent=num(profile.freq/1e9,2)+' GHz'
  $('paper').href='https://doi.org/'+profile.paper
  $('paper').textContent=profile.source+' ↗'
  $('axisLabel').textContent=id==='nv'?'Optical pump · s⁻¹':'Effective pump · s⁻¹'
  controls={}
  const host=$('ranges');host.replaceChildren()
  for(const [i,k] of ['pump','q','t1','g','count'].entries()){
    const div=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
    const [min,max,step]=profile.ranges[k]
    div.className='row';input.type='range';input.id='adjust-'+k
    input.min=min;input.max=max;input.step=step
    label.htmlFor=input.id
    const title=document.createElement('span');title.textContent=labels[id][i]
    input.setAttribute('aria-label',labels[id][i])
    label.append(title,out);div.append(label,input);host.append(div);controls[k]={input,out}
    input.oninput=()=>{state[k]=Number(input.value);render()}
  }
  render();window.refractAll?.()
}
function render(){
  metric=Maser.build(id,state)
  for(const [key,{input,out}] of Object.entries(controls)){
    input.value=state[key];out.textContent=fmt[key](state[key])
    input.style.setProperty('--fill',100*(state[key]-Number(input.min))/(input.max-input.min)+'%')
    input.setAttribute('aria-valuetext',out.textContent)
  }
  $('criticalQ').textContent=num(metric.qCrit)
  $('criticalW').textContent=num(metric.pumpCrit,1)
  $('criticalT').textContent=num(metric.t1Crit,3)
  $('ratio').textContent=num(metric.ratio,3)
  $('regime').textContent=metric.regime
  $('regime').classList.toggle('off',metric.ratio<1)
  $('pinned').hidden=!pinned
  $('pin').setAttribute('aria-pressed',String(!!pinned));$('pin').querySelector('span').textContent=pinned?'Unpin':'Pin'
  $('pin').setAttribute('aria-label',pinned?'Remove pinned baseline':'Pin baseline')
  showCavity(id,state.pump/profile.ranges.pump[1])
  chart()
}
function chart(){
  if(!metric)return
  const width=plot.clientWidth,height=plot.clientHeight
  if(width<80||height<80)return
  const dpi=Math.min(window.devicePixelRatio||1,3)
  plot.width=Math.round(width*dpi);plot.height=Math.round(height*dpi)
  const g=plot.getContext('2d');g.scale(dpi,dpi)
  const L=39,T=12,W=width-L-17,H=height-T-23
  bounds={L,T,W,H}
  const x=w=>L+w/profile.ranges.pump[1]*W
  const y=q=>T+H*(1-metric.fractionAt(q))
  const ac=id==='nv'?'#79f5cd':'#ffbf8e'
  const line=(a,b,c,d,co,l=1)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.strokeStyle=co;g.lineWidth=l;g.stroke()}
  g.fillStyle='#0c1e34';g.fillRect(L,T,W,H)
  g.save();g.beginPath();g.rect(L,T,W,H);g.clip()
  // Color encodes only which side of the analytical boundary applies.
  const curve=(m)=>{
    g.beginPath()
    for(let i=0;i<=W;i++){
      const q=m.criticalQ(i/W*profile.ranges.pump[1]),Y=Math.max(T-4,Math.min(T+H+4,y(q)))
      if(i===0)g.moveTo(L,Y)
      else g.lineTo(L+i,Y)
    }
  }
  curve(metric);g.lineTo(L+W,T-5);g.lineTo(L,T-5);g.closePath()
  const grad=g.createLinearGradient(L,T+H,L+W,T)
  grad.addColorStop(0,ac+'26');grad.addColorStop(1,ac+'80');g.fillStyle=grad;g.fill()
  g.restore()
  g.font='11px Inter, sans-serif';g.textBaseline='middle'
  g.fillStyle='#b7c8dc';g.textAlign='right'
  for(const q of profile.yticks){
    line(L,y(q),L+W,y(q),'#cfdbf035');g.fillText(tick(q),L-7,y(q))
  }
  g.textAlign='center'
  for(const w of profile.xticks){
    line(x(w),T,x(w),T+H,'#cfdbf02b');g.fillText(w,x(w),T+H+14)
  }
  g.textAlign='left';g.fillText(metric.logQ?'log Q':'Q',1,T+H*.36)
  const dot=(st,co,r)=>{
    g.beginPath();g.arc(x(st.pump),y(st.q),r,0,2*Math.PI);g.fillStyle=co;g.fill()
    g.lineWidth=2;g.strokeStyle='#0d1a2d';g.stroke()
  }
  g.save();g.beginPath();g.rect(L,T,W,H);g.clip()
  if(pinned){
    curve(Maser.build(id,pinned));g.strokeStyle='#fff1d6';g.lineWidth=1.6;g.setLineDash([5,4]);g.stroke();g.setLineDash([])
  }
  curve(metric);g.strokeStyle=ac;g.lineWidth=2;g.stroke()
  g.setLineDash([3,4])
  line(x(state.pump),T,x(state.pump),T+H,'#fff9')
  line(L,y(state.q),L+W,y(state.q),'#fff9');g.restore()
  if(pinned)dot(pinned,'#ffe1a0',4.7)
  g.beginPath();g.arc(x(state.pump),y(state.q),10,0,2*Math.PI);g.fillStyle='#fff4';g.fill()
  dot(state,'#fff',5.3)
  plot.setAttribute('aria-label','Pump '+fmt.pump(state.pump)+' · Q '+fmt.q(state.q)+' · '+metric.regime)
}
let active=null
function pointer(e){
  if(!bounds||active!==e.pointerId)return
  const {L,T,W,H}=bounds,r=plot.getBoundingClientRect()
  const v=clamp((e.clientX-r.left-L)/W,0,1)
  const u=clamp(1-(e.clientY-r.top-T)/H,0,1)
  state.pump=Math.round(profile.ranges.pump[1]*v)
  state.q=100*Math.round(metric.qAt(u)/100)
  render()
}
plot.onpointerdown=e=>{active=e.pointerId;plot.setPointerCapture(active);pointer(e)}
plot.onpointermove=pointer
plot.onlostpointercapture=plot.onpointercancel=plot.onpointerup=()=>{active=null}
$('reset').onclick=()=>select(id)
$('pin').onclick=()=>{pinned=pinned?null:{...state};render()}
$('methods').onclick=()=>$('info').showModal()
$('close').onclick=()=>$('info').close()
$('export').onclick=()=>{
  const blob=new Blob([Maser.csv(id,state)],{type:'text/csv;charset=utf-8'})
  const a=document.createElement('a');a.download='MaserLab-'+id+'-Q'+state.q+'.csv';a.href=URL.createObjectURL(blob)
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
for(const b of document.querySelectorAll('[data-model]'))b.onclick=()=>{if(b.dataset.model!==id)select(b.dataset.model)}
select('nv')
const observer=new ResizeObserver(chart);observer.observe(plot)
document.fonts?.ready.then(chart)
})()
