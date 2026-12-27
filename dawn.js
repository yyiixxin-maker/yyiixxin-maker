// A single camera clock for the establishing shot, orbital descent and UI.
// The last projection is the live hero pose, never a bitmap of the homepage.
function createPrologue(){
  const el=id=>document.getElementById(id)
  const html=document.documentElement,body=document.body,layer=el('prologue')
  const mast=document.querySelector('.mast'),main=document.querySelector('main')
  const dial=el('cutProgress'),score=el('score'),skip=el('skipIntro'),replay=el('replay')
  const {sin,cos,min,max,hypot,sqrt,exp,PI,abs,log,pow}=Math
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const sat=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t
  function ramp(a,b,t){t=sat((t-a)/(b-a));return t*t*(3-2*t)}
  function ease(a,b,t){t=sat((t-a)/(b-a));return t*t*t*(10+t*(6*t-15))}
  function bell(x,m,d){return exp(-(((x-m)/d)**2))}
  function normal(x,y,z){const r=hypot(x,y,z)||1;return [x/r,y/r,z/r]}
  function lighting(a,b,t){return normal(...a.map((v,i)=>mix(v,b[i],t)))}
  const values=['--mastAlpha','--textAlpha','--railAlpha','--maskLeft','--maskMid','--maskRight','--skyAlpha','--starAlpha']
  const duration=11.2
  let running=false,born=null,t=0,since=0,hiddenAt=null,watch=0,ready=false,images
  let ticks=0,slack=0,lastTick=0,slow=0,simpleSky=false
  let enabled=false,soundtrack=null,pending=0,codec=null,scoreFile=null
  const loaded=()=>images?.every(im=>im.complete&&im.naturalWidth)
  function prepare(){
    if(images)return
    images=(window.galacticMaps||['studio/disc.webp','studio/veil.webp']).map(src=>{
      const im=new Image()
      im.decoding='async';im.src=src
      return im
    })
  }
  function hush(){
    if(!soundtrack)return
    const {source,amp}=soundtrack,now=codec.currentTime
    amp.gain.cancelScheduledValues(now)
    amp.gain.setTargetAtTime(0,now,.018)
    source.stop(now+.115)
    soundtrack=null
  }
  function sound(on,context){
    if(context)codec=context
    enabled=on
    const ticket=++pending
    score.setAttribute('aria-pressed',String(on))
    score.title=on?'关闭声音':'开启声音'
    score.setAttribute('aria-label',score.title)
    hush()
    if(!on||!codec||document.hidden||!running&&!html.classList.contains('preflight'))return
    // Decode once, on demand. Seek precisely even on hosts that omit byte ranges.
    if(!scoreFile)scoreFile=fetch(window.localScore||'studio/overture.mp3').then(r=>{
      if(!r.ok)throw Error('No score')
      return r.arrayBuffer()
    }).then(raw=>codec.decodeAudioData(raw)).catch(reason=>{scoreFile=null;throw reason})
    Promise.all([scoreFile,codec.resume()]).then(async([buffer])=>{
      // Some audio devices take a moment before their clock starts moving.
      for(let i=0;i<23&&codec.currentTime<.006&&ticket===pending;i++){
        await new Promise(resolve=>setTimeout(resolve,12))
      }
      if(ticket!==pending||!enabled||!running||born===null||document.hidden)return
      const offset=max(0,(performance.now()-born)*.001)
      if(offset>=min(duration,buffer.duration))return
      const now=codec.currentTime,source=codec.createBufferSource(),amp=codec.createGain()
      source.buffer=buffer;source.connect(amp);amp.connect(codec.destination)
      amp.gain.setValueAtTime(0,now)
      amp.gain.linearRampToValueAtTime(.84,now+.06)
      source.onended=()=>{
        if(soundtrack?.source===source)soundtrack=null
        source.disconnect();amp.disconnect()
      }
      source.start(now,offset)
      soundtrack={source,amp}
    }).catch(()=>{
      if(ticket===pending&&running&&enabled){
        score.title='开场原声暂不可用'
        score.setAttribute('aria-label',score.title)
        score.setAttribute('aria-pressed','false')
      }
    })
  }
  function end(restore=true){
    if(!running)return
    hideVolume()
    running=false;pending++;clearTimeout(watch)
    hush()
    const fromKeys=layer.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')
    html.classList.remove('arrival','landing','preflight','quietStars')
    body.removeAttribute('data-opening')
    layer.hidden=true
    mast.inert=main.inert=false
    el('flightFX').hidden=true
    for(const k of values)body.style.removeProperty(k)
    if(fromKeys&&restore)el('explore').focus({preventScroll:true})
    journey.wake()
  }
  function begin(clicked){
    if(running)return
    prepare()
    running=true;born=null;t=0;ticks=0;slack=0;since=performance.now();lastTick=since;slow=0;ready=false
    hiddenAt=document.hidden?since:null
    html.classList.add('arrival')
    if(simpleSky)html.classList.add('quietStars')
    layer.style.pointerEvents=''
    layer.style.removeProperty('--deckAlpha')
    layer.style.removeProperty('--bar')
    dial.style.strokeDashoffset=1
    body.dataset.opening='galaxy'
    layer.hidden=false
    if(clicked&&replay.matches(':focus-visible'))skip.focus({preventScroll:true})
    main.inert=mast.inert=true
    journey.origin()
    if(enabled)sound(true)
    watch=setTimeout(()=>{if(running&&born===null&&!document.hidden)end()},8500)
  }
  function connect(){
    replay.onclick=()=>begin(true)
    skip.onclick=()=>end()
    function takeControl(){if(running&&t>9.97)end(false)}
    for(const name of ['pointerdown','wheel','click','keydown'])window.addEventListener(name,takeControl,{capture:true,passive:true})
    window.addEventListener('keydown',e=>{
      if(!running||e.ctrlKey||e.metaKey||e.altKey)return
      if(e.key==='Tab'){
        const first=score.hidden?skip:score
        const a=document.activeElement
        e.preventDefault()
        ;(a===first?skip:a===skip?first:e.shiftKey?skip:first).focus({preventScroll:true})
        return
      }
      if(e.key==='Escape'||(['Enter',' '].includes(e.key)&&!layer.contains(e.target))){
        e.preventDefault();e.stopImmediatePropagation();end()
      }else if(e.key.startsWith('Arrow')||['End','Home'].includes(e.key))end(false)
    },true)
    window.addEventListener('pagehide',()=>end(false))
    document.addEventListener('visibilitychange',()=>{
      if(!running)return
      const n=performance.now()
      if(document.hidden){hiddenAt=n;sound(enabled)}
      else{
        if(hiddenAt!==null){
          if(born!==null)born+=n-hiddenAt
          since+=n-hiddenAt;hiddenAt=null
        }
        if(enabled)sound(true)
        journey.wake()
      }
    })
    reduced.addEventListener?.('change',()=>{if(reduced.matches)end()})
    if(html.classList.contains('arrival')&&(!location.hash||location.hash==='#intro'))begin(false)
    else html.classList.remove('arrival','preflight')
  }
  function interfaceAt(time,portrait){
    const f=(k,v)=>body.style.setProperty(k,v.toFixed(4))
    const phase=time<4.65?'galaxy':time<7.1?'system':time<9.42?'earth':'landing'
    if(body.dataset.opening!==phase)body.dataset.opening=phase
    const settle=ramp(8.95,10.18,time)
    if(settle>0&&!html.classList.contains('landing'))html.classList.add('landing')
    f('--starAlpha',.47+.48*ramp(3.52,5.76,time)-.13*settle)
    f('--skyAlpha',.35+.66*ramp(2.3,5.8,time)-.19*settle)
    if(settle>0){
      f('--maskLeft',mix(1,portrait?.52:.17,settle))
      f('--maskMid',mix(1,portrait?.19:.365,settle))
      f('--maskRight',mix(1,portrait?.45:.88,settle))
    }
    if(time>9.15){
      f('--mastAlpha',ramp(9.48,10.5,time))
      f('--textAlpha',ramp(9.32,10.45,time))
      f('--railAlpha',ramp(9.88,11.06,time))
    }
    layer.style.setProperty('--deckAlpha',(1-ramp(8.97,9.88,time)).toFixed(4))
    layer.style.setProperty('--bar',((portrait?1.45:3.3)*(1-ease(6,9.45,time))).toFixed(3)+'vh')
    layer.style.pointerEvents=time>9.82?'none':''
    if(time>9.97&&(main.inert||mast.inert)){mast.inert=main.inert=false}
    dial.style.strokeDashoffset=1-time/duration
  }
  // Compute the line of sight through an inclined stellar disc. In camera
  // units the chosen star is stationary in its arm; the eye moves towards it.
  function galaxy(T,W,H,cx,cy,scale){
    const portrait=H>W,optical=max(W,H)*1.45
    const a=(portrait?-.904:-.299)-.095*ramp(0,3.8,T)+.095*ramp(3.38,5.4,T)
    const height=.341+.248*ramp(.14,4.48,T)
    const ca=cos(a),sa=sin(a),depth=sqrt(1-height*height)
    const proximity=.118*T+.106*(max(0,T-1.03)**2)+.137*(max(0,T-2.21)**2)
    const start=1+(portrait?.358:.585)*(1-ramp(-1.7,3.65,T))
    const D=start*optical/((portrait?.762:.490)*W)*exp(-proximity)
    const follow=ease(.63,4.22,T)
    const tx=.497*follow,ty=.127*follow
    const x=mix(W*(portrait?.504:.494),cx,ease(.34,4.55,T))
    const y=mix(H*(portrait?.458:.455),cy,ease(.34,4.55,T))
    function pos(X,Y,h=0){
      const dy=Y-ty,u=X-tx,v=dy*height-depth*h,z=D-depth*dy-height*h
      const k=optical/max(.001,z)
      return {x:x+k*(ca*u-sa*v),y:y+k*(sa*u+ca*v),k,z}
    }
    const center=pos(0,0),sun=pos(.497,.127)
    const opacity=1-ramp(3.24,5.02,T)
    return {T,W,H,x,y,tx,ty,ca,sa,D,height,depth,optical,scale,opacity,pos,center,sun}
  }
  function glint(g,x,y,r,c,ratio,p,streak){
    if(p<.003||r<=0)return
    g.save();g.translate(x,y);g.scale(1,ratio)
    const f=g.createRadialGradient(0,0,0,0,0,r)
    f.addColorStop(0,c);f.addColorStop(.075,c+'b9');f.addColorStop(.21,c+'5c');f.addColorStop(.48,c+'1b');f.addColorStop(1,c+'00')
    g.globalAlpha=sat(p);g.fillStyle=f;g.fillRect(-r,-r,2*r,2*r)
    g.restore()
  }
  let seed=31911
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const outer=Array.from({length:2950},(_,i)=>{
    const a=rand()*PI*2,r=rand()**.72*1.34,s=rand()**7
    return {x:r*cos(a),y:r*sin(a),h:(rand()+rand()+rand()-1.5)*.205,m:s,f:rand()*1.8}
  })
  // The low-power path puts luminous layers and the absorbing veil at
  // different heights, using the same projective camera as the stars.
  let volume=null
  function sheets(g,q){
    if(!loaded())return
    if(!volume){
      volume=document.createElement('div')
      volume.id='discVolume';volume.setAttribute('aria-hidden','true')
      for(let i=0;i<3;i++){
        const im=images[i===2?1:0]
        const plate=document.createElement('canvas')
        const size=i===0?512:i===1?im.naturalWidth:im.naturalWidth
        plate.width=plate.height=size
        const ctx=plate.getContext('2d',{willReadFrequently:true})
        ctx.drawImage(im,0,0,size,size)
        let rgba=ctx.getImageData(0,0,size,size)
        const data=rgba.data
        for(let j=0;j<data.length;j+=4){
          const x=data[j],y=data[j+1],z=data[j+2]
          if(i===2){
            data[j]=25;data[j+1]=7;data[j+2]=2;data[j+3]=x*.49
          }else{
            const a=Math.max(x,y,z),gain=1/(1+a/430)
            const alpha=a<1?0:Math.min(255,a*1.28)
            const k=alpha===0?0:255*gain/alpha
            data[j]=x*k*(i===0?.48:1.06)
            data[j+1]=y*k*(i===0?.72:1.02)
            data[j+2]=z*k*(i===0?1.33:1.238)
            data[j+3]=alpha
          }
        }
        ctx.putImageData(rgba,0,0)
        volume.appendChild(plate)
      }
      el('orbits').before(volume)
    }
    const {ca,sa,height:e,depth:d,D,optical:f,x,y,tx,ty,opacity}=q
    const u=-1.13-tx,b=-1.13-ty
    volume.style.opacity=opacity
    for(let i=0;i<3;i++){
      const plate=volume.children[i],h=[-.064,0,.023][i],k=2.26/plate.width
      const v=b*e-d*h,z=D-b*d-h*e
      const m=[
        ca*f*k,sa*f*k,0,0,
        -(x*d+sa*f*e)*k,(-y*d+ca*f*e)*k,0,-d*k,
        0,0,1,0,
        x*z+f*(ca*u-sa*v),y*z+f*(sa*u+ca*v),0,z
      ]
      plate.style.transform='matrix3d('+m.join(',')+')'
    }
  }
  function hideVolume(){
    if(volume){volume.remove();volume=null}
  }
  function cpuSky(g,q){
    const {T,W,H,opacity,pos,center}=q
    if(opacity<=0)return
    sheets(g,q)
    g.save();g.globalCompositeOperation='lighter'
    const r=min(W*2,center.k)
    glint(g,center.x,center.y,.37*r,'#ffba78',.91,opacity*.66)
    glint(g,center.x,center.y,.122*r,'#fff3d2',.75,opacity)
    glint(g,center.x,center.y,.51*r,'#b9cbff',.005,opacity*.55)
    for(let j=0;j<outer.length;j+=2){
      const o=outer[j],p=pos(o.x,o.y,o.h),a=.52*o.m+.27
      if(p.z<.09||p.x<-6||p.x>W+6||p.y<-6||p.y>H+6)continue
      const size=min(3,(.64+1.24*o.m)*(.57+.42*p.k/W*2))
      g.globalAlpha=opacity*sat((.3+.51*o.m)*(1+.51*sin(T*o.f+j)))
      g.fillStyle=j%4===0?'#ffe4b8':j%3===0?'#a5caff':'#ecf4ff'
      g.fillRect(p.x,p.y,size,size)
      if(o.m>.966)glint(g,p.x,p.y,size*5.8,'#8ac2ff',1,.5*opacity)
    }
    g.restore()
  }
  const pathDust=Array.from({length:1200},()=>({u:1.08+rand()*2-.04,r:.51+.05*(rand()+rand()-1),h:(rand()+rand()-1)*.029,i:rand(),f:rand()}))
  const planes=[
    [.362,.744,.064], [.342,3.062,.051], [.50,4.095,.048], [.639,1.809,.076],
    [.716,5.375,.060], [.385,4.941,.043], [.668,.175,.053], [.704,2.669,.045]
  ]
  function traces(g,project,S,fade,px,T){
    if(fade<.002)return
    g.save();g.globalCompositeOperation='lighter'
    const bands=[.353,.488,.652,.754]
    for(let i=0;i<bands.length;i++){
      const r=bands[i],a=(i===0?.47:.30)*fade
      const grad=g.createLinearGradient(0,0,0,innerHeight)
      grad.addColorStop(0,'#adc5fa33');grad.addColorStop(.52,'#e5dcd3ca');grad.addColorStop(1,'#9bbeff55')
      g.strokeStyle=grad;g.globalAlpha=a
      g.lineWidth=max(.79,S/px*.00105)
      if(i===1)g.setLineDash([2,6])
      g.beginPath()
      for(let n=0;n<=160;n++){
        const p=project(r,2*PI*n/160)
        g.lineTo(p.x/px,p.y/px)
      }
      g.stroke()
      g.setLineDash([])
      for(let k=0;k<3;k++){
        const q=project(r,2.09*k+.92*i+T*.14)
        if(q.z<.23)continue
        g.globalAlpha=fade*.68;g.fillStyle=i===0?"#ffdcaa":"#c2d8f1";g.beginPath();g.arc(q.x/px,q.y/px,min(2.1,max(.83,q.k*.94)),0,2*PI);g.fill()
      }
    }
    g.fillStyle='#e4d8c2'
    for(const d of pathDust){
      const v=project(d.r,d.u*PI+.068*(T-6),d.h)
      if(v.z<.05)continue
      g.globalAlpha=sat((.059+.51*d.i)*fade)
      const size=(.59+d.f**5)*min(2.5,v.k)
      g.fillRect(v.x/px,v.y/px,size,size*.8)
    }
    g.restore()
  }
  function move(v,bodies,T,w,h,g,px,engine){
    const W=w*px,H=h*px,S=min(W,H),tall=h>w,B=v.primary
    const body=i=>bodies[i]
    const assemble=ease(4.02,6.6,T)
    const cross=ease(6.68,9.49,T)
    const lock=ease(7.02,9.65,T)
    const rest=ease(8.31,10.31,T)
    const sw=tall?min(1.131,h/w*.58):min(.938,w/h*.539)
    const sceneS=sw*S
    const cx=W*.51-.015*W*ramp(5.2,6.8,T),cy=H*(tall?.477:.454)
    const arm=T<5.35?galaxy(T,W,H,cx,cy,px):null
    const sunX=arm?mix(arm.sun.x,cx,ease(3.08,4.67,T)):cx
    const sunY=arm?mix(arm.sun.y,cy,ease(3.08,4.67,T)):cy
    if(arm&&arm.opacity>.0001){
      if(engine.galaxy)v.galaxy=arm
      else cpuSky(g,galaxy(T,w,h,cx/px,cy/px,1))
    }
    else hideVolume()
    const rise=ease(6.65,8.84,T)
    const roll=mix((tall?-1.157:-.153)-.081*(T-5.83),.071,rise)
    const ca=cos(roll),sa=sin(roll),incline=mix(.376+.032*ramp(4.5,6.9,T),.143,rise)
    const depth=sqrt(1-incline*incline)
    const forward=.097*(T-6.36)*(1-rise)
    const pan=.704*rise
    const theta=i=>planes[i][1]+forward*pow(.43/planes[i][0],1.22)+pan
    const focal=2.44
    const ex=planes[0][0]*cos(theta(0)),ey=planes[0][0]*sin(theta(0))
    const vector=(u,b,h=0)=>{
      const delta=b*incline-h*depth
      return {u:u*ca-sa*delta,v:u*sa+ca*delta,d:b*depth+h*incline}
    }
    const e=vector(ex,ey)
    // Dolly in from well outside the system, bank around the star and follow
    // the first body. Hold the closest pass briefly before settling in orbit.
    const K=.018+.934*assemble+.116*ramp(5.82,7.43,T)
    const projected=focal/(focal/K-e.d)
    const d0=planes[0][2]*sceneS
    const vx=sunX+e.u*projected*sceneS,vy=sunY+e.v*projected*sceneS
    const hero=mix(d0*projected,B.r,lock)+bell(T,8.92,.667)*.139*S*(1-rest)
    const bearing=ramp(6.55,8.03,T)
    const centerX=mix(vx,mix(W*(tall?.523:.575),B.x,rest),bearing)
    const centerY=mix(vy,mix(H*(tall?.458:.589),B.y,rest),bearing)
    const D=focal*d0/hero
    const project=(r,a,h=0)=>{
      const p=vector(r*cos(a)-ex,r*sin(a)-ey,h)
      const z=D-p.d,k=focal/max(.041,z)
      return {x:centerX+p.u*sceneS*k,y:centerY+p.v*sceneS*k,k,z}
    }
    traces(g,project,S,ramp(4.88,5.99,T)*(1-ramp(6.84,8.21,T)),px,T)
    const sunPos=project(0,0)
    const sunRadius=sceneS*sunPos.k*mix(.092,.006,ramp(6.96,8.76,T))
    const illum=body(8),frame=[]
    const beacon=1-ramp(4.41,5.59,T)
    const occlude=ramp(8.085,8.45,T)
    const sun={i:8,id:'sun',color:illum.color,ring:0,tilt:.03,pole:.16,spin:-T*.099,
      image:illum.image,x:sunPos.x,y:sunPos.y,z:sunPos.z,r:max(.32*px,sunRadius),
      opacity:ramp(3.38,4.66,T)*(1-occlude),light:[0,0,1]}
    if(sun.opacity>.001)frame.push(sun)
    // A pinpoint inside a spiral arm becomes the system's stellar photosphere.
    if(beacon>.001){
      const x=sun.x/px,y=sun.y/px,r=(.013+.139*ramp(2.15,4.8,T))*S/px
      const m=(.41+.58*ramp(.48,2.74,T))*beacon
      g.save();g.globalCompositeOperation='lighter'
      glint(g,x,y,r*2.7,'#ffa974',1,m*.76)
      glint(g,x,y,r*.65,'#fff3ce',1,m)
      glint(g,x,y,max(4,r*.24),'#fffff6',1,m)
      glint(g,x,y,2.7*r,'#ffddab',.009,m*.9)
      glint(g,x,y,1.5*r,'#bbdbff',.03,m*.65)
      g.restore()
    }
    const opacity=ramp(4.08,5.54,T)
    for(let i=1;i<8;i++){
      if(T<3.85||T>9.14)break
      const m=body(i),p=project(planes[i][0],theta(i))
      const r=p.k*sceneS*planes[i][2]
      const a=opacity*(i===2?1-ramp(7.25,8.06,T):1)*ramp(.055,.39,p.z)*(1-ramp(7.64,8.72,T))
      if(a<.002||abs(p.x-W/2)>W/2+r*2.45||abs(p.y-H/2)>H/2+r*2.45)continue
      frame.push({id:m.id,i,x:p.x,y:p.y,z:p.z,r,image:m.image,ring:m.ring,opacity:a,focus:0,
        pole:m.pole+.097*sin(i+T*.95),tilt:m.tilt+.09*sin(i+T*.85),
        spin:m.spin+.47*i+.133*T,light:normal((sun.x-p.x)/S,(p.y-sun.y)/S,.14+(p.z-sun.z)*.57),color:m.color})
    }
    const L=normal((sun.x-centerX)/S,(centerY-sun.y)/S,.15+(D-sun.z)*.67)
    const turn=lighting(L,[-.395,.55,-.78],ramp(7.13,8.46,T))
    const primary={...B,z:D,r:hero,x:centerX,y:centerY,
      opacity:opacity,light:lighting(turn,B.light,ease(8.19,9.91,T)),
      spin:B.spin-(1.29+.058*(7-T))*(1-ease(6.24,10.44,T)),
      pole:B.pole-.28*(1-lock),tilt:B.tilt-.18*(1-rest)}
    if(opacity>.002)frame.push(primary)
    frame.sort((a,b)=>b.z-a.z)
    // Light travels across the near limb as the sun is occulted, then
    // joins the specular highlight of the interactive route display.
    const angle=mix(-2.495,-2.315,ease(8.26,9.89,T))
    const limb=ramp(8.01,8.52,T)
    const flareX=mix(sun.x,centerX+cos(angle)*hero,limb)
    const flareY=mix(sun.y,centerY+sin(angle)*hero,limb)
    const energy=.155*ramp(0,2.52,T)+.74*bell(T,4.21,.472)+.039*bell(T,6.17,.812)
    const flare=energy*(1-ramp(6.33,7.98,T))+.67*bell(T,8.236,.19)+1.16*bell(T,8.98,.437)+.302*bell(T,9.46,.352)
    const push=ease(1.64,5.88,T),arc=ease(6.34,9.26,T)
    const power=.19*bell(T,2.41,1.65)+.954*bell(T,4.26,.803)+.446*bell(T,7.96,.791)
    const final=ramp(9.02,10.44,T)
    const x=clampView(sunX,W),y=clampView(sunY,H)
    function clampView(a,l){return max(.13*l,min(.87*l,a))}
    const sky=[(-24-17*push+24*arc)*(1-rest),(18-27*push+19*arc)*(1-rest),
      1.115+.139*push+.096*arc,1.046+.203*push+.126*arc]
    const bank=.04*push-.138*arc
    v.sky=sky.map((value,i)=>mix(value,v.sky[i],rest))
    const skyEl=el('sky').style,starEl=el('stars').style
    const original=(1-rest)
    const [ox,oy,a,b]=v.sky
    skyEl.transform='translate3d('+ox*.59+'px,'+oy*.61+'px,0) scale('+a+') rotate('+(bank*original*.76)+'rad)'
    starEl.transform='translate3d('+ox+'px,'+oy+'px,0) scale('+b+') rotate('+(bank*original)+'rad)'
    Object.assign(v,{frame,primary,near:{...sun,color:[1,.59,.31]},
      flare:[flareX,flareY,flare],power:power*(1-final),vx:mix(x,centerX,cross),vy:mix(y,centerY,cross),
      advance:.02*T+1.61*push+.888*arc,turn:bank,time:T/duration,
      c:{type:'opening',opening:true,swap:false,sign:1,duration},arrive:final,depart:0})
  }
  function draw(v,bodies,now,w,h,px,g,engine){
    if(!running)return
    if(!v.primary||v.primary.i!==0){end(false);return}
    // Keep the main camera and planets moving if the browser composites
    // full-viewport sky layers too slowly. Decide behind the initial frame.
    if(born===null&&!simpleSky&&html.classList.contains('preflight')){
      if(now-lastTick>105)slow++
      if(!ticks&&now-since>1700||slow>=3&&now-since>1750&&ticks>=2){
        simpleSky=true
        html.classList.add('quietStars')
      }
      lastTick=now
    }
    if(!ready&&loaded()){
      ready=true
      engine.startDisc?.(images)
    }
    if(born===null&&(ready||now-since>650)){
      const waiting=html.classList.contains('preflight')
      if(!waiting||++ticks>=4){
        born=now
        html.classList.remove('preflight')
        if(enabled)sound(true)
      }
    }
    const elapsed=born===null?0:max(0,(now-born)/1000)
    // Avoid a visible jump after a dropped frame. Constrain the total drift
    // and keep the opt-in score on its real-time clock.
    if(!enabled&&elapsed-t>.083&&slack<.68){
      const dt=min(.68-slack,elapsed-t-.083)
      born+=dt*1000;slack+=dt
    }
    t=born===null?0:max(0,(now-born)/1000)
    if(t>=duration){
      end()
      return
    }
    interfaceAt(t,h>w)
    // Pre-composite the Earth, route overlay and instrument behind the
    // still frame while the GPU driver builds its first render pipelines.
    const prime=engine.gpuEffects&&born===null&&ticks<=2&&html.classList.contains('preflight')
    move(v,bodies,prime?10.67:t,w,h,g,px,engine)
    if(prime)v.time=0
  }
  return {connect,draw,end,sound,get active(){return running},get elapsed(){return t},duration}
}

