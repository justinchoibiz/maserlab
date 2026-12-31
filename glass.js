/*! liquidglass · src/math.ts (refraction functions, JS adaptation)
 * https://github.com/XFlexDev/liquidglass/tree/217a514f8a8a5db2a2750e67fdc58c4f6aace075
MIT License

Copyright (c) 2025 liquidglass contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
(() => {
"use strict";
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function roundedRectSdf(x, y, width, height, radius) {
  const r = clamp(radius, 0, Math.min(width, height) / 2)
  const qx = Math.abs(x) - width / 2 + r
  const qy = Math.abs(y) - height / 2 + r
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
}

function profileHeight(profile, t) {
  const v = clamp(t, 0, 1)
  const q = 1 - v
  const squircle = Math.pow(Math.max(0, 1 - Math.pow(q, 4)), 0.25)
  if(profile === 'circle') return Math.sqrt(Math.max(0, 1 - q * q))
  if(profile === 'lip') return clamp(squircle - 0.08 * Math.sin(Math.PI * v), 0, 1)
  return squircle
}

function profileDerivative(profile, t) {
  const step = 0.0005
  const lo = clamp(t - step, 0, 1)
  const hi = clamp(t + step, 0, 1)
  return hi === lo ? 0 :(profileHeight(profile, hi) - profileHeight(profile, lo)) /(hi - lo)
}

const mapCache = new Map()
const CACHE_LIMIT = 10

function cacheKey(g) {
  return [g.width, g.height, g.radius, g.bezel, g.thickness, g.ior, g.profile, g.dispersion].join(':')
}

function createDisplacementMap(geometry) {
  const key = cacheKey(geometry)
  const cached = mapCache.get(key)
  if(cached) {
    mapCache.delete(key)
    mapCache.set(key, cached)
    return cached
  }
  const { width, height } = geometry
  const minSize = Math.min(width, height)
  const radius = clamp(geometry.radius, 0, minSize / 2)
  const bezel = clamp(geometry.bezel, 1, minSize / 2)
  const maxD = Math.max(1, geometry.thickness * 0.75)
  const margin = Math.ceil(maxD) + 2
  const mapWidth = Math.max(1, Math.ceil(width + margin * 2))
  const mapHeight = Math.max(1, Math.ceil(height + margin * 2))
  const data = new Uint8ClampedArray(mapWidth * mapHeight * 4)
  const edge =(x, y)         => roundedRectSdf(x, y, width, height, radius)

  for(let py = 0; py < mapHeight; py++) {
    for(let px = 0; px < mapWidth; px++) {
      const x = px + 0.5 - margin - width / 2
      const y = py + 0.5 - margin - height / 2
      const distance = -edge(x, y)
      let dx = 0
      let dy = 0
      if(distance > 0 && distance < bezel) {
        const t = distance / bezel
        const slope =(geometry.thickness * profileDerivative(geometry.profile, t)) / bezel
        const theta1 = Math.atan(slope)
        const theta2 = Math.asin(clamp(Math.sin(theta1) / Math.max(1, geometry.ior), -1, 1))
        const heightAtT = geometry.thickness * profileHeight(geometry.profile, t)
        const magnitude = clamp(heightAtT * Math.tan(theta1 - theta2), 0, maxD)
        const epsilon = 0.5
        const gx =(edge(x + epsilon, y) - edge(x - epsilon, y)) /(epsilon * 2)
        const gy =(edge(x, y + epsilon) - edge(x, y - epsilon)) /(epsilon * 2)
        const norm = Math.hypot(gx, gy) || 1
        dx =(-gx / norm) * magnitude
        dy =(-gy / norm) * magnitude
      }
      const idx =(py * mapWidth + px) * 4
      data[idx] = Math.round(clamp(0.5 + dx /(2 * maxD), 0, 1) * 255)
      data[idx + 1] = Math.round(clamp(0.5 + dy /(2 * maxD), 0, 1) * 255)
      data[idx + 2] = data[idx + 1]
      data[idx + 3] = 255
    }
  }
  const result = { width: mapWidth, height: mapHeight, margin, maxD, data }
  mapCache.set(key, result)
  if(mapCache.size > CACHE_LIMIT) mapCache.delete(mapCache.keys().next().value)
  return result
}


// Sample the glass backdrop. Keep controls crisp.
const base=document.getElementById('sky'),buf=document.createElement('canvas'),b=buf.getContext('2d',{willReadFrequently:true});
const reduce=matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active)');
function sky(){
  let w=base.width=innerWidth,h=base.height=innerHeight,c=base.getContext('2d');
  let tem=document.body.classList.contains('sic');
  c.fillStyle='#071122';c.fillRect(0,0,w,h);
  function halo(x,y,r,light){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,light);g.addColorStop(1,light.slice(0,7)+'00');c.fillStyle=g;c.fillRect(0,0,w,h)}
  halo(w*(w<901?.5:.31),h*.52,Math.max(w*.42,h*.5),tem?'#6a3937aa':'#245685b3');
  halo(.89*w,-.08*h,w*.5,'#6742ae82');halo(w*.73,h*.82,h*.45,tem?'#9c582656':'#0f8d9058');
  for(let [x,y,r,t,col] of [[.36,.75,.83,.37,'#8cafec'],[.67,.15,.57,-.66,tem?'#ffb783':'#63ebcc'],[.24,.66,.54,-.34,'#86afff']]){
    c.save();c.translate(w*x,h*y);c.rotate(t);c.scale(w*r,h*.57);
    const g=c.createRadialGradient(0,0,.78,0,0,1);
    [[0,'00'],[.77,'04'],[.96,'0f'],[.993,'1d'],[.996,'49'],[1,'00']].forEach(([k,a])=>g.addColorStop(k,col+a));c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
}
const panes=[...document.querySelectorAll('.glass')].map(el=>{let out=document.createElement('canvas');out.className='optic';out.setAttribute('aria-hidden','true');el.prepend(out);return [el,out]});
function lens([el,out]){
  if(!el.offsetWidth||!base.width||!base.height)return;
  const rect=el.getBoundingClientRect(),w=el.clientWidth,h=el.clientHeight;
  if(w<=0||h<=0)return;
  const panel=el.classList.contains('panel');
  const map=createDisplacementMap({width:w,height:h,radius:panel?25:h*.5,bezel:panel?14:10,thickness:panel?30:24,ior:1.49,profile:'circle',dispersion:0});
  const {margin:m,width:sw,height:sh,maxD:k,data}=map;
  buf.width=sw;buf.height=sh;out.width=w;out.height=h;
  let ctx=out.getContext('2d'),dx=rect.left+1-m,dy=rect.top+1-m;
  b.fillStyle='#142337';b.fillRect(0,0,sw,sh);
  b.drawImage(base,-dx,-dy);
  const src=b.getImageData(0,0,sw,sh).data,im=ctx.createImageData(w,h);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    const p=((y+m)*sw+x+m)*4,ox=Math.round((data[p]-128)*k/127),oy=Math.round((data[p+1]-128)*k/127),s=p+4*(ox+oy*sw);
    const edge=Math.min(1,Math.hypot(ox,oy)/k),mix=reduce.matches?0:(panel?.42:.55)+edge*.4;
    const shine=reduce.matches?0:Math.max(0,ox-oy)*2+edge*12;
    for(let z=0;z<3;z++)im.data[i+z]=src[s+z]*mix+(21+z*12)*(1-mix)+shine;
    im.data[i+3]=255
  }
  ctx.putImageData(im,0,0)
}
function update(){sky();panes.forEach(e=>lens(e))}
window.refractAll=update
let pending=0
function request(){cancelAnimationFrame(pending);pending=requestAnimationFrame(update)}
const ro=new ResizeObserver(request)
panes.forEach(([el])=>ro.observe(el))
addEventListener('resize',request)
let timer
addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(request,90)},{passive:true})
reduce.addEventListener?.('change',request)
update()
})();
