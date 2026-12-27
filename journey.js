// Opening exhibition. The planet and route projections share the same basis,
// so a turning globe occludes a connection even when it rises above the limb.
function createJourney(system,select){
 const get=id=>document.getElementById(id)
 const box=get('journey'),hit=get('globe'),craft=get('vessel'),still=get('firstLight')
 const canvas=get('signals'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 const strip=get('strip'),cruise=get('cruise'),meter=get('progressRing')
 const {sin,cos,PI,hypot,exp,min,max,abs,round,sqrt}=Math
 const tau=PI*2,rad=PI/180
 const clamp=(a,n,b)=>max(a,min(n,b)),ease=x=>x*x*(3-2*x),lerp=(a,b,s)=>a+(b-a)*s
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const narrative=[
  '中桥封闭，三辆配送车该怎么走？|优化调度后，多送 3 站，少跑 11.4 公里。',
  '两种检索方法合在一起，效果一定更好吗？|60 道中英文题中，有 5 道的得分反而下降。',
  '支付回调撞上超时关单，订单会怎样？|模拟一笔交易，看看库存何时锁定和释放。',
  '从恒星亮度的细微变化中，寻找一颗行星。|用 33 天的观测，预测几个月后的凌星时刻。',
  '灯塔边缘的一个像素，藏着多少层颜色？|从 5,459 个三角形中追溯它的生成过程。',
  '写入只差一个字节时断电，还能恢复什么？|移动日志截断点，查看哪些修改得以保留。',
  '84 Wh 的电池能让 12 W 的设备运行多久？|用七个基本量纲，在编译时检查公式中的单位。',
  '同一组矩阵交给 CPU 和 GPU 分别计算，|结果能差多少？在笔记本上复现实验。'
 ]
 const tilt=[.265,-.31,-.22,.40,-.29,.40,.51,.22]
 const pole=[.393,.32,.13,.318,.26,.32,.26,.22]
 const longitudes=[1.995,1.7,-.36,-1.27,.72,2.36,.035,.84]
 const key=[[-.795,.553,-.247],[-.81,.43,.389],[-.87,.49,.04],[-.77,.42,.476],[-.758,.45,.477],[-.824,.49,.28],[-.81,.39,.372],[-.84,.495,.282]]
 const paths=[
  [[121.47,31.23],[139.70,35.68],.118],[[121.47,31.23],[103.82,1.34],.144],
  [[121.47,31.23],[77.21,28.63],.207],[[121.47,31.23],[151.21,-33.87],.245],
  [[139.70,35.68],[174.76,-36.84],.227],[[121.47,31.23],[116.4,39.91],.086],
  [[116.4,39.91],[55.27,25.19],.203],[[103.82,1.34],[55.27,25.19],.17],
  [[139.70,35.68],[-122.42,37.77],.208],[[116.4,39.91],[37.62,55.75],.254],
  [[55.27,25.19],[2.34,48.86],.23],[[2.34,48.86],[-74.,40.71],.28],
  [[-122.42,37.77],[-74.,40.71],.186],[[-74.,40.71],[-46.63,-23.55],.25],
  [[-74.,40.71],[-99.13,19.43],.14],[[-46.63,-23.55],[-99.13,19.43],.213],
  [[2.34,48.86],[18.42,-33.9],.246],[[18.42,-33.9],[55.27,25.19],.21],
  [[77.21,28.63],[103.82,1.34],.12],[[103.82,1.34],[151.21,-33.87],.182]
 ]
 function xyz([a,b]){
   a*=rad;b*=rad
   return [cos(b)*sin(a),sin(b),cos(b)*cos(a)]
 }
 const nodes=new Map()
 const n=56
 const links=paths.map(([place,end,h])=>{
   const a=xyz(place),b=xyz(end)
   nodes.set(String(place),a);nodes.set(String(end),b)
   let v=[]
   for(let i=0;i<=n;i++){
     const u=i/n
     const p=a.map((k,j)=>lerp(k,b[j],u))
     const s=(1.009+h*sin(PI*u))/hypot(...p)
     v.push(p.map(x=>x*s))
   }
   return v
 })
 let index=0,W,H,R,X,Y,fold,dpr,sw,sh,clock=0,time=0,timer=0
 let slope=0,turn=0,z=1,zTarget=1,lift=0,spin=0,velocity=0,speed=0
 let dx=0,dy=0,mx=0,my=0,travel=0,down=0,then=0
 let active=false,hot=false,over=false,guided=false,nextAt=0,dirty=true,until=0,swipe=null,phase=0
 let swipedAt=0,follow=0,quality=0,view=null
 const points=new Map()
 const pilot=createCraft(wake)
 const buttons=projects.map((p,i)=>{
   const b=document.createElement('button')
   b.className='item'
   b.style.setProperty('--p',p.accent)
   b.setAttribute('aria-label',p.name+'，'+p.theme)
   b.innerHTML=art(p)+'<span class="itemName">'+p.name+'</span>'
   b.onclick=()=>i===index?open():change(i)
   b.addEventListener('keydown',e=>{
     if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
     e.preventDefault();e.stopPropagation()
     const j=e.key==='Home'?0:e.key==='End'?projects.length-1:(i+(e.key==='ArrowLeft'?-1:1)+projects.length)%projects.length
     change(j);buttons[j].focus({preventScroll:true})
   })
   const prewarm=()=>{if(!navigator.connection?.saveData)system.preload(i)}
   b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')prewarm()})
   b.addEventListener('focus',prewarm)
   strip.appendChild(b)
   return b
 })
 function align(smooth=false){
   const b=buttons[index]
   const visible=Math.max(1,Math.round(strip.clientWidth/b.clientWidth))
   const left=Math.max(0,index-Math.floor((visible-1)/2))*b.clientWidth
   strip.scrollTo({left,behavior:smooth&&!reduced.matches?'smooth':'instant'})
 }
 function layout(){
   if(!active||box.hidden)return
   W=box.clientWidth;H=box.clientHeight
   fold=matchMedia('(max-width:800px) and (orientation:portrait),(max-aspect-ratio:10/11)').matches
   const r=get('quadrant').getBoundingClientRect()
   X=r.left+r.width*.5;Y=r.top+r.height*.5
   R=max(30,min(r.width,r.height)*.5)
   sw=R*1.042;sh=sw*.675
   dpr=min(devicePixelRatio||1,2.2,sqrt(3800000/(W*H)))
   canvas.width=round(W*dpr);canvas.height=round(H*dpr)
   ctx.setTransform(dpr,0,0,dpr,0,0)
   const f=R*2.637
   Object.assign(still.style,{width:f+'px',left:(X-f/2)+'px',top:(Y-f/2)+'px'})
   Object.assign(craft.style,{width:sw+'px',height:sh+'px'})
   pilot.resize()
   align();wake()
 }
 function fill(){
   const p=projects[index]
   get('count').textContent=number(index+1)
   get('name').textContent=p.name
   get('topic').textContent=p.theme
   const [a,b]=narrative[index].split('|')
   get('tagline').replaceChildren(document.createTextNode(a),document.createElement('wbr'),Object.assign(document.createElement('span'),{textContent:b}))
   get('stack').innerHTML=p.stack.slice(0,3).map(t=>'<span>'+t+'</span>').join('')
   get('repo').href=github+'/'+p.id
   get('explore').setAttribute('aria-label','探索项目 '+p.name)
   hit.setAttribute('aria-label','旋转星球或进入 '+p.name)
   box.style.setProperty('--p',p.accent)

 }
 function reset(){
   slope=turn=spin=velocity=lift=0
   theta=t0[index];angular=0
   zTarget=1;speed=0
   until=clock+.46;wake()
 }
 function setGuided(on){
   guided=on
   cruise.setAttribute('aria-pressed',String(on))
   const name=on?'暂停漫游':'自动漫游'
   cruise.setAttribute('aria-label',name)
   cruise.title=cruise.querySelector('span').textContent=name
   meter.style.strokeDashoffset=1
   if(on){
     if(!film.active)step(1,true)
     nextAt=performance.now()/1000+(reduced.matches?5.7:7.1)
   }
   wake()
 }
 cruise.onclick=()=>setGuided(!guided)
 function manual(){if(guided)setGuided(false)}
 window.addEventListener('pointerdown',e=>{if(!e.target.closest('#cruise,#sound'))manual()},true)
 window.addEventListener('wheel',manual,{capture:true,passive:true})
 window.addEventListener('keydown',e=>{if(!e.target.closest('#cruise,#sound'))manual()},true)
 function change(i,animate=true,dir=0,auto=false){
   if(i===index)return
   if(!auto)manual()
   const sign=dir||Math.sign(i-index)
   if(animate&&active)film.launch('cross',projects[i].id,sign,auto)
   index=i;phase=0;reset();z=1;theta=t0[i];angular=0;captured=moonHover=false;holdUntil=0
   for(const [j,b] of buttons.entries())b.setAttribute('aria-current',String(index===j))
   if(animate&&active)film.swap(fill);else fill()
   if(active){align(animate);system.preload(i)}
   wake()
 }
 function step(k,auto=false){change((index+k+projects.length)%projects.length,true,k,auto)}
 function open(){select(projects[index].id)}
 get('older').onclick=()=>step(-1);get('newer').onclick=()=>step(1)
 get('explore').onclick=open
 function pose(){
   const ring=projects[index].ring
   const light=key[index]
   const r0=ring?(fold?.637:min(.661,W*.133/R)):1
   const x=X+dx*R*.028
   const y=Y+dy*R*.026
   const r=R*z*r0*(1+lift*.019)
   const poleAngle=pole[index]+slope+dy*.024
   return {i:index,x,y,r,light,opacity:1,tilt:tilt[index]+dx*.03,pole:poleAngle,spin:longitudes[index]+turn+spin}
 }
 function haze(g,x,y,r,color,strength=1){
   const v=g.createRadialGradient(x,y,0,x,y,r)
   v.addColorStop(0,color+'f2');v.addColorStop(.082,color+'ae')
   v.addColorStop(.26,color+'46');v.addColorStop(.55,color+'12');v.addColorStop(1,color+'00')
   g.save();g.globalAlpha*=strength;g.fillStyle=v;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
 }
 function disk(g,x,y,r,c){
   g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
 }
 function routeNetwork(g,o){
   const {x,y,r,tilt:a,pole:b,spin:t}=o
   const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b),ct=cos(t),st=sin(t)
   function plot(q){
     const A=ct*q[0]-st*q[2],B=st*q[0]+ct*q[2]
     const h=q[1]*cb-B*sb,u=ca*A-sa*h,v=sa*A+ca*h
     const depth=q[1]*sb+B*cb
     if(depth<0&&u*u+v*v<1.006)return
     return [x+r*u,y-r*v,depth]
   }
   const detail=clamp(.62,r/250,1.28)
   g.save();g.globalCompositeOperation='lighter'
   g.lineCap='round'
   for(let j=0;j<links.length;j++){
     const arc=links[j],priority=j===8||j>9?.64:1
     const far=arc[0],end=arc[n]
     const depth=v=>v[1]*sb+(st*v[0]+ct*v[2])*cb
     const visibility=clamp(0,(min(depth(far),depth(end))+.15)*3.5,1)
     if(visibility<.001)continue
     const start=(.18+.095*j+clock*(.113+.017*(j%4)))%1
     let last=false
     g.beginPath()
     for(const q of arc){
       const p=plot(q)
       if(p){
         if(!last)g.moveTo(p[0],p[1]);else g.lineTo(p[0],p[1])
       }
       last=!!p
     }
     const fade=priority*g.globalAlpha*visibility
     g.lineWidth=2.6*detail
     g.strokeStyle='rgba(255,141,33,'+(.176*fade)+')';g.stroke()
     g.lineWidth=max(.6,.90*detail)
     g.strokeStyle='rgba(255,203,111,'+(.81*fade)+')';g.stroke()
     const nd=start*n,k=Math.floor(nd)
     const h=plot(arc[k].map((v,d)=>lerp(v,arc[k+1][d],nd-k)))
     if(h&&visibility>.42){
       haze(g,h[0],h[1],8.4*detail,'#ffa142',.88)
       disk(g,h[0],h[1],1.23*detail,'#fff4ce')
     }
   }
   for(const [key,q] of nodes){
     const p=plot(q)
     if(!p)continue
     const primary=key.startsWith('121.')
     const d=detail*(primary?1.52:.94)
     haze(g,p[0],p[1],15*d,'#ff9d32',.94)
     disk(g,p[0],p[1],1.87*d,'#fff2d5')
     if(primary){
       g.beginPath();g.arc(p[0],p[1],5.09*d,0,tau)
       g.strokeStyle='#ffdda9be';g.lineWidth=.75;g.stroke()
     }
   }
   g.restore()
 }
 function rimLight(g,o){
   const {x,y,r}=o,a=o.i===0?-2.315:-2.62
   const h=x+r*cos(a),v=y+r*sin(a)
   g.save();g.globalCompositeOperation='lighter'
   const cool=o.i===0?'#3685ff':projects[o.i].accent
   haze(g,h,v,r*.80,cool,.24)
   haze(g,h,v,r*.32,'#78bcff',.36)
   if(o.i===0){
     haze(g,h,v,r*.17,'#ffcf93',.9)
     haze(g,h,v,r*.078,'#fff7ec',1.)
     g.translate(h,v)
     g.scale(1,.017)
     haze(g,0,0,r*.72,'#8ecbff',.89)
     g.scale(.82,.32)
     haze(g,0,0,r*.75,'#ffc58a',.83)
   }
   g.restore()
 }
 // A companion sphere travels in its own plane. Its depth selects the
 // painter order. The primary fragment shader receives its world position.
 const moon=get('companion')
 const t0=[0,.754,.66,1.283,2.142,2.32,.54,.633]
 let theta=0,angular=0,captured=false,moonHover=false,startAngle=0,holdUntil=0
 let moonDistance=0,trackTime=0,satellite=null
 function secondary(o){
   if(!o.i)return null
   const i=o.i,ring=projects[i].ring
   const a=ring?(i===3?.57:-.45):[0,-.252,.19,.52,.4,.324,-.12,.356][i]
   const tilt=a+dx*.096
   const inclination=(ring?.495:.34)+.063*dy+.06*sin(o.pole)
   const A=ring?1.946:1.266
   const B=A*inclination
   const x=A*cos(theta),y=B*sin(theta),z=sqrt(A*A-B*B)*sin(theta)
   const tx=x*cos(tilt)+y*sin(tilt),ty=x*sin(tilt)-y*cos(tilt)
   const k=i===7?.178:ring?.146:i===5?.092:.123
   const relative=k*(1+.045*z)
   const r=relative*o.r
   const distance=hypot(tx,ty)
   const isBehind=z<0&&distance<1.
   const hide=z<0&&distance<1.-relative*.97
   const terrestrial=i===7
   const blocked=Math.max(0,-(o.light[0]*tx+o.light[1]*ty+o.light[2]*z))
   const lunar=blocked>0?clamp(0,(1.025-sqrt(max(0,A*A-blocked*blocked)))*4.7,1):0
   const secondary={
     i,child:true,terrestrial,isBehind,hide,A,B,tilt,x:o.x+tx*o.r,y:o.y-ty*o.r,
     r,spin:terrestrial?1.58+clock*.021:o.spin*.27+theta*1.18,
     pole:.23,light:o.light.map((v,j)=>j===2?min(1,v+.12):v),opacity:o.opacity,tone:lunar,
     offset:[tx,ty,z,relative],z
   }
   return secondary
 }
 function moonControl(o,m){
    const off=!m||m.hide||m.isBehind||o.opacity<.94
    moon.hidden=off&&!captured
    satellite=m
    if(!m)return
    if(moon.hidden){moonHover=false;return}
    const d=max(42,m.r*2.12)
    moon.style.width=moon.style.height=d+'px'
    moon.style.left=m.x-d/2+'px';moon.style.top=m.y-d/2+'px'
 }
 function relativeAngle(e){
   if(!satellite||!view)return 0
   const x=e.clientX-view.x,y=view.y-e.clientY
   const a=satellite.tilt
   return Math.atan2((x*sin(a)-y*cos(a))/satellite.B,(x*cos(a)+y*sin(a))/satellite.A)
 }
 function moonStart(e){
   if(e.button!==0||!satellite)return
   captured=true;trackTime=performance.now();moonDistance=0
   moon.setPointerCapture(e.pointerId)
   angular=0;startAngle=relativeAngle(e)
   moon.classList.add('dragging');wake()
 }
 function moonMove(e){
   if(!captured||!moon.hasPointerCapture(e.pointerId))return
   const n=relativeAngle(e),a=Math.atan2(sin(n-startAngle),cos(n-startAngle)),now=performance.now()
   moonDistance+=abs(a);theta+=a
   angular=reduced.matches?0:clamp(-3.1,a*1000/clamp(12,now-trackTime,75),3.1)
   startAngle=n;trackTime=now;wake()
 }
 function moonEnd(e){
   if(!captured)return
   if(performance.now()-trackTime>100)angular=0
   captured=false;moon.classList.remove('dragging');holdUntil=clock+1.15
   if(moonDistance<.07&&e.type==='pointerup')angular=reduced.matches?0:1.98
   if(reduced.matches&&moonDistance<.07)theta+=.72
   wake()
 }
 moon.onpointerdown=moonStart;moon.onpointermove=moonMove
 moon.onpointerup=moon.onpointercancel=moon.onlostpointercapture=moonEnd
 moon.onpointerenter=e=>{if(e.pointerType==='mouse')moonHover=true;wake()}
 moon.onpointerleave=()=>{moonHover=false;wake()}
 moon.onclick=e=>{if(e.detail===0){if(reduced.matches)theta+=.72;else angular=2.37;wake()}}
 moon.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault();e.stopPropagation()
     theta+=e.key==='ArrowRight'?-.177:.177;angular=0
     holdUntil=clock+1.2;wake()
   }
 }
 function trackMoon(g,o,m){
   if(!m||projects[o.i].ring)return
   g.save()
   g.translate(o.x,o.y);g.rotate(-m.tilt)
   const a=m.A,b=m.B,r=o.r
   const cut=Math.asin(sqrt((a*a-1)/(a*a-b*b)))
   const grad=g.createLinearGradient(-a*r,0,a*r,0)
   grad.addColorStop(0,'#c7e1ff9a');grad.addColorStop(.3,'#aecbff79')
   grad.addColorStop(.5,'#bfcdff26');grad.addColorStop(.7,'#adc8f786');grad.addColorStop(1,'#c5deff95')
   g.strokeStyle=grad
   g.globalAlpha=o.opacity*(moonHover||captured?.8:.53)
   g.lineWidth=moonHover||captured?1.11:.76
   g.beginPath()
   const intervals=180
   let last=false
   for(let j=0;j<=intervals;j++){
      const t=lerp(-cut,PI+cut,j/intervals)
      const x=a*cos(t)*r,y=b*sin(t)*r
      if(hypot(x-a*cos(theta)*r,y-b*sin(theta)*r)<m.r+.5){last=false;continue}
      if(!last)g.moveTo(x,y);else g.lineTo(x,y)
      last=true
   }
   g.stroke()
   if(o.i===2||o.i===6){
     const count=o.i===2?428:307
     for(let j=0;j<count;j++){
       let k=(j*.61803399*2*PI-clock*.03)%tau
       const q=.98+.066*sin(j*42.89),x=a*q*cos(k),y=b*q*sin(k)+.048*sin(j*4.36)
       if(sin(k)<0&&x*x+y*y<1.007||hypot(x-a*cos(theta),y-b*sin(theta))*r<m.r)continue
       const s=(.61+.54*cos(j*7.34))*clamp(.65,r/165,2.65)
       g.fillStyle=o.i===2?'#fbd7bb':'#dbe5ff'
       g.globalAlpha=o.opacity*(.4+.28*sin(7.*j))
       g.fillRect(x*r,y*r,s,s*.92)
     }
   }
   g.restore()
 }
 function orbital(g,o){
   const {x,y,r}=o,bare=!projects[o.i].ring
   if(!bare)return
   g.save();g.translate(x,y)
   const a=-.374+dx*.035
   g.rotate(a)
   const front=.405+dy*.032
   function marker(a,b,t){
     if(sin(t)<0&&(a*cos(t))**2+(b*sin(t))**2<1)return
     const X=r*a*cos(t),Y=r*b*sin(t)
     haze(g,X,Y,r*.047,'#a7ccff',.95);disk(g,X,Y,min(1.96,r*.006),'#e3f3ff')
   }
   function track(a,b,h,off,dotted){
     const cut=Math.asin(sqrt((a*a-1)/(a*a-b*b)))
     const grad=g.createLinearGradient(-a*r,0,a*r,0)
     grad.addColorStop(0,'#c7e1ff7a');grad.addColorStop(.21,'#aecbffaa')
     grad.addColorStop(.4,'#bfcdff2c');grad.addColorStop(.63,'#b6cbff2a')
     grad.addColorStop(.82,'#aac9ffaa');grad.addColorStop(1,'#c5deff5c')
     g.strokeStyle=grad
     g.lineWidth=.76
     if(dotted)g.setLineDash([1.,5.5])
     g.globalAlpha=o.opacity*h;g.beginPath();g.ellipse(0,0,a*r,b*r,0,-cut,PI+cut);g.stroke();g.setLineDash([])
     marker(a,b,off-.04*clock)
   }
   track(1.43,front,.76,.324)
   track(1.595,front+.075,.57,2.972,true)
   g.restore()
 }
 function decorate(o){
   ctx.save();ctx.globalAlpha=o.opacity
   rimLight(ctx,o);if(!o.i)orbital(ctx,o);else if(o===view)trackMoon(ctx,o,satellite)
   if(!o.i)routeNetwork(ctx,o)
   ctx.restore()
 }
 function paint(dt,full){
   const o=view=pose(),m=secondary(o)
   if(m)o.shadow=m.offset
   const scene=[o]
   if(m&&!m.hide){
      if(m.z>=0)scene.push(m);else scene.unshift(m)
   }
   const lens=system.cover(scene,clock,dx,dy)
   if(!lens)return
   const {primary:b,near,depart,arrive}=lens
   ctx.clearRect(0,0,W,H)
   const state=lens.c
   if(state?.opening&&overture.elapsed<.001){
     // Populate the canvas paint and stroke caches behind the establishing frame.
     decorate(o);ctx.clearRect(0,0,W,H)
   }
   const shown=state?{...b,opacity:arrive}:o
   moonControl(shown,m)
   if(state&&near?.i===0&&depart>.001)decorate({...near,opacity:depart})
   if(arrive>.001){
      if(state){
        ctx.save();ctx.globalAlpha=arrive;rimLight(ctx,shown)
        if(!index){orbital(ctx,shown);routeNetwork(ctx,shown)}
        else if(m)trackMoon(ctx,shown,{...m,r:m.r*b.r/o.r})
        ctx.restore()
      }else decorate(o)
   }
   const pick=state&&state.swap?b:o
   const rr=pick.r*(projects[index].ring?1.16:1)
   hit.style.cssText='left:'+(pick.x-rr)+'px;top:'+(pick.y-rr)+'px;width:'+rr*2+'px;height:'+rr*2+'px'
   const a=!index?shown:near?.i===0&&depart>.001?{...near,opacity:depart}:null
   craft.hidden=!a
   if(a){
     const t=cos(clock*.238),u=sin(clock*.238)
     const at=clamp(.83,o.r/R,1.16)
     const dxFly=state?a.x-o.x:0,dyFly=state?a.y-o.y:0
     const x=X+R*.726*at+dxFly*1.34+(state?.opening?R*.27*(1-a.opacity):0)
     const y=Y+R*.639*at+dyFly*1.33+(state?.opening?R*.095*(1-a.opacity):0)
     const s=state?max(.1,a.r/R):at
     craft.style.transform='translate3d('+(x-sw*.5)+'px,'+(y-sh*.5)+'px,0) scale('+s+')'
     if(!pilot.active)get('instrument').style.transform='translate('+(R*(.038*t-dx*.041))+'px,'+(R*(.042*u-dy*.047))+'px) scale('+(1+follow*.083)+')'
     craft.style.opacity=a.opacity;craft.inert=a.opacity<.86
     if(!state?.opening||a.opacity>.001||quality!==system.quality)pilot.show(dt,clock,dx,dy,over,full||quality!==system.quality)
   }
   quality=system.quality
   if(!box.classList.contains('painted')&&(index>0||quality||clock>1.35||performance.now()-down>2400)){
     box.classList.add('painted');document.body.classList.remove('preparing')
   }
 }
 function wake(){
   dirty=true
   if(active&&!timer&&!document.hidden&&!pilot?.active)timer=requestAnimationFrame(animate)
 }
 function animate(now){
   timer=0
   if(!active||document.hidden||pilot.active)return
   const dt=clamp(.001,(now-time)/1000,.085)
   const quick=overture.active||points.size||captured||abs(angular)>.014||abs(velocity)>.02||abs(speed)>.02||abs(z-zTarget)>.002||film.active||guided||abs(lift-Number(hot))+abs(follow-Number(over))>.01||abs(dx-mx)+abs(dy-my)>.004
   const force=dirty||quality!==system.quality
   if(!force&&now-time<(quick?13:system.hardware?32:54)){
     timer=requestAnimationFrame(animate);return
   }
   dirty=false;time=now
   const move=reduced.matches?1:1-exp(-dt*8.6)
   if(!reduced.matches)clock+=dt
   if(guided){
     const duration=reduced.matches?5.7:7.1
     const now=performance.now()/1000
     meter.style.strokeDashoffset=clamp(0,(nextAt-now)/duration,1)
     if(now>=nextAt){step(1,true);nextAt=now+duration}
   }
   if(index&&!captured){
      theta+=dt*angular
      angular*=exp(-2.62*dt)
      if(!reduced.matches&&!moonHover&&clock>holdUntil&&!points.size&&document.activeElement!==moon)theta+=dt*(projects[index].ring?.092:.104)
   }
   if(!points.size){
     if(!reduced.matches&&clock>until&&!hot&&!over){
       phase+=dt
       spin=index===0?.114*sin(phase*.124):spin-dt*.045
     }
     turn+=dt*velocity
     slope=clamp(-1.64,slope+dt*speed,1.14)
     velocity*=exp(-dt*4.7);speed*=exp(-dt*5.3)
   }
   dx=lerp(dx,mx,move);dy=lerp(dy,my,move)
   lift=lerp(lift,Number(hot),move);follow=lerp(follow,Number(over),move)
   z=lerp(z,zTarget,move)
   paint(dt,force)
   if((overture.active||!reduced.matches||quick||!box.classList.contains('painted')||quality<2048&&performance.now()-down<9000)&&!timer)timer=requestAnimationFrame(animate)
 }
 function gap(){
   const [a,b]=points.values()
   return hypot(a.x-b.x,a.y-b.y)
 }
 function zoom(k){zTarget=clamp(.67,zTarget*k,fold?1.33:1.32);until=clock+1;wake()}
 function enter(v){hot=v;wake()}
 hit.onpointerenter=e=>{if(e.pointerType==='mouse')enter(true)}
 hit.onpointerleave=()=>enter(false)
 craft.onpointerenter=e=>{if(e.pointerType==='mouse'){over=true;wake()}}
 craft.onpointerleave=()=>{over=false;wake()}
 hit.onpointerdown=e=>{
   if(e.button!==0)return
   if(film.active){film.skip();wake()}
   if(!points.size)travel=0
   hit.setPointerCapture(e.pointerId);points.set(e.pointerId,{x:e.clientX,y:e.clientY})
   velocity=speed=0;then=performance.now()
   if(points.size>1)travel=100
   hit.classList.add('dragging');wake()
 }
 hit.onpointermove=e=>{
   const a=points.get(e.pointerId)
   if(!a)return
   const u=e.clientX-a.x,v=e.clientY-a.y,old=points.size===2?gap():0
   a.x=e.clientX;a.y=e.clientY
   travel+=abs(u)+abs(v)
   if(travel<5)return
   const now=performance.now()
   if(old>1)zoom(gap()/old)
   else{
     const gain=1.18/max(110,R*z),n=gain*1000/clamp(10,now-then,81)
     turn-=gain*u;slope=clamp(-1.64,slope+gain*v,1.14)
     if(!reduced.matches){velocity=clamp(-3.2,-u*n,3.2);speed=clamp(-1.94,v*n,1.94)}
   }
   then=now;until=clock+2.;wake()
 }
 hit.onpointerup=hit.onpointercancel=hit.onlostpointercapture=e=>{
   if(!points.delete(e.pointerId))return
   if(!points.size)hit.classList.remove('dragging')
   if(e.type==='pointercancel'||performance.now()-then>100)velocity=speed=0
   wake()
 }
 hit.onclick=e=>{if(travel<5||e.detail===0)open()}
 hit.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.metaKey)return
   e.preventDefault();e.stopPropagation()
   zoom(exp(-clamp(-190,e.deltaY*(e.deltaMode?16:1),190)*.00134))
 },{passive:false})
 box.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.metaKey||!active||pilot.active)return
   if(strip.contains(e.target)&&strip.scrollWidth>strip.clientWidth+2)return
   e.preventDefault()
   const u=abs(e.deltaX)>abs(e.deltaY)?e.deltaX:e.deltaY
   if(abs(u)<6||performance.now()-swipedAt<650)return
   swipedAt=performance.now();step(Math.sign(u))
 },{passive:false})
 box.addEventListener('pointerdown',e=>{
   swipe=null
   if(e.pointerType==='mouse'||e.target.closest('button,a,#strip'))return
   swipe=[e.clientX,e.clientY]
 })
 box.addEventListener('pointerup',e=>{
   if(!swipe)return
   const u=e.clientX-swipe[0],v=e.clientY-swipe[1]
   if(abs(u)>46&&abs(u)>abs(v)*1.45)step(u<0?1:-1)
   swipe=null
 })
 box.addEventListener('pointercancel',()=>swipe=null)
 window.addEventListener('pointermove',e=>{
   if(overture.active||!active||pilot.active||e.pointerType!=='mouse'||reduced.matches||points.size)return
   mx=e.clientX/W-.5;my=e.clientY/H-.5
 })
 window.addEventListener('keydown',e=>{
   if(!active||pilot.active||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,textarea'))return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
   if(e.key==='Home'){change(0);reset()}
   if(e.key==='End')change(projects.length-1)
   if(e.key==='+'||e.key==='=')zoom(1.13)
   if(e.key==='-')zoom(.88)
   if(e.key==='Escape'){film.skip();reset()}
 })
 function start(probe=false){
   if(!probe&&pilot.active)pilot.close()
   if(probe){manual();film.skip();if(!active)change(0,false)}
   box.hidden=false;active=true;over=hot=false
   down=performance.now()
   if(!box.classList.contains('painted')&&!index)document.body.classList.add('preparing')
   layout();wake()
   if(probe&&!pilot.active){paint(0,true);pilot.open()}
 }
 function stop(){
   active=false;manual();pilot.close()
   if(timer){cancelAnimationFrame(timer);timer=0}
   box.hidden=true;document.body.classList.remove('preparing')
   points.clear();hit.classList.remove('dragging');over=hot=moonHover=captured=false;moon.classList.remove('dragging')
 }
 addEventListener('resize',layout)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)manual();else wake()})
 document.addEventListener('worldtexture',wake)
 reduced.addEventListener?.('change',wake)
 document.fonts.ready.then(()=>{if(active)layout()})
 buttons[0].setAttribute('aria-current','true')
 fill()
 function origin(){
   manual();film.skip()
   change(0,false);reset()
   dx=dy=mx=my=follow=phase=0;z=zTarget=1
   hot=over=false
   points.clear()
   layout();wake()
 }
 return {start,stop,change,reset,origin,wake,get id(){return projects[index].id}}
}

