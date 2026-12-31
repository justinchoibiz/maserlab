/* MaserLab • continuous wave, small-signal, on resonance. All decay and
   coupling rates internal to the loss terms use rad/s. See README.md. */
((root, factory) => {
  const api = factory()
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.Maser = api
})(globalThis, () => {
  'use strict'
  const tau = 2 * Math.PI
  const profiles = {
    nv: {
      crystal:'Diamond', defect:'NV⁻', source:'Zollitsch et al.', paper:'10.1038/s42005-023-01418-3',
      temp:'Room temp.', pumpNM:532, freq:9.12e9, N:2.32e13, gamma:tau*530800, eta:14.05,
      preset:{q:33500, pump:430, t1:2.2, g:0.244, count:100},
      ranges:{q:[12000,40000,100],pump:[0,750,1],t1:[1.5,5.2,.01],g:[.12,.36,.001],count:[40,160,1]},
      xticks:[0,150,300,450,600,750], yticks:[12e3,19e3,26e3,33e3,40e3]
    },
    sic: {
      crystal:'4H-SiC', defect:'V₂', source:'Gottscholl et al.', paper:'10.1038/s41467-026-75446-2',
      temp:'110 K basis', pumpNM:808, freq:9.3e9, N:2.19e13, kappaS:2/(250e-9),
      preset:{q:120000, pump:104, t1:1000/26, g:.050, count:100},
      ranges:{q:[10000,1000000,100],pump:[0,240,1],t1:[10,50,.01],g:[.02,.11,.001],count:[40,160,1]},
      xticks:[0,60,120,180,240], yticks:[1e4,3e4,1e5,3e5,1e6]
    }
  }
  function build(id,state) {
    const p=profiles[id]
    if (!p) throw Error('Unknown preset')
    for (const k of Object.keys(p.ranges)) {
      if(!Number.isFinite(state[k]) || state[k]<0 || (!state[k] && k!=='pump')) throw RangeError(k)
    }
    const {q,pump,t1,g,count} = state
    const omega=tau*p.freq, coupling=tau*g, N=p.N*count/100, rate=1000/t1
    // Q∞ is the infinite-pump asymptote of the fixed-parameter threshold.
    const floor = id==='nv' ? omega*p.gamma/(2*N*coupling**2) : omega*p.kappaS/(4*N*coupling**2)
    const criticalQ = (w) => id==='nv'
      ? w>0 ? floor*(1+p.eta*rate/w) : Infinity
      : w>rate ? floor*(w+rate)/(w-rate) : Infinity
    const criticalW = (Q) => Q<=floor ? Infinity :
      id==='nv' ? p.eta*rate/(Q/floor-1) : rate*(Q+floor)/(Q-floor)
    const qCrit=criticalQ(pump), pumpCrit=criticalW(q)
    const ratio=q/qCrit, t1Crit = q<=floor || !pump ? Infinity : t1*pumpCrit/pump
    const regime = Math.abs(ratio-1)<1e-10 ? 'At threshold' : ratio>1 ? 'Above threshold' :
      id==='sic' && pump<=rate ? 'Pump limited' : q<=floor ? 'Q limited' : 'Below threshold'
    const smallest=p.ranges.q[0], largest=p.ranges.q[1], logQ=id==='sic'
    const qAt=fraction=> logQ ? smallest*(largest/smallest)**fraction : smallest+(largest-smallest)*fraction
    const fractionAt=Q=> logQ ? Math.log(Q/smallest)/Math.log(largest/smallest) : (Q-smallest)/(largest-smallest)
    return {criticalQ,criticalW,floor,N,rate,qCrit,pumpCrit,ratio,t1Crit,regime,qAt,fractionAt,logQ}
  }
  function csv(id,state) {
    const m=build(id,state), p=profiles[id]
    // CSV contains the exact operating point and every integer pump rate in the plot.
    const header = ['row','model','pump_s-1','Q','Q_critical','Q_over_Q_critical','T1_ms','g_over_2pi_Hz','N','frequency_Hz','Q_floor','pump_critical_s-1','T1_critical_ms','regime','DOI']
    const finite=x=>Number.isFinite(x)?x:'unreachable'
    function row(kind,w){
      const v=build(id,{...state,pump:w})
      return [kind,id,w,state.q,finite(v.qCrit),v.ratio,state.t1,state.g,m.N,p.freq,m.floor,finite(v.pumpCrit),finite(v.t1Crit),v.regime,p.paper].join(',')
    }
    const rows=[header.join(','),row('point',state.pump)]
    for (let w=0;w<=p.ranges.pump[1];w++) rows.push(row('sweep',w))
    return rows.join('\r\n')+'\r\n'
  }
  return {profiles,build,csv}
})