// A tilted emitting disc and two layers of obscuring dust. Foreground stars
// use their own spatial coordinates, so they cross the lens at different speeds.
function stellarDisc(gl,images){
  const p=gl.createProgram()
  const header=`#version 300 es
    precision highp float;
    precision highp int;
    uniform sampler2D diskMap,cloudMap;
    uniform vec4 optics,cam,axis,eye;
  `
  function stage(type,source){
    const s=gl.createShader(type)
    gl.shaderSource(s,header+source)
    gl.compileShader(s)
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(p,s)
    gl.deleteShader(s)
  }
  stage(gl.VERTEX_SHADER,`
    flat out float star;
    flat out vec4 color;
    out vec2 q;
    float rand(inout uint s){
      s=s*1664525u+1013904223u;
      uint x=s;
      x=(x^(x>>16u))*0x7feb352du;
      x=(x^(x>>15u))*0x846ca68bu;
      return float(x^(x>>16u))/4294967296.;
    }
    void main(){
      q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)-1.;
      star=0.;color=vec4(0.);
      if(gl_InstanceID==0){gl_Position=vec4(q,0.,1.);return;}
      uint id=uint(gl_InstanceID);
      uint s=id*67319u+7222u;
      float a=rand(s)*6.283185;
      float r=pow(rand(s),.686)*1.027;
      float m=rand(s);
      vec2 plane=r*vec2(cos(a),sin(a));
      float height=(rand(s)+rand(s)+rand(s)-1.5)*(.016+.064*pow(rand(s),3.));
      bool field=id<2300u;
      if(field){
        plane*=1.75;
        height=(rand(s)+rand(s)-.74)*.83;
      }
      vec2 delta=plane-eye.xy;
      vec2 film=vec2(delta.x,delta.y*axis.z-height*axis.w);
      float z=cam.z-delta.y*axis.w-height*axis.z;
      if(z<.034){gl_Position=vec4(2.,2.,0.,1.);return;}
      vec2 off=mat2(axis.x,axis.y,-axis.y,axis.x)*film*cam.w/z;
      vec2 pixel=cam.xy+off;
      if(any(greaterThan(abs(pixel-optics.xy*.5),optics.xy*.56+20.))){gl_Position=vec4(2.,2.,0.,1.);return;}
      vec3 surface=textureLod(diskMap,plane/2.26+.5,1.).rgb;
      float strength=field?.94:clamp(2.52*surface.b-.013,.0,.79);
      float falloff=smoothstep(.048,.357,z);
      float d=clamp(cam.w/z/max(optics.x,optics.y),.2,6.);
      float weight=pow(m,9.);
      float size=clamp(optics.z/916.,.73,1.68)*(.65+1.55*weight)*(.65+.55*sqrt(d));
      float rays=step(.984,m)*step(.09,strength);
      if(field)size*=1.43;
      star=1.+rays;
      float twinkle=.88+.12*sin(eye.z*(.94+1.1*r)+a*30.);
      vec3 hue=mix(vec3(.337,.612,1.),vec3(1.,.921,.827),pow(rand(s),1.2));
      if((id%6u)==1u)hue=vec3(.99,.68,.35);
      color=vec4(hue*(.28+.95*weight)*strength*twinkle*falloff*optics.w,weight);
      vec2 width=vec2(size)*(1.+rays*7.3);
      pixel+=width*q;
      gl_Position=vec4((pixel/optics.xy*2.-1.)*vec2(1.,-1.),0.,1.);
    }`)
  stage(gl.FRAGMENT_SHADER,`
    flat in float star;
    flat in vec4 color;
    in vec2 q;
    out vec4 frag;
    vec3 rayDisc(vec2 ray,float h){
      float denom=axis.z+axis.w*ray.y;
      float y=(ray.y*cam.z+h*(axis.w-axis.z*ray.y))/max(denom,.0001);
      float z=cam.z-y*axis.w-h*axis.z;
      return vec3((vec2(ray.x*z,y)+eye.xy)/2.26+.5,min(z,denom));
    }
    float gauss(float d,float b){return exp(-b*d*d);}
    void main(){
      if(star>.5){
        float strength;
        if(star>1.5){
          vec2 u=abs(q);
          float point=length(q);
          strength=1.2*exp(-230.*point*point)+.23*exp(-4.5*point-2.3*point*point);
          strength+=.327*exp(-79.*min(u.x,u.y)-4.65*max(u.x,u.y));
        }else strength=.91*exp(-4.1*dot(q,q));
        frag=vec4(color.rgb*strength,0.);
        return;
      }
      vec2 pixel=vec2(gl_FragCoord.x,optics.y-gl_FragCoord.y);
      vec2 plane=(pixel-cam.xy)/cam.w;
      vec2 ray=mat2(axis.x,-axis.y,axis.y,axis.x)*plane;
      vec3 disc=rayDisc(ray,0.);
      vec3 front=rayDisc(ray,.018);
      vec3 back=rayDisc(ray,-.049);
      vec3 flare=rayDisc(ray,.032);
      float solid=smoothstep(.0,.13,disc.z);
      vec2 uv=disc.xy;
      float r=length(uv-.5)*2.26;
      vec3 grain=texture(diskMap,uv).rgb;
      vec3 low=texture(diskMap,back.xy,1.25).rgb;
      vec3 clouds=texture(diskMap,flare.xy,2.8).rgb;
      float absorb=texture(cloudMap,front.xy).r;
      float shadow=texture(cloudMap,flare.xy).r;
      vec3 textureColor=grain*vec3(.89,1.,1.19)+low*vec3(.255,.20,.248)+clouds*vec3(.135,.18,.31);

      textureColor+=vec3(.037,.162,.41)*max(0.,grain.b-grain.r*.7);
      vec2 center=(eye.xy*vec2(1.,axis.z))/(cam.z+axis.w*eye.y);
      vec2 offset=(ray+center)*(cam.z+axis.w*eye.y);
      float f=length(offset*vec2(1.,1.28));
      vec3 glow=vec3(1.,.606,.275)*(.48*gauss(f,218.)+.265*exp(-4.84*f));
      glow+=vec3(.552,.425,.34)*gauss(f,1140.);
      glow+=vec3(.035,.098,.19)*exp(-2.3*f);
      textureColor+=glow;
      textureColor*=exp(-vec3(.637,1.03,1.68)*(absorb+.68*shadow));
      textureColor+=vec3(.14,.049,.022)*absorb*(1.-shadow);
      textureColor+=.119*clouds.b*vec3(.58,.71,1.);
      vec3 tone=mix(vec3(1.),vec3(1.138,.849,.643),exp(-9.7*f));
      vec3 col=textureColor*tone*solid;
      col=col*(1.09+col*.071)/(1.+col*.925);
      col+=vec3(.17,.111,.059)*exp(-27.*f);
      col+=vec3(.18,.238,.39)*exp(-1280.*f*f);
      col+=vec3(.03,.045,.115)*exp(-6.31*abs(offset.y))*exp(-2.3*abs(offset.x));
      vec2 distanceToCore=(pixel-cam.xy)+mat2(axis.x,axis.y,-axis.y,axis.x)*center*cam.w;
      vec2 dist=distanceToCore*(cam.z+axis.w*eye.y)/cam.w;
      col+=vec3(1.,.803,.49)*.574*exp(-224.*length(dist));
      col+=vec3(.475,.67,1.)*.141*exp(-189.*abs(dist.y)-6.67*abs(dist.x));
      col+=vec3(1.,.79,.536)*.241*exp(-804.*abs(dist.y)-4.8*abs(dist.x));
      vec2 edge=pixel/optics.xy-.5;
      col*=1.-.56*smoothstep(.24,.74,length(edge));
      frag=vec4(col*optics.w,0.);
    }`)
  gl.linkProgram(p)
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
  gl.useProgram(p)
  const u={}
  for(const k of ['optics','cam','axis','eye'])u[k]=gl.getUniformLocation(p,k)
  for(let i=0;i<2;i++){
    const unit=3+i
    gl.activeTexture(gl.TEXTURE0+unit)
    const image=images[i],texture=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.uniform1i(gl.getUniformLocation(p,i?'cloudMap':'diskMap'),unit)
  }
  return q=>{
    gl.useProgram(p)
    gl.uniform4f(u.optics,q.W,q.H,Math.min(q.W,q.H),q.opacity)
    gl.uniform4f(u.cam,q.x,q.y,q.D,q.optical)
    gl.uniform4f(u.axis,q.ca,q.sa,q.height,q.depth)
    gl.uniform4f(u.eye,q.tx,q.ty,q.T,0)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.min(46500,18500+Math.floor(q.W*q.H/68)))
  }
}
