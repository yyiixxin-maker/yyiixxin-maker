// Orthographic projection of circular orbits in a common plane. The z coordinate
// controls occlusion and a small distance correction for apparent diameter.
function createOrrery(onSelect) {
  const el = id=>document.getElementById(id), sky=el('stars'), orbits=el('orbits'),world=el('world'), sun=el('sun')
  const TAU=2*Math.PI,rad=TAU/360, {sin,cos,abs,max,min}=Math, clamp=(a,x,b)=>max(a,min(x,b))
  let seed=2345
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  let W,H,cx,cy,S,base,tilt,yaw=0,pitch=0,zoom=1,playing=false,loop=0,last=0,suspended=false
  let mobile,portrait,short,ratio,footer
  const portraitOrbit=[[482,292],[482,85],[616,325],[482,21],[616,177],[352,220],[616,118],[616,265]]
  const objects=projects.map((p,i)=>{
    const b=document.createElement('button')
    b.className='planet'+(p.ring?' ring':'')
    b.style.setProperty('--color',p.accent)
    b.setAttribute('aria-label',p.name+'，'+p.theme)
    b.innerHTML='<span class="globe"><img alt="" draggable="false" src="space/'+p.id+'.webp"><span class="focus-orbit"></span></span><span class="caption">'+p.name+'</span>'
    b.onclick=()=>onSelect(p.id)
    el('planets').append(b)
    return {b,cap:b.lastElementChild,p,i}
  })
  sun.onclick=()=>onSelect('about')
  const prep=c=>{
    c.width=Math.round(W*ratio);c.height=Math.round(H*ratio)
    let g=c.getContext('2d')
    g.scale(ratio,ratio)
    return g
  }
  const star=(ctx,x,y,a,r,rgb,flare=false)=>{
    let col='rgba('+rgb+','
    if(flare) {
      const gl=ctx.createRadialGradient(x,y,0,x,y,r*10)
      gl.addColorStop(0,col+a*.72+')');gl.addColorStop(.18,col+a*.2+')');gl.addColorStop(.55,col+a*.047+')');gl.addColorStop(1,col+'0)')
      ctx.fillStyle=gl;ctx.fillRect(x-10*r,y-10*r,20*r,20*r)
      if(r>1.16){
        ctx.fillStyle=col+a*.49+')'
        ctx.beginPath()
        for(let j=0;j<8;j++){
          let ang=j*TAU/8,sz=j%2?r*.55:r*(j%4===0?5:7)
          ctx.lineTo(x+cos(ang)*sz,y+sin(ang)*sz)
        }
        ctx.fill()
      }
    }
    ctx.fillStyle=col+a+')';ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
  }
  function starfield(){
    const c=prep(sky)
    seed=8912
    const colors=['185,203,255','249,245,255','222,219,255','144,169,255','255,218,173']
    for(let n=0;n<W*H/192;n++){
      let x=rnd()*W,y=rnd()*H,k=rnd()**6,mag=rnd()
      let size=.16+k*.48+mag*.19,glint=mag>.978
      if(glint)size*=1.69
      star(c,x,y,.10+.64*k+.18*mag,size,colors[Math.floor(rnd()*5)],glint)
    }
    for(let n=0;n<W*H/148;n++){
      let x=rnd()*W,y=H*(.64-.49*(x/W-.5)+(rnd()+rnd()+rnd()-1.5)*.25)
      star(c,x,y,.08+rnd()**3*.32,.12+rnd()*.46,'214,205,255')
    }
  }
  const dust=Array.from({length:1800},()=>({a:rnd()*TAU,r:410+24*(rnd()+rnd()+rnd()-1.5),z:(rnd()+rnd()-1)*10,m:rnd(),size:rnd()**3}))
  function draw(){
    if(suspended||el('map').hidden)return
    const g=orbits.getContext('2d')
    g.clearRect(0,0,W,H)
    const ang=base,ca=cos(ang),sa=sin(ang),e=clamp(.19,tilt+pitch,.95)
    const scale=S*zoom,R=clamp(short?.5:mobile?.56:.68,portrait?min(W/680,H/1400):min(W/1440,H/888),1.55)*zoom**.71
    const width=clamp(.55,S,.98)
    const project=(r,t,z=0)=>{
      const u=r*cos(t)*scale,v=(r*sin(t)*e+z)*scale
      return {x:cx+u*ca-v*sa,y:cy+u*sa+v*ca,z:sin(t)*Math.sqrt(1-e*e)}
    }
    g.save();g.translate(cx,cy);g.rotate(ang)
    for(const r of [225,352,482,616,778]){
      const grad=g.createLinearGradient(0,-r*scale*e,0,r*scale*e)
      let a=(r===778?.32:1)*(mobile?.92:1)
      grad.addColorStop(0,'rgba(183,183,234,'+.23*a+')')
      grad.addColorStop(.64,'rgba(190,184,237,'+.38*a+')')
      grad.addColorStop(1,'rgba(196,191,241,'+.54*a+')')
      g.strokeStyle=grad;g.lineWidth=max(.75,width*.93)
      g.beginPath();g.ellipse(0,0,r*scale,r*scale*e,0,0,TAU);g.stroke()
      for(let j=0;j<4;j++){
        let t=r*1.53+j*1.78+yaw
        star(g,r*scale*cos(t),r*scale*sin(t)*e,.8,max(.9,1.8*width),'216,215,255',true)
      }
    }
    g.restore()
    for(const d of dust){
      let dot=project(d.r,d.a+yaw,d.z)
      let s=(.38+1.58*d.size)*width*(1+.26*dot.z)
      g.fillStyle='rgba('+(d.m>.84?'243,213,172':'179,179,217')+','+(.14+d.m*.48)+')'
      g.fillRect(dot.x,dot.y,s,s*.84)
    }
    let sd=(mobile?124:138)*R
    sun.style.transform='translate3d('+cx+'px,'+cy+'px,0)'
    sun.style.setProperty('--size',sd+'px')
    sun.style.zIndex=50
    const occupied=[{x:cx,y:cy,r:sd*.54}]
    for(let o of objects) {
      const [r,t]=portrait?portraitOrbit[o.i]:o.p.orbit
      const pos=project(r,t*rad+yaw)
      Object.assign(o,pos)
      let diameter=max(40,o.p.orbit[2]*R*(1+.11*pos.z))
      if(mobile&&W<365)diameter*=.89
      o.size=diameter
      occupied.push({x:o.x,y:o.y,r:diameter*.50})
      o.b.style.setProperty('--size',diameter+'px')
      o.b.style.transform='translate3d('+o.x+'px,'+o.y+'px,0)'
      o.b.style.zIndex=Math.round(50+pos.z*40)
    }
    // Place the full project title in the nearest clear area, preferring below.
    const boxes=[]
    for(const o of objects) {
      let half=o.half,h=o.height,dy=(o.p.ring?.57:.50)*o.size+h+(mobile?2:6),dx=o.size*.54+half+5
      const candidates=[[0,dy],[0,-dy],[dx,0],[-dx,0],[dx,dy],[-dx,dy],[dx,-dy],[-dx,-dy]]
      const off=o.x<-o.size/2||o.x>W+o.size/2||o.y<-o.size/2||o.y>H+o.size/2
      let best=100000,point
      for(const [a,b] of candidates){
        let x=clamp(half+4,o.x+a,W-4-half),y=o.y+b
        let penalty=max(0,abs(x-o.x-a)-half*.4)*.2
        if(y<ratioTop(x)+h||y>H-h-footer)penalty+=400
        for(const other of occupied){
          const dist=Math.hypot(max(0,abs(other.x-x)-half),max(0,abs(other.y-y)-h))
          penalty+=max(0,other.r-dist)*9
        }
        for(const box of boxes){
          if(abs(box.x-x)<box.half+half&&abs(box.y-y)<h*2)penalty+=250
        }
        if(penalty<best){best=penalty;point={x,y,half}}
        if(!penalty)break
      }
      o.cap.hidden=off
      if(!off){
        boxes.push(point)
        o.cap.style.left=point.x-o.x+o.size/2+'px';o.cap.style.top=point.y-o.y+o.size/2+'px'
      }
    }
  }
  function ratioTop(x){return short?44:(mobile?139:(x<260?H*.16+110:84))}
  function resize(){
    W=world.clientWidth||innerWidth;H=world.clientHeight||innerHeight
    ratio=min(window.devicePixelRatio||1,2)
    mobile=W<=760;short=H<=560&&W>H;portrait=W/H<1.04
    const head=mobile?152:portrait?178:96
    footer=short?48:mobile?68:94
    if(portrait){
      cx=W*.5;cy=(H+head-footer-20)*.5
      S=min((H-head-footer-80)/1232,W/820)
      S=max(.2,S)
      base=-1.45;tilt=clamp(.37,(W*.5-47)/(S*616),.72)
    } else {
      cx=W*.51;cy=H*(short?.485:.493)
      S=min(W/1440,(H-(short?80:146))/670)
      base=-.19;tilt=clamp(.29,(H-(short?113:208))/(S*1320)-.04,.6)
    }
    seed=1425
    starfield();prep(orbits)
    objects.forEach(o=>{
      o.cap.hidden=false
      o.half=(o.cap.offsetWidth||112)/2
      o.height=(o.cap.offsetHeight||32)/2
    })
    draw()
  }
  function frame(now){
    if(!playing || suspended || document.hidden || el('map').hidden){loop=0;return}
    const dt=min(64,now-last)
    if(dt>=32){yaw+=dt*.000052;last=now;draw()}
    loop=requestAnimationFrame(frame)
  }
  function run(){
    if(playing&&!loop&&!suspended&&!document.hidden&&!el('map').hidden){
      last=performance.now();loop=requestAnimationFrame(frame)
    }
  }
  function play(value){
    playing=value
    el('play').setAttribute('aria-pressed',value)
    el('play').setAttribute('aria-label',value?'暂停公转':'自动公转')
    el('play').innerHTML=icon(value?'pause':'play')+'<span>'+(value?'暂停公转':'自动公转')+'</span>'
    run()
  }
  function magnify(n){
    zoom=clamp(.62,n,2.4)
    el('plus').disabled=zoom>=2.4;el('minus').disabled=zoom<=.62;draw()
  }
  function reset(){yaw=0;pitch=0;play(false);magnify(1)}
  const pointers=new Map()
  let travel=0
  function gap(){
    const [a,b]=pointers.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  world.addEventListener('pointerdown',ev=>{
    if(ev.button!==0)return
    if(!pointers.size)travel=0
    pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
    if(pointers.size>1)travel=20
  })
  world.addEventListener('pointermove',ev=>{
    if(!pointers.has(ev.pointerId))return
    let p=pointers.get(ev.pointerId),dx=ev.clientX-p.x,dy=ev.clientY-p.y
    const old=pointers.size===2?gap():0
    p.x=ev.clientX;p.y=ev.clientY
    travel+=abs(dx)+abs(dy)
    if(travel<5)return
    world.classList.add('grabbing')
    if(!world.hasPointerCapture(ev.pointerId))world.setPointerCapture(ev.pointerId)
    if(playing)play(false)
    if(old>1)magnify(zoom*gap()/old)
    else{
      yaw+=(portrait?-dy:dx)*.006
      pitch=clamp(.19-tilt,pitch+(portrait?dx:dy)*.0026,.95-tilt)
      draw()
    }
  })
  function end(ev){
    pointers.delete(ev.pointerId)
    if(!pointers.size)world.classList.remove('grabbing')
  }
  for(const type of ['pointerup','pointercancel','pointerleave'])world.addEventListener(type,end)
  world.addEventListener('click',ev=>{
    if(travel>4&&ev.detail!==0){ev.preventDefault();ev.stopPropagation()}
  },true)
  world.addEventListener('wheel',ev=>{
    if(ev.ctrlKey||ev.metaKey)return
    ev.preventDefault()
    magnify(zoom*Math.exp(-clamp(-220,ev.deltaY*(ev.deltaMode?16:1),220)*.00125))
  },{passive:false})
  el('plus').onclick=()=>magnify(zoom*1.21)
  el('minus').onclick=()=>magnify(zoom/1.21)
  el('reset').onclick=reset
  el('play').onclick=()=>play(!playing)
  addEventListener('keydown',e=>{
    if(suspended||el('map').hidden||e.ctrlKey||e.metaKey||e.altKey)return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){yaw+=e.key==='ArrowLeft'?-.14:.14;draw()}
    if(e.key==='+'||e.key==='=')el('plus').click()
    if(e.key==='-')el('minus').click()
    if(e.key==='Home')reset()
  })
  addEventListener('resize',resize)
  document.addEventListener('visibilitychange',run)
  resize();play(false)
  return {reset,pause(v){suspended=v;if(!v){resize();run()}}}
}
