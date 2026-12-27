// All positions, including the saved view used when reversing a shot, are
// in drawing-buffer pixels. The rest of the site retains its own CSS layout.
function createFlight(){
  const get=id=>document.getElementById(id),body=document.body
  const {sin,cos,pow,sqrt,PI,min,max,hypot,abs,atan2}=Math
  const tau=PI*2,mix=(a,b,t)=>a+(b-a)*t,sat=t=>min(1,max(0,t))
  function ramp(a,b,t){t=sat((t-a)/(b-a));return t*t*(3-2*t)}
  function ease(t){t=sat(t);return t*t*t*(10+t*(6*t-15))}
  const bell=(x,at,width)=>Math.exp(-((x-at)**2)/(width*width))
  const arc=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
  function light(a,b,t){
    const v=a.map((c,j)=>mix(c,b[j],t)),d=hypot(...v)||1
    return v.map(c=>c/d)
  }
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const overlay=get('flightFX'),fx=overlay.getContext('2d'),sound=get('sound')
  const sky=get('sky'),stars=get('stars'),journey=get('journey')
  let seed=65473
  function random(){return ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
  const field=Array.from({length:1370},(_,j)=>{
    const mass=random()**4,a=random()*tau,d=.095+random()**.57*1.55
    return {x:cos(a)*d,y:sin(a)*d,z:random()*3.1+.06,mass,group:j%5}
  })
  let shot=null,last=null,commit=null,W,H,S,px,enabled=false,context,decoded,voice,simple=false,nativeLens=false
  // A local sound file. No network or audio context until the visitor opts in.
  function silence(){
    if(!voice)return
    const {amp,source}=voice,t=context.currentTime
    amp.gain.cancelScheduledValues(t);amp.gain.setTargetAtTime(0,t,.03)
    source.stop(t+.18);voice=null
  }
  function play(duration,sign,level=1){
    if(!enabled||!decoded||document.hidden||context.state!=='running')return
    silence()
    const source=context.createBufferSource(),amp=context.createGain(),now=context.currentTime
    const rate=min(1.56,max(.8,1.76/duration)),len=decoded.duration/rate
    source.buffer=decoded;source.playbackRate.value=rate;source.connect(amp)
    amp.gain.value=.62*level
    if(context.createStereoPanner){
      const pan=context.createStereoPanner()
      pan.pan.setValueAtTime(-.48*sign,now);pan.pan.linearRampToValueAtTime(.48*sign,now+len*.85)
      amp.connect(pan);pan.connect(context.destination)
    }else amp.connect(context.destination)
    source.start(now)
    voice={amp,source};source.onended=()=>{if(voice?.source===source)voice=null}
  }
  function toggle(v){
    enabled=v
    sound.setAttribute('aria-pressed',String(v))
    sound.setAttribute('aria-label',sound.title=v?'关闭飞行音效':'开启飞行音效')
    overture.sound(v,context)
    if(!v)silence()
  }
  sound.onclick=async()=>{
    if(enabled){toggle(false);return}
    try{
      context??=new (window.AudioContext||window.webkitAudioContext)()
      toggle(true)
      await context.resume()
      if(!decoded){
        const binary=atob(window.flightAudio)
        decoded=await context.decodeAudioData(Uint8Array.from(binary,c=>c.charCodeAt(0)).buffer)
      }
      if(!shot&&!overture.active&&!document.documentElement.classList.contains('preflight'))play(1.19,1,.46)
    }catch{toggle(false);sound.title='浏览器不支持音效';sound.disabled=true}
  }
  if(!(window.AudioContext||window.webkitAudioContext)||!window.flightAudio)sound.hidden=true
  get('score').hidden=sound.hidden
  get('score').onclick=()=>sound.click()
  function flush(){if(commit){const f=commit;commit=null;f()}}
  function swap(fn){if(shot?.swap&&!shot.quick)commit=fn;else fn()}
  function clear(){
    flush()
    if(!shot)return
    if(shot.ghost){journey.hidden=true;journey.inert=false}
    if(shot.returning)get('detail').inert=false
    shot=null
    delete body.dataset.shot
    overlay.hidden=true
    delete body.dataset.occluded
  }
  function skip(){silence();clear()}
  function resize(){
    if(!shot)return
    // A reflow supplies a new projection. Don't stretch the old camera path.
    if(W!==overlay.width||H!==overlay.height)skip()
  }
  function launch(type,id,sign=1,auto=false){
    const prev=shot
    const busy=!!prev
    const mid=busy&&shot.t>.13&&shot.t<.73
    clear()
    if(!type||reduced.matches||!last||document.hidden){silence();return}
    const atlas=type==='atlas'||type==='resume'
    const map=atlas||type==='mapIn'||type==='mapOut'
    const swap=type==='cross'||type==='switch'
    const returning=type==='return'||type==='mapOut'||type==='atlas'
    const from=map&&!returning?last.frame.find(o=>o.id===id):last.primary
    if(swap&&prev?.type===type&&prev.t<.57&&prev.t>.001){
      // Retarget while the camera is already travelling. Keep the near limb.
      const now=performance.now(),duration=min(1.23,prev.duration)
      shot={...prev,duration,start:now-prev.t*duration*1000,quick:true,id}
      overlay.hidden=nativeLens;body.dataset.shot=type
      compose(shot,prev.t)
      return
    }
    if(!from||(!swap&&from.id!==id)||from.r<.2)return
    const quick=busy&&(mid||swap)
    if(swap&&from.id===id&&!busy)return
    let duration=auto?2.48:swap?(type==='cross'?1.69:1.46):map?(returning?.93:1.56):returning?.87:1.36
    if(atlas)duration=1.16
    if(quick)duration=swap?.91:.7
    const ghost=type==='land'&&!journey.hidden
    shot={type,id,from,old:last.frame,sign,auto,swap,returning,map,atlas,quick,duration,t:0,ghost,start:performance.now(),sky:last.sky}
    if(ghost)journey.inert=true
    if(returning&&!atlas)get('detail').inert=true
    body.dataset.shot=type
    overlay.hidden=nativeLens
    if(overlay.width!==W||overlay.height!==H){overlay.width=W;overlay.height=H}
    if(!quick)play(duration,sign,returning?.46:swap?1:.77)
    else silence()
    compose(shot,0)
  }
  // Transitions follow the same clock as the projection, even on slow GPUs.
  function compose(c,t){
    const departing=1-ramp(0,.143,t),arriving=ramp(c.quick?.49:c.swap?.60:c.returning?.42:c.map?.685:.623,.957,t)
    const visibility=(c.swap?departing:0)+arriving
    const concealed=visibility<.35
    if(concealed&&!body.hasAttribute('data-occluded'))body.dataset.occluded=''
    if(!concealed&&body.hasAttribute('data-occluded'))delete body.dataset.occluded
    if(c.map&&c.returning)body.style.setProperty('--labels',ramp(.80,.99,t).toFixed(4))
    body.style.setProperty('--fade',visibility.toFixed(4))
    body.style.setProperty('--enter',arriving.toFixed(4))
    body.style.setProperty('--leave',departing.toFixed(4))
    body.style.setProperty('--edge',(1-ramp(.005,.205,t)*(1-ramp(.632,.95,t))).toFixed(4))
    body.style.setProperty('--slide',((1-visibility)*(t<.145?-1:1)*c.sign).toFixed(4))
    if(t>=.145)flush()
  }
  // Passing A at a tangent. Its apparent radius is f * R / distance.
  // Keep its centre moving down and away while B rises clear of the limb.
  function transfer(c,B,t){
    const A=c.from,dir=c.sign,portrait=H>W
    const track=[.04,-.042,.028,-.032,.053,.008,-.055,.017,-.036][B.i]||0
    const vx=W*(portrait?.5:.502+.048*dir),vy=H*((portrait?.454:.465)+track)
    const skew=sin((B.i+1)*.84)*.11
    const run=ease(t/.73),bank=ramp(0,.498,t),exit=ramp(.306,.716,t)
    const size=max(.12*S,min(A.r,.61*S))
    const da=1-.90*run
    const r=size/da+(A.r-size)*(1-bank)
    const sweep=exit*(.57*W+1.37*r)*(A.ring?1.26:1)
    const a={...A,r,
      x:mix(A.x,vx,bank)-dir*(bank*r*(.78+skew)+sweep*.84),
      y:mix(A.y,vy,bank)+bank*(r*(.69-skew)+S*.045)+sweep*.37,
      spin:A.spin+dir*(run*.86+bank*.14),tilt:A.tilt-dir*.199*bank,
      pole:mix(A.pole,A.ring?.209:.19,bank),
      light:light(A.light,[dir*.58,.74,-.28],ramp(-.001,.338,t)),opacity:1}
    // The destination's apparent motion changes from a sideways slew to
    // a forward dolly. The two bodies stay opaque and occlude one another.
    const pan=ramp(.022,.62,t),settle=ease((t-.45)/.55)
    const scale=1/(1+pow(1-ramp(.08,.99,t),1.77)*(B.ring?4.48:4.23))
    const aimX=vx+dir*W*(portrait?.356:.322)*(1-pan)
    const aimY=vy-H*(portrait?.165:.17)*(1-pan)
    const b={...B,x:mix(aimX,B.x,settle),y:mix(aimY,B.y,settle)+S*.037*sin(PI*settle),
      r:B.r*scale,spin:B.spin-dir*.884*(1-ramp(.12,1,t)),
      tilt:B.tilt+dir*.226*(1-settle),pole:B.pole-(B.ring?.15:.24)*(1-settle),
      light:light([-.61,.49,-.52],B.light,ramp(.375,.965,t)),opacity:ramp(.048,.215,t)}
    const power=ramp(.02,.39,t)*(1-ramp(.505,.92,t))
    const front=a.x+(a.r*.709)*dir,high=a.y-a.r*.703
    return {frame:t<.625?[b,a]:[b],primary:b,near:a,
      flare:[front,high,ramp(.11,.32,t)*(1-ramp(.335,.55,t))],
      power,vx:b.x,vy:b.y,turn:dir*(.109+skew*.49)*sin(PI*t)**2,advance:1.78*ease(t),
      depart:1-ramp(.01,.24,t),arrive:ramp(.53,.96,t)}
  }
  // One continuous arc into low orbit. Re-project the same point on the
  // surface, restore the starting angle on return and move the horizon
  // vertically in a tall viewport so it passes above the incoming sheet.
  function approach(c,B,t,base){
    const A=c.from,dir=c.sign,portrait=H>W
    const u=ramp(0,1,t),k=c.map?.565:.453
    const peak=t<k?ramp(0,k,t):1-ramp(k,1,t)
    const closeness=peak*(c.returning?.115:c.quick?.46:1)
    const sweep=t<k?ramp(0,k,t):1-ramp(k,.997,t)
    let f=mix(A.r,B.r,u)
    const radius=max(A.r,B.r,S*(B.ring?.713:1.046))
    const x=mix(A.x,B.x,u),y=mix(A.y,B.y,u)
    const r=mix(f,radius,closeness)
    const o={...B,opacity:1,
      r,x:mix(x,W*((portrait?.645:.584)+(.49-u)*.26),closeness),
      y:mix(y,r*(B.ring?.871:.932)+H*(portrait?.27:B.ring?.229:.226),closeness),
      spin:arc(A.spin,B.spin,u)-.156*sweep*(c.returning?-.32:1),
      pole:mix(A.pole,B.pole,u)+.144*closeness,
      tilt:mix(A.tilt,B.tilt,u)-.15*closeness,
      light:light(light(A.light,B.light,u),[-.42,.74,-.34],closeness*.87)}
    if(A.shadow&&t<.32)o.shadow=[...A.shadow.slice(0,3),A.shadow[3]*(1-ramp(0,.32,t))]
    const frame=[]
    if(c.atlas){
      const zoom=ramp(0,1,t),lift=sin(PI*zoom)
      o.r=Math.exp(mix(Math.log(A.r),Math.log(B.r),zoom))
      o.x=x-W*.067*lift;o.y=y+H*.08*lift
      o.light=light(A.light,B.light,zoom)
      o.spin=arc(A.spin,B.spin,zoom)
    }
    if(c.map){
      const map=c.returning?base:c.old,center=c.returning?B:A
      const progress=c.returning?1-t:t
      const factor=c.atlas?o.r/center.r:1+6.23*ramp(0,.645,progress)
      for(const p of map){
        if(p.id===center.id||p.child)continue
        const a=1-ramp(.04,c.atlas?.765:.43,progress)
        if(a>0)frame.push({...p,x:o.x+(p.x-center.x)*factor,y:o.y+(p.y-center.y)*factor,
          r:p.r*factor,opacity:p.opacity*a})
      }
    }
    frame.push(o)
    const a=-2.317+.486*ramp(.0,.74,t)
    const power=(c.atlas?.10:c.returning?.18:.89)*ramp(.03,k,t)*(1-ramp(k,.85,t))
    return {frame,primary:o,near:o,
      flare:[o.x+r*cos(a),o.y+r*sin(a),power],power,
      vx:o.x+r*cos(a)*.8,vy:o.y+r*sin(a)*.87,turn:-.069*sweep,advance:.93*u,
      depart:1-ramp(0,.215,t),arrive:ramp(.6,1,t)}
  }
  // A thin band of fragments between three of the destinations.
  // Placed in 3D, sorted back to front and lit from the destination.
  const belt=Array.from({length:49},(_,i)=>{
    const x=(.114+.482*random())*(i%2?1:-1)
    return {x,y:(random()+random()-1)*.18,z:.87+.875*random(),r:.003+.028*random()**3,spin:tau*random(),pole:tau*random()}
  }).sort((a,b)=>b.z-a.z)
  function fragments(v,texture){
    if(!v.c?.swap||v.c.quick||simple||!texture)return
    const t=v.time,planet=v.primary,key=planet.i
    if(key!==2&&key!==6&&key!==7)return
    const amount=ramp(.337,.497,t)*(1-ramp(.62,.805,t))
    if(amount<.002)return
    const a=(key===6?.345:key===2?-.322:-.184)+v.turn
    const ca=cos(a),sa=sin(a),tint=planet.color
    const near=v.frame.includes(v.near)?v.frame.pop():null
    for(const q of belt){
      const z=q.z-v.advance
      if(z<.072)continue
      const k=.84*S/z
      const dx=k*(q.x*ca-q.y*sa),dy=k*(q.y*ca+q.x*sa)
      const r=k*q.r,x=v.vx+dx,y=v.vy+dy
      if(r<1.05||x<-r||x>W+r||y<-r||y>H+r)continue
      const opacity=amount*ramp(planet.r+r*.8,planet.r*1.48+r,hypot(dx,dy))
      if(opacity<.008)continue
      v.frame.push({id:'shard',x,y,r,ring:0,child:true,image:texture,spin:q.spin+t*.91,
        tilt:q.pole+.764*t,pole:q.pole*.4-.73*t,opacity,color:tint,
        light:light([.47,.81,-.34],[dx>0?-.91:.91,-dy/S*.81,-.52],.84)})
    }
    if(near)v.frame.push(near)
  }
  // The moon follows its parent in camera space. Blend its shadow and the
  // position of the projected terminator instead of an abrupt reveal.
  function companion(frame,source,anchor,parent,amount){
    if(!parent||amount<=0||!anchor)return
    const original=source.find(v=>v.child&&v.id!=='shard')
    if(!original)return
    const scale=parent.r/anchor.r,angle=anchor.tilt-parent.tilt
    const dx=(original.x-anchor.x)*scale,dy=(original.y-anchor.y)*scale
    const moon={...original,x:parent.x+cos(angle)*dx-sin(angle)*dy,y:parent.y+sin(angle)*dx+cos(angle)*dy,
      r:original.r*scale,opacity:amount*original.opacity,light:parent.light}
    const index=frame.indexOf(parent)
    if(index<0)return
    frame.splice(index+(original.z>=0?1:0),0,moon)
    if(anchor.shadow)parent.shadow=[...anchor.shadow.slice(0,3),anchor.shadow[3]*amount]
  }
  function project(base,id,mode,time,w,h,ratio,backdrop){
    W=w;H=h;S=min(W,H);px=ratio
    resize()
    const target=base.find(o=>o.id===id&&!o.child)
    let state={primary:target,frame:base,sky:backdrop,arrive:1,power:0}
    if(shot){
      const c=shot,t=c.t=sat((time-c.start)/(1000*c.duration))
      const B=base.find(o=>o.id===c.id&&!o.child)
      if(!B||t>=1||reduced.matches)clear()
      else{
        compose(c,t)
        state=c.swap?transfer(c,B,t):approach(c,B,t,base)
        const b=state.primary
        if(!c.map||c.atlas){
          companion(state.frame,c.old,c.from,state.near,state.depart)
          companion(state.frame,base,B,b,state.arrive)
        }
        state.sky=c.sky.map((v,j)=>mix(v,backdrop[j],ramp(0,1,t)))
        state.sky[0]+=(c.swap?-c.sign:1)*sin(PI*t)**2*(c.swap?58:14)
        state.sky[1]+=sin(PI*t)**2*(c.swap?19:-27)
        state.sky[2]+=sin(PI*t)**2*(c.swap?.28:.17)
        state.sky[3]+=sin(PI*t)**2*(c.swap?.21:.3)
        state.time=t
        state.c=c
      }
    }
    state.mode=mode
    last=state
    const [x,y,skyScale,starScale]=state.sky
    const roll=(state.turn||0)*.82
    sky.style.transform='translate3d('+x*.59+'px,'+y*.61+'px,0) scale('+skyScale+') rotate('+roll+'rad)'
    stars.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+starScale+') rotate('+roll*1.6+'rad)'
    return state
  }
  function halo(g,x,y,r,tint,strength,squash=1){
    if(strength<.002||r<.1)return
    g.save();g.translate(x,y);g.scale(1,squash)
    const fill=g.createRadialGradient(0,0,0,0,0,r)
    fill.addColorStop(0,tint);fill.addColorStop(.085,tint+'b7');fill.addColorStop(.23,tint+'57')
    fill.addColorStop(.59,tint+'0e');fill.addColorStop(1,tint+'00')
    g.fillStyle=fill;g.globalAlpha=min(1,strength);g.fillRect(-r,-r,2*r,2*r)
    g.restore()
  }
  // Project stars twice, at the beginning and end of a short shutter.
  // The trails rotate with the banking camera. Distant stars barely move.
  function dust(g,v){
    const {vx:X,vy:Y,turn,advance,power:p,c}=v
    if(p<.004)return
    g.save();g.setTransform(1,0,0,1,0,0)
    g.globalCompositeOperation='lighter'
    const t=v.time,heat=p**1.5
    const focal=S*.99
    const span=sqrt(W/H),dx=cos(turn),dy=sin(turn),hand=c.swap?c.sign:-.25
    const motion=c.swap?1:-1
    const source=v.primary.color.map(ch=>Math.round(ch*255).toString(16).padStart(2,'0')).join('')
    const glow='#'+source
    if(c.swap){
      halo(g,X,Y,S*.592,glow,p*.30)
      g.save();g.translate(X,Y);g.rotate(-.275+turn)
      halo(g,0,0,W*.682,glow,p*.18,.094)
      halo(g,0,0,W*.246,'#89bcff',p*.26,.017)
      g.restore()
    }
    const velocity=(c.swap?.097:.048)*heat+.0041
    const scale=px*min(1.46,max(.72,S/px/800))
    const color=['#95baff','#c9e5ff','#ecf4ff','#ffda98','#b4d9ff']
    const count=simple?(v.c.opening?245:485):min(field.length,Math.round(855+W*H/1650))
    for(let i=0;i<count;i++){
      const q=field[i],depth=q.z-advance
      if(depth<.055)continue
      const n=focal/depth
      const x=(q.x*span-hand*(advance-.9)*.155),y=q.y/span+.117*sin(advance*1.55)
      const rx=(x*dx-y*dy)*n,ry=(y*dx+x*dy)*n
      const sx=X+rx,sy=Y+ry
      if(sx<-S*.36||sx>W+S*.36||sy<-S*.36||sy>H+S*.36)continue
      const m=velocity/(depth+velocity)
      const blur=1+min(1.9,.1/depth)
      const tailx=rx*m+ry*turn*.093-hand*velocity*.11*n
      const taily=ry*m-rx*turn*.093+.03*motion*velocity*n
      const size=scale*(.71+1.06*q.mass)*blur
      g.globalAlpha=sat((.48+.64*q.mass)*p*(1-ramp(1.3,2.95,depth)))
      g.lineWidth=size
      g.strokeStyle=color[q.group]
      if(!simple&&(abs(tailx)+abs(taily))>13*px&&q.mass>.042){
        const streak=g.createLinearGradient(sx-tailx,sy-taily,sx,sy)
        streak.addColorStop(0,color[q.group]+'00')
        streak.addColorStop(.64,color[q.group]+'87')
        streak.addColorStop(1,color[q.group])
        g.strokeStyle=streak
      }
      g.beginPath();g.moveTo(sx-tailx,sy-taily);g.lineTo(sx,sy);g.stroke()
      if(!simple&&q.mass>.87&&depth<.92){
        halo(g,sx,sy,size*5.8,color[q.group],p*.37)
      }
    }
    g.restore()
  }
  function optics(v){
    if(!v.c)return
    fx.clearRect(0,0,W,H)
    const {power:p,c,primary:b}=v
    const [x,y,k]=v.flare
    const d=max(W,H)
    const grad=fx.createRadialGradient(W*.5,H*.46,.265*S,W*.5,H*.46,hypot(W,H)*.54)
    grad.addColorStop(0,'#00030a00');grad.addColorStop(.63,'#00030a48');grad.addColorStop(1,'#01040de0')
    fx.globalAlpha=p;fx.fillStyle=grad;fx.fillRect(0,0,W,H)
    fx.globalAlpha=1;fx.globalCompositeOperation='lighter'
    if(k>.003&&x>-.3*W&&x<1.3*W&&y>-.2*H&&y<1.12*H){
      const rgb=v.near.color.map(ch=>Math.round(ch*255).toString(16).padStart(2,'0')).join('')
      halo(fx,x,y,S*.86,'#'+rgb,k*.37)
      halo(fx,x,y,S*.37,'#709bff',k*.47)
      halo(fx,x,y,S*.143,'#ffbb73',k*.692)
      halo(fx,x,y,S*.068,'#fff6de',k*.904)
      halo(fx,x,y,S*.034,'#fffff4',k)
      halo(fx,x,y,d*.681,'#93c7ff',k*.86,.012)
      halo(fx,x,y,d*.463,'#ffedd6',k,.0032)
      for(const [offset,sz,hue,amp] of [[1.33,.032,'#72c1ff',.13],[1.59,.19,'#ff8858',.09],[1.83,.078,'#7193ff',.14]]){
        halo(fx,mix(x,W*.5,offset),mix(y,H*.5,offset),sz*S,hue,k*amp)
      }
    }
    if(c.swap){
      const h=bell(v.time,.71,.118)
      const x=b.x-.755*b.r,y=b.y-.656*b.r
      halo(fx,x,y,b.r*.76,'#aadaff',h*.53)
      halo(fx,x,y,b.r*.163,'#fff6e2',h*.93)
      halo(fx,x,y,S*.42,'#a9caff',h*.45,.012)
    }
    fx.globalCompositeOperation='source-over'
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){silence();if(shot)shot.start=-1e6}
  })
  reduced.addEventListener?.('change',()=>{if(reduced.matches)skip()})
  function setup(w,h,low,native){
    nativeLens=!!native
    if(overlay.width!==w||overlay.height!==h){
      skip()
      overlay.width=w;overlay.height=h
    }
    simple=low
  }
  return {project,launch,swap,dust,optics,skip,resize:setup,fragments,get active(){return !!shot},get current(){return last},get type(){return shot?.type}}
}
