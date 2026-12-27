function createOrrery(onSelect){
  const get=id=>document.getElementById(id), sky=get('sky'), stars=get('stars'), tracks=get('orbits')
  const world=get('world'),sun=get('sun'),card=get('observatory'),inspect=get('inspect')
  const {sin,cos,min,max,abs,PI,hypot,exp}=Math,rad=PI/180,wrap=2*PI
  const clamp=(a,x,b)=>max(a,min(x,b)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t)
  const unit=(x,y,z)=>{const d=hypot(x,y,z)||1;return [x/d,y/d,z/d]}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let screen=get('glScene'),engine,glOn=false
  function software(){
    const c=screen.cloneNode(false)
    screen.replaceWith(c);screen=c;glOn=false
    engine=softwareOrrery(c)
    document.documentElement.dataset.renderer='cpu'
  }
  try{
    engine=webglOrrery(screen)
    glOn=true
    document.documentElement.dataset.renderer='webgl2'
    screen.addEventListener('webglcontextlost',ev=>{ev.preventDefault();software();resize()},{once:true})
  }catch(err){software()}
  let seed=284
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const portraitOrbit=[[482,292],[482,85],[616,325],[482,21],[616,177],[352,220],[616,118],[616,265]]
  const landscape=[[353,219,133],[238,7,78],[497,265,94],[500,321,132],[451,55,105],[353,127,97],[596,19,93],[596,183,82]]
  const tilts=[.265,-.31,-.22,.4,-.31,.4,.51,.22,.04],poles=[.393,.32,.18,.32,.26,.32,.26,.22,.08]
  let studio=false,wide=0,prior=null,previousFrame=null,listing=false,focus=-1,visible=-1,fly=0,switching=1,direction=1,last=0,loop=0,elapsed=0
  let W,H,cx,cy,S,base,tilt,mobile,portrait,short,ratio,footer,frame2d
  let yaw=0,pitch=0,zoom=1,goal=1,turn=0,velocity=0,playing=false,speed=1,hover=-1
  let mx=0,my=0,px=0,py=0,tx=0,ty=0,panX=0,panY=0
  let view={x:0,y:0,width:0,height:0},spinOn=!reduced.matches,rot=0,lean=0,velocity2=0,lens=1,lensAim=1,phase=-53
  let dirty=true,still=true,starsMoved=true
  const points=new Map()
  const bodies=[...projects,{id:'sun',accent:'#ffb447',name:'关于我'}].map((p,i)=>{
    let b=sun
    if(i<8){
      b=document.createElement('button')
      b.className='planet'
      b.setAttribute('aria-label',p.name+'，'+p.theme)
      b.innerHTML='<span class="caption"><strong>'+p.name+'</strong><small>'+p.theme+'</small></span>'
      get('planets').append(b)
    }
    b.style.setProperty('--color',p.accent)
    b.onclick=()=>onSelect(i===8?'about':p.id)
    const enter=()=>{if(!points.size){hover=i;wake()}}
    const leave=()=>{if(hover===i){hover=-1;wake()}}
    b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')enter()})
    b.addEventListener('pointerleave',leave)
    b.onfocus=()=>{if(b.matches(':focus-visible'))enter()}
    b.onblur=leave
    const body={id:p.id,p,i,b,cap:b.firstElementChild,tilt:tilts[i],pole:poles[i],ring:i===3?1:i===4?2:0,light:[0,1,0],
      color:p.accent.slice(1).match(/../g).map(v=>parseInt(v,16)/255),spin:0,image:null,hot:0,opacity:1,focus:0}
    function loadSurface(src,large){
      const tex=new Image()
      tex.decoding='async'
      tex.onload=()=>{
        if(large===true||!body.image||(large==='medium'&&!body.detailed))body.image=tex
        if(large===true){body.detailed=true;body.failures=0;body.retryAt=0}
        if(listing)document.dispatchEvent(new Event('worldtexture'))
        wake()
      }
      tex.onerror=()=>{
        if(large!==true)return
        body.requested=false
        body.failures=(body.failures||0)+1
        body.retryAt=performance.now()+(body.failures===1?4800:body.failures===2?24500:Infinity)
      }
      tex.src=src
    }
    body.refine=()=>{
      if(body.requested||body.detailed||performance.now()<(body.retryAt||0))return
      const src=window.localMaps?.[p.id]||(location.protocol!=='file:'?'maps/'+p.id+'.webp':null)
      if(src){body.requested=true;loadSurface(src,true)}
    }
    body.medium=()=>{if(window.smallMaps?.[p.id]&&!body.detailed)loadSurface(window.smallMaps[p.id],'medium')}
    if(window.smallMaps?.[p.id])loadSurface(window.smallMaps[p.id],false)
    else body.refine()
    return body
  })
  let earth=null,earthHi=false,requestEarth=false
  function earthMaps(high){
    if(high?earthHi:requestEarth)return
    if(high)earthHi=true;else requestEarth=true
    const load=name=>new Promise((resolve,reject)=>{
      const im=new Image()
      im.decoding='async'
      im.onload=()=>resolve(im);im.onerror=reject
      let key=name+(high?'':'-lo')
      im.src=window.localStudio?.[key]||'studio/'+key+'.webp'
    })
    Promise.all(['day','night','weather'].map(load)).then(([day,night,weather])=>{
      if(!earth||high)earth={day,night,weather}
      if(listing)document.dispatchEvent(new Event('worldtexture'))
      wake()
      if(!high&&!(navigator.connection?.saveData))earthMaps(true)
    }).catch(()=>{if(!high)earthMaps(true);else earthHi=false})
  }
  earthMaps(false)
  let opening=null,coverFrame=null
  function cover(items,clock,px,py){
    if(!listing)return
    const frame=items.map(o=>{
      const b=bodies[o.child?(o.terrestrial?0:7):o.i]
      if(!o.child&&o.i!==0)b.refine()
      return {...o,x:o.x*ratio,y:o.y*ratio,r:o.r*ratio,id:o.child&&!o.terrestrial?'moon':b.id,color:o.child?bodies[o.i].color:b.color,ring:b.ring,image:b.image,focus:1,earth:b.i===0?earth:null}
    })
    coverFrame=frame.findLast?.(o=>!o.child)||frame.filter(o=>!o.child).pop()
    if(starsMoved||Math.abs(px)+Math.abs(py)>.001){
      stars.style.transform='translate3d('+(px*13)+'px,'+(py*12)+'px,0)'
      sky.style.transform='translate3d('+(px*6)+'px,'+(py*5)+'px,0) scale(1.04)'
      starsMoved=false
    }
    frame2d.clearRect(0,0,W,H)
    for(const o of items)if(!o.child)glow(frame2d,o.x,o.y,o.r*(o.i===0?2.12:2.58),o.i===0?'#468dec':bodies[o.i].p.accent,(o.i===0?.35:.3)*o.opacity)
    try{engine.render(frame,glOn?clock:performance.now()/1000)}
    catch(error){if(!glOn)throw error;software();resize();engine.render(frame,performance.now()/1000)}
  }
  function lightPoint(g,x,y,a,r,c){
    const grad=g.createRadialGradient(x,y,0,x,y,r*8)
    grad.addColorStop(0,c+'cc');grad.addColorStop(.13,c+'44');grad.addColorStop(.48,c+'0a');grad.addColorStop(1,c+'00')
    g.globalAlpha=a;g.fillStyle=grad;g.fillRect(x-r*8,y-r*8,r*16,r*16)
    g.fillStyle=c;g.beginPath()
    for(let j=0;j<8;j++){
      const size=j%2?r*.58:r*(j%4?4:6)
      g.lineTo(x+cos(j*PI/4)*size,y+sin(j*PI/4)*size)
    }
    g.fill();g.globalAlpha=1
  }
  const dust=Array.from({length:1240},()=>({t:rnd()*wrap,r:403+24*(rnd()+rnd()+rnd()-1.5),h:(rnd()+rnd()-1)*15,m:rnd(),s:rnd()**5}))
  const flares=Array.from({length:55},()=>({x:rnd(),y:rnd(),f:rnd()+.3}))
  function backing(c,w,h){
    c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)
    const g=c.getContext('2d');g.scale(ratio,ratio);return g
  }
  function fillSky(){
    const w=W+120,h=H+120
    const g=backing(stars,w,h)
    seed=723
    for(let j=0;j<w*h/128;j++){
      let x=rnd()*w,y=rnd()*h,k=rnd()**6,d=.28+k*.98
      if(j%2===0)y=h*(.63-.49*(x/w-.5)+(rnd()+rnd()+rnd()-1.5)*.31)
      if(rnd()>.994)lightPoint(g,x,y,.45+k*.49,.68+k*1.3,'#dadaff')
      else{
        g.globalAlpha=.22+k*.48
        g.fillStyle=['#e3deff','#c7dbff','#ffdaab','#fff','#b5c9ff'][Math.floor(rnd()*5)]
        g.fillRect(x,y,d,d)
      }
    }
    g.globalAlpha=1
  }
  function measure(){
    if(!get('detail').open)return
    const r=card.getBoundingClientRect()
    if(studio){const compact=matchMedia('(max-width:800px) and (orientation:portrait)').matches
      if(compact===view.mobile&&view.width&&view.height)return
    }
    const dockMode=matchMedia('(max-width:800px) and (orientation:portrait)').matches
    view={x:r.x+r.width*.5,y:r.y+r.height*(dockMode?.478:.464),width:r.width,height:r.height,mobile:dockMode}
  }
  function resize(){
    W=innerWidth;H=innerHeight;mobile=W<=760;portrait=W/H<1.04;short=H<=560&&!portrait
    ratio=min(devicePixelRatio||1,glOn?2:1.4,Math.sqrt(4200000/(W*H)))
    const head=mobile?H<640?142:152:portrait?177:96
    footer=short?52:mobile?65:90
    if(portrait){
      cx=W*.5;cy=(H+head-footer-20)*.5
      S=clamp(.195,(H-head-footer-(H<640?51:85))/1232,W/820)
      base=-1.45;tilt=clamp(.38,(W*.5-51)/(S*616),.72)
    }else{
      cx=W*.518;cy=H*(short?.472:.48)
      S=min(W/1440,(H-(short?80:146))/671)
      base=-.195;tilt=clamp(.27,(H-(short?109:192))/(S*1370)-.045,.60)
    }
    screen.width=Math.round(W*ratio);screen.height=Math.round(H*ratio)
    frame2d=backing(tracks,W,H)
    fillSky()
    for(const b of bodies){
      if(b.i===8)continue
      b.cap.hidden=false
      b.half=b.cap.offsetWidth/2||63
      b.ch=b.cap.offsetHeight/2||15
    }
    measure();starsMoved=true;wake()
  }
  const camera=()=>{
    const a=base,ca=cos(a),sa=sin(a),e=clamp(.20,tilt+pitch,.95),depth=Math.sqrt(1-e*e)
    const distance=(portrait?5850:2340)/Math.sqrt(zoom)
    const ox=cx+panX,oy=cy+panY
    return (r,t,h=0)=>{
      const u=r*cos(t),b=r*sin(t),v=b*e-h*depth,z=b*depth+h*e
      const scale=distance/(distance-z)
      return {x:ox+(ca*u-sa*v)*S*zoom*scale,y:oy+(sa*u+ca*v)*S*zoom*scale,z,k:scale}
    }
  }
  function glow(g,x,y,r,color,intensity){
    if(r<=0)return
    g.globalAlpha=clamp(0,intensity,1)
    let gradient=g.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,color+'ee')
    gradient.addColorStop(.25,color+'88')
    gradient.addColorStop(.52,color+'27')
    gradient.addColorStop(1,color+'00')
    g.fillStyle=gradient;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=1
  }
  function routes(project,fade,scale,anchor){
    const g=frame2d
    g.save()
    if(anchor){g.translate(anchor.x,anchor.y);g.scale(scale,scale);g.translate(-anchor.x,-anchor.y)}
    for(const r of portrait?[225,352,482,616,760]:[238,353,451,500,596,744]){
      let obj=hover>=0&&hover<8?bodies[hover]:null
      const hot=obj&&r===obj.path
      const grad=g.createLinearGradient(0,cy-r*tilt*S*zoom,0,cy+r*tilt*S*zoom)
      grad.addColorStop(0,'#c7cdff32');grad.addColorStop(1,'#d2c9ff86')
      g.globalAlpha=fade*(r>700?.28:hot?.95:.74)
      g.strokeStyle=hot?obj.p.accent:grad
      g.lineWidth=hot?1.3:.8
      if(r===451&&!hot)g.setLineDash([2,5])
      g.beginPath()
      for(let j=0;j<=160;j++){
        const p=project(r,j/160*wrap)
        g.lineTo(p.x,p.y)
      }
      g.closePath();g.stroke();g.setLineDash([])
      for(let j=0;j<3;j++){
        const p=project(r,r*.17+yaw+turn+j*2.09)
        lightPoint(g,p.x,p.y,.8*fade,max(.58,min(S,1)*1.2)*p.k,'#e4deff')
      }
    }
    g.fillStyle='#dddffe'
    for(let j=0;j<dust.length;j++){
      const d=dust[j],q=project(d.r,d.t+turn*.82+yaw,d.h),size=(.55+2.15*d.s)*min(1.4,S*zoom)*q.k
      g.globalAlpha=(.15+.6*d.m)*fade
      g.fillRect(q.x,q.y,size,size*.78)
    }
    g.restore()
  }
  function positionLabels(){
    const boxes=[]
    for(const o of bodies){
      const {b,i,x,y,r}=o
      b.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)'
      b.style.setProperty('--size',(r*2).toFixed(2)+'px')
      b.style.zIndex=hover===i?105:Math.round(48+o.z*.066)
      b.classList.toggle('target',hover===i)
      if(i===8)continue
      let half=o.half,h=o.ch,dy=(o.ring?1.17:1)*r+h+(mobile?0:5),dx=r*1.12+half+5
      const candidates=[[0,dy],[0,-dy],[dx,0],[-dx,0],[dx,dy],[-dx,dy],[dx,-dy],[-dx,-dy]]
      const off=x<-r||x>W+r||y<-r||y>H+r
      let best=1e7,point
      for(let k=0;k<candidates.length;k++){
        const [a,b]=candidates[k]
        let xx=clamp(half+3,x+a,W-3-half),yy=y+b
        let penalty=max(0,abs(xx-x-a)-half*.4)*.2+k*.45
        if(yy<(short?43:(mobile?139:(xx<260?H*.16+163:80)))+h||yy>H-h-footer)penalty+=440
        for(const other of bodies){
          const dist=hypot(max(0,abs(other.x-xx)-half),max(0,abs(other.y-yy)-h))
          penalty+=max(0,other.r-dist)*9
        }
        for(const box of boxes)if(abs(box.x-xx)<box.half+half&&abs(box.y-yy)<h*2)penalty+=320
        if(penalty<best){best=penalty;point={x:xx,y:yy,half}}
        if(!penalty)break
      }
      o.cap.hidden=off
      if(!off){
        boxes.push(point)
        o.cap.style.left=point.x-x+r+'px';o.cap.style.top=point.y-y+r+'px'
      }
    }
  }
  // Pixel-space flight interpolates the camera target, keeping the surface in motion.
  function capFor(o){
    return min(view.height*(view.mobile?.298:.291),view.width*(o.ring?.205:.341))*lens
  }
  function draw(moving){
    const project=camera(),g=frame2d,u=ease(fly),fade=1-u
    const factor=portrait?min(W/680,H/1400):min(W/1440,H/888)
    const R=clamp(short?.46:mobile?.54:.64,factor,1.55)*zoom**.81
    const ox=cx+panX,oy=cy+panY
    if(moving||starsMoved){
      stars.style.transform='translate3d('+(px*17+sin(yaw)*28)+'px,'+(py*17+pitch*42)+'px,0) scale('+(1+.045*(zoom-1)+u*.23)+')'
      sky.style.transform='translate3d('+(px*9+sin(yaw)*9)+'px,'+(py*10+pitch*20)+'px,0) scale('+(1.03+.022*zoom+u*.4)+')'
      starsMoved=false
    }
    for(const o of bodies){
      const i=o.i
      let pos={x:ox,y:oy,k:1,z:0},size=(mobile?130:150)
      if(i!==8){
        const [r,t]=portrait?portraitOrbit[i]:landscape[i]
        o.path=r
        size=portrait?o.p.orbit[2]*1.025:landscape[i][2]
        const rate=(430/r)**1.5
        pos=project(r,t*rad+yaw+turn*rate)
      }
      Object.assign(o,pos)
      const near=pos.k**.94
      o.r=max(mobile&&W<365?17:19,size*R*.5*near)*(portrait&&H<640?.81:mobile&&W<365?.9:1)*(1+.075*o.hot)
    }
    if(moving&&focus===-1)positionLabels()
    if(zoom>1.5 && focus===-1)for(const o of bodies){
      if(o.r*ratio>90 && o.x>-o.r && o.x<W+o.r && o.y>-o.r && o.y<H+o.r)o.refine()
    }
    const target=bodies[visible]
    const travel=target?1+3.6*u:1
    const dx=target?(view.x-target.x)*u:0,dy=target?(view.y-target.y)*u:0
    const frame=[]
    const fullRedraw=moving||!still||dirty
    if(fullRedraw){
      g.clearRect(0,0,W,H)
      if(!opening&&fade>.025)routes(project,fade**2,travel,target?{x:target.x-dx/(travel-1||1),y:target.y-dy/(travel-1||1)}:null)
      if(!reduced.matches)for(const f of flares){
        const lum=.5+.4*cos(elapsed*f.f*1.5+f.x*30)
        lightPoint(g,W*f.x+px*f.f*24,H*f.y+py*f.f*28,lum,.3+f.f*.45,'#bbceff')
      }
    }
    for(const o of bodies){
      const {i,id,z}=o,isSun=i===8,selected=visible===i
      let x=o.x,y=o.y,r=o.r,opacity=1,spin=o.spin,pole=poles[i],at=tilts[i],focusWeight=0
      const L=unit(ox-x,-(oy-y)+.095*S*220,120*S*zoom-z*S*zoom*.40)
      let light=isSun?[0,0,1]:L
      if(!isSun){
        const p=clamp(.18,tilt+pitch,.96)
        pole+=.65*(p-tilt)+.14*sin(yaw)
        at+=.22*sin(yaw*.87)+.1*pitch
      }
      if(target){
        if(selected){
          const areaWidth=lerp(view.width,W,wide),areaHeight=lerp(view.height,H,wide)
          const cap=min(areaHeight*(view.mobile?.298:.291),areaWidth*(o.ring?.205:.341))
          const size=cap*(isSun?.89:1)*lens
          const shift=direction*(1-ease(switching))
          x+=dx+shift*view.width*.32+(W*.5-view.x)*wide*u
          y+=dy+(H*.465-view.y)*wide*u
          r=lerp(r,size,u)*(1-.34*abs(shift))
          at=lerp(at,tilts[i],u)
          pole=lerp(pole,poles[i]+lean,u)
          spin+=rot*u
          focusWeight=u
          opacity=1-abs(shift)*.91
          const a=phase*rad
          light=unit(lerp(L[0],sin(a),u),lerp(L[1],.32,u),lerp(L[2],cos(a),u))
        }else{
          x=target.x+dx+(x-target.x)*travel
          y=target.y+dy+(y-target.y)*travel
          r*=1+u*1.9
          opacity=fade**2.5
        }
      }
      if(!i)spin+=1.995
      if(opening&&u<1){
        if(!selected)continue
        x=lerp(opening.x/ratio,view.x,u)
        y=lerp(opening.y/ratio,view.y,u)
        r=lerp(opening.r/ratio,capFor(o),u)
        at=lerp(opening.tilt,at,u)
        pole=lerp(opening.pole,pole,u)
        spin=opening.spin+u*Math.atan2(sin(spin-opening.spin),cos(spin-opening.spin))
        light=unit(...light.map((v,j)=>lerp(opening.light[j],v,u)))
      }
      if(opacity<.003)continue
      if(fullRedraw){
        if(isSun){
          glow(g,x,y,r*3.9,'#ff721e',opacity*.53)
          glow(g,x,y,r*1.98,'#ff9d18',opacity)
          let streak=g.createLinearGradient(x-r*3.6,y,x+r*3.6,y)
          streak.addColorStop(0,'#ff951900');streak.addColorStop(.5,'#ffa450ab');streak.addColorStop(1,'#ff951900')
          g.fillStyle=streak;g.globalAlpha=opacity
          for(let j=0;j<5;j++){
            g.globalAlpha=opacity*(.33/(1+j))
            g.fillRect(x-3.5*r,y-.6-j*1.4,7*r,1.2+j*2.8)
          }
          g.globalAlpha=1
        }else glow(g,x,y,r*(2.45+focusWeight*.32),o.p.accent,(.38+o.hot*.39)*opacity)
      }
      frame.push({id,earth:i===0?earth:null,x:x*ratio,y:y*ratio,r:r*ratio,z:selected&&u>.08?1000:z,ring:o.ring,spin,pole,tilt:at,focus:focusWeight,color:o.color,light,image:o.image,opacity})
    }
    if(switching<1&&prior&&target&&prior.id!==target.id){
      const shift=ease(switching)
      frame.push({...prior,opacity:(1-shift)**1.5,x:prior.x-direction*shift*view.width*.45*ratio,r:prior.r*(1-shift*.45),z:890})
    }
    if(u>=1)opening=null
    if(visible>=0)previousFrame=frame.find(b=>b.id===target.id)
    frame.sort((a,b)=>a.z-b.z)
    try{engine.render(frame,glOn?elapsed:performance.now()/1000)}
    catch(error){if(!glOn)throw error;software();engine.render(frame,performance.now()/1000)}
    still=!moving
    dirty=false
  }
  function wake(){
    dirty=true
    if(!loop&&!document.hidden&&!listing)loop=requestAnimationFrame(tick)
  }
  function tick(now){
    loop=0
    if(listing||document.hidden)return
    const dt=min(.088,(now-last)*.001)||.016
    const fast=!!points.size||abs(velocity)>.005||abs(velocity2)>.005||abs(goal-zoom)>.001||fly!==Number(focus!==-1)||switching<1||dirty
    if(!fast&&now-last<(playing||focus!==-1?31:46)){
      if(!reduced.matches||playing||spinOn)loop=requestAnimationFrame(tick)
      return
    }
    last=now
    const smooth=1-exp(-dt*10)
    let moving=dirty
    if(!reduced.matches)elapsed+=dt
    if(playing&&focus<0){turn+=speed*dt*.068;moving=true}
    if(!points.size){
      if(abs(velocity)>.003){yaw+=velocity*dt;velocity*=exp(-dt*4.8);moving=true}
      if(abs(velocity2)>.003){rot+=velocity2*dt;velocity2*=exp(-dt*4.1);moving=true}
    }
    if(abs(goal-zoom)>.0001||abs(tx-panX)+abs(ty-panY)>.1){
      zoom=lerp(zoom,goal,smooth);panX=lerp(panX,tx,smooth);panY=lerp(panY,ty,smooth);moving=true
    }
    if(abs(lens-lensAim)>.0001){lens=lerp(lens,lensAim,smooth);moving=true}
    if(abs(mx-px)+abs(my-py)>.002){px=lerp(px,mx,smooth*.68);py=lerp(py,my,smooth*.68);moving=true}
    for(const o of bodies){
      if((o.i===visible?spinOn:!reduced.matches)&&!points.size){
        o.spin-=dt*(o.i===visible?.104:.047)*(1+.19*cos(o.i))
      }
      let h=hover===o.i&&focus<0?1:0
      if(abs(h-o.hot)>.001){o.hot=lerp(o.hot,h,smooth*1.32);moving=true}
    }
    const jump=reduced.matches?1:dt
    if(wide!==Number(studio)){
      wide=studio?min(1,wide+jump/.36):max(0,wide-jump/.36)
      moving=true
    }
    if(focus>=0&&fly<1){fly=min(1,fly+jump/.76);moving=true}
    if(focus<0&&visible!==-1){
      fly=max(0,fly-jump/.58)
      if(!fly)visible=-1
      moving=true
    }
    if(switching<1){switching=min(1,switching+jump/.46);moving=true}
    draw(moving)
    if(moving||playing||!reduced.matches||(spinOn&&visible>=0)||dirty)loop=requestAnimationFrame(tick)
  }
  function play(value){
    playing=value
    const label=value?'暂停公转':'自动公转'
    get('play').setAttribute('aria-pressed',value)
    get('play').setAttribute('aria-label',label)
    get('play').innerHTML=icon(value?'pause':'play')+'<span>'+label+'</span>'
    wake()
  }
  function magnify(n,x=cx,y=cy){
    let k=clamp(.66,n,2.7)
    const bound=max(0,k-1)
    tx=clamp(-W*.39*bound,(x-cx)*(1-k/goal)+tx*k/goal,W*.39*bound)
    ty=clamp(-H*.43*bound,(y-cy)*(1-k/goal)+ty*k/goal,H*.43*bound)
    goal=k
    get('plus').disabled=k>=2.7
    get('minus').disabled=k<=.66
    get('zoom').textContent=Math.round(100*k)+'%'
    wake()
  }
  function reset(){
    pitch=yaw=velocity=turn=panX=panY=tx=ty=0;zoom=1;hover=-1;play(false);magnify(1)
  }
  let travel=0,lastDrag=0
  function gap(){
    const [a,b]=points.values()
    return hypot(a.x-b.x,a.y-b.y)
  }
  function interactive(area,closeup){
    area.addEventListener('pointerdown',ev=>{
      if(ev.button!==0)return
      if(!points.size)travel=0
      velocity=velocity2=0;lastDrag=performance.now()
      points.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
      if(points.size>1)travel=20
      wake()
    })
    area.addEventListener('pointermove',ev=>{
      if(!points.has(ev.pointerId)){
        if(!reduced.matches&&ev.pointerType==='mouse'){
          mx=ev.clientX/W-.5;my=ev.clientY/H-.5
        }
        return
      }
      const p=points.get(ev.pointerId),dx=ev.clientX-p.x,dy=ev.clientY-p.y,old=points.size===2?gap():0
      const now=performance.now(),delta=clamp(10,now-lastDrag,75)
      lastDrag=now
      p.x=ev.clientX;p.y=ev.clientY
      travel+=abs(dx)+abs(dy)
      if(travel<6)return
      area.classList.add('grabbing')
      if(!area.hasPointerCapture(ev.pointerId))area.setPointerCapture(ev.pointerId)
      if(old>1){
        if(closeup)lensAim=clamp(.58,lensAim*gap()/old,2.5)
        else magnify(goal*gap()/old)
      }else if(closeup){
        const a=dx*3.6/max(220,min(view.width,view.height)*lens)
        rot-=a
        lean=clamp(-1.44,lean+dy*.005,1.1)
        if(!reduced.matches)velocity2=clamp(-3.9,-a*1000/delta,3.9)
      }else{
        if(playing)play(false)
        hover=-1
        if(ev.shiftKey&&goal>1){
          tx=panX=clamp(-W*.42*(goal-1),tx+dx,W*.42*(goal-1))
          ty=panY=clamp(-H*.42*(goal-1),ty+dy,H*.42*(goal-1))
        }else{
          const a=(portrait?-dy:dx)*.0055/Math.sqrt(zoom)
          yaw+=a
          pitch=clamp(.2-tilt,pitch+(portrait?dx:dy)*.0027,.95-tilt)
          if(!reduced.matches)velocity=clamp(-2.9,a*1000/delta,2.9)
        }
      }
      wake()
    })
    function end(ev){
      if(!points.delete(ev.pointerId))return
      if(!points.size)area.classList.remove('grabbing')
      if(performance.now()-lastDrag>100||ev.type==='pointercancel')velocity=velocity2=0
      wake()
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture','pointerleave'])area.addEventListener(event,end)
    area.addEventListener('click',e=>{
      if(travel>=6&&e.detail!==0){e.preventDefault();e.stopPropagation()}
    },true)
    area.addEventListener('wheel',ev=>{
      if(ev.ctrlKey||ev.metaKey)return
      ev.preventDefault()
      const k=exp(-clamp(-220,ev.deltaY*(ev.deltaMode?16:1),220)*.0014)
      if(closeup){lensAim=clamp(.58,lensAim*k,2.5);wake()}
      else magnify(goal*k,ev.clientX,ev.clientY)
    },{passive:false})
  }
  interactive(world,false);interactive(inspect,true)
  function spin(v){
    spinOn=v
    const btn=get('spin')
    btn.setAttribute('aria-pressed',v)
    btn.setAttribute('aria-label',btn.title=v?'暂停自转':'开始自转')
    btn.innerHTML=icon(v?'pause':'play')
    wake()
  }
  function recenter(){
    velocity2=lean=rot=0;lens=lensAim=1
    phase=-53
    get('phase').querySelector('input').value=phase
    if(focus>=0)bodies[focus].spin=0
    wake()
  }
  function setFocus(id,dir){
    opening=listing&&coverFrame?.id===id?coverFrame:null
    if(listing&&!opening)fly=1
    if(focus!==-1&&fly<1)fly=1
    listing=false
    const next=bodies.findIndex(b=>b.id===id)
    if(next===-1)return
    hover=-1
    points.clear()
    velocity=0
    prior=previousFrame;switching=focus>=0&&next!==focus?0:1
    direction=dir||1
    focus=visible=next
    if(next!==0||!earth)bodies[next].refine()
    if(next===0&&!earthHi&&!navigator.connection?.saveData)earthMaps(true)
    measure();recenter()
    if(opening&&next!==0)bodies[next].spin=opening.spin
    if(opening&&next===0){
      bodies[next].spin=opening.spin-1.995
      phase=-107;get('phase').querySelector('input').value=phase
    }
    immersive(studio)
    get('lensName').textContent=bodies[next].p.name
    get('phase').hidden=next===8
    spin(!reduced.matches)
    wake()
  }
  addEventListener('online',()=>{
    for(const body of bodies){body.failures=0;body.retryAt=0}
    if(focus>0)bodies[focus].refine()
    if(!earthHi&&!navigator.connection?.saveData)earthMaps(true)
    document.dispatchEvent(new Event('worldtexture'))
    wake()
  })
  let enhancing=false
  function overview(showList){
    if(!showList&&window.thumbnailAtlas&&!enhancing){
      enhancing=true
      const preload=document.createElement('script')
      preload.src='lod.js?v=3';preload.async=true
      preload.onload=()=>bodies.forEach(b=>b.medium())
      preload.onerror=()=>{enhancing=false}
      document.head.append(preload)
    }
    focus=-1;listing=showList;studio=false;wide=0;get('detail').classList.remove('expanded')
    points.clear();world.classList.remove('grabbing')
    if(showList){fly=0;visible=-1;switching=1}
    if(showList&&document.body.classList.contains('listing'))coverFrame=null
    opening=null
    if(!showList)resize()
  }
  get('plus').onclick=()=>magnify(goal*1.22)
  get('minus').onclick=()=>magnify(goal/1.22)
  get('reset').onclick=reset
  get('zoom').onclick=()=>magnify(1)
  get('play').onclick=()=>play(!playing)
  get('speed').onclick=()=>{
    speed=speed===1?2:speed===2?4:1
    get('speed').textContent=speed+'×'
    play(true)
  }
  get('spin').onclick=()=>spin(!spinOn)
  get('recenter').onclick=recenter
  function immersive(on){
    studio=on
    const btn=get('immersive')
    get('detail').classList.toggle('expanded',on)
    if(!on)measure()
    btn.setAttribute('aria-pressed',on)
    btn.setAttribute('aria-label',btn.title=on?'显示项目介绍':'沉浸观测')
    btn.innerHTML=icon(on?'small':'full')
    get('back').querySelector('span').textContent=on?'项目详情':(returnView==='map'?'返回星图':returnView==='list'?'返回列表':'返回漫游')
    wake()
  }
  inspect.ondblclick=()=>immersive(!studio)
  get('immersive').onclick=()=>immersive(!studio)
  get('phase').querySelector('input').oninput=e=>{phase=Number(e.target.value);wake()}
  addEventListener('keydown',e=>{
    if(listing||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea'))return
    if(focus>=0){
      if(e.key==='+'||e.key==='=')lensAim=min(2.5,lensAim*1.2)
      if(e.key==='-')lensAim=max(.58,lensAim/1.2)
      if(e.key==='Home')recenter()
    }else{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){yaw+=e.key==='ArrowLeft'?-.14:.14}
      if(e.key==='+'||e.key==='=')get('plus').click()
      if(e.key==='-')get('minus').click()
      if(e.key==='Home')reset()
    }
    wake()
  })
  addEventListener('resize',resize)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()})
  resize();play(false)
  return {reset,overview,setFocus,immersive,cover,resize,get hardware(){return glOn},get quality(){return earth?.day.naturalWidth||0}}
}
