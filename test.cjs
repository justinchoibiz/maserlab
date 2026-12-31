'use strict'
const assert = require('node:assert/strict')
const {build,profiles,csv}=require('./model.js')
const scene=require('./cavity.js')
function close(a,b,eps=2e-9){
  assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=eps*Math.max(1,Math.abs(a)), a+' != '+b)
}
const nv=profiles.nv.preset,sic=profiles.sic.preset
close(build('nv',nv).qCrit,27778.731793763192)
close(build('nv',nv).t1Crit,1.8035359569009726)
close(build('nv',{...nv,t1:5.2}).pumpCrit,149.1385502821958)
close(build('nv',{...nv,t1:1.5}).pumpCrit,517.0136409782788)
close(build('sic',sic).qCrit,90115.12759541106)
close(build('sic',sic).floor,54069.07655724664)
assert.equal(build('sic',{...sic,pump:26}).qCrit,Infinity)
assert.equal(build('sic',{...sic,pump:25}).regime,'Pump limited')
assert.throws(()=>build('nv',{...nv,g:0}))
assert.throws(()=>build('nv',{...nv,q:-3}))
for(const [id,p] of Object.entries(profiles)){
  const m=build(id,p.preset)
  assert.equal(m.criticalW(m.floor),Infinity)
  assert.equal(m.criticalQ(0),Infinity)
  for(const step of [0,.25,.5,.75,1])close(m.fractionAt(m.qAt(step)),step)
  close(build(id,{...p.preset,count:200}).qCrit,m.qCrit/2)
  close(build(id,{...p.preset,g:2*p.preset.g}).qCrit,m.qCrit/4)
  for(let i=1;i<=p.ranges.pump[1];i++){
    const q=m.criticalQ(i)
    if(!Number.isFinite(q))continue
    close(m.criticalW(q),i)
    assert(m.criticalQ(i+1)<q)
    const b=build(id,{...p.preset,pump:i,q})
    close(b.t1Crit,p.preset.t1)
    assert.equal(b.regime,'At threshold')
  }
  const data=csv(id,p.preset).trim().split('\r\n')
  assert.equal(data.length,p.ranges.pump[1]+3)
  for(const row of data){assert.equal(row.split(',').length,15);assert(!/Infinity|undefined|NaN/.test(row))}
  for(let tilt of [-21,0,21])for(let elev of [.19,.335,.475]){
    const s=scene(id,.7,tilt,elev)
    assert(s.startsWith('<svg')&&s.endsWith('</svg>'));assert(!/NaN|undefined|Infinity/.test(s))
  }
}
console.log('PASS · 2 models · 964 finite pump inversions · scaling · boundaries · CSV · 18 projections')
