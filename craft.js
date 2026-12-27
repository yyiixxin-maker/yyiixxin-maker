// A compact, indexed export of the original Blender model. Coordinates retain
// Blender's Z-up basis. Each vertex has its own finish and assembly membership.
function createCraft(redraw) {
 const get=id=>document.getElementById(id)
 const {cos,sin,exp,sqrt,abs,hypot,max,min,PI}=Math
 const clip=(lo,x,hi)=>max(lo,min(x,hi))
 const lab=get('lab'), bay=get('turntable'), frame=get('instrument'),vessel=get('vessel')
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 let canvas=get('probeCanvas'),artist=null,model,broken=false
 // Compile the probe shaders before the opening shot starts. Vertex buffers
 // can be bound independently when the compressed model arrives.
 let setupGraphics
 const graphicsOptions={antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:false,depth:true}
 if(document.documentElement.dataset.renderer==='webgl2'&&document.documentElement.classList.contains('arrival')){
   try{setupGraphics=graphics()}catch{}
 }
 const multiply=([a,b,c,d],[x,y,z,w])=>[a*x-b*y-c*z-d*w,a*y+b*x+c*w-d*z,a*z-b*w+c*x+d*y,a*w+b*z-c*y+d*x]
 const Rx=a=>[cos(a/2),sin(a/2),0,0],Ry=a=>[cos(a/2),0,sin(a/2),0],Rz=a=>[cos(a/2),0,0,sin(a/2)]
 const unit=q=>{const d=hypot(...q);return q.map(x=>x/d)}
 function blend(p,q,t){
   const sign=p.reduce((v,x,i)=>v+x*q[i],0)<0?-1:1
   return unit(p.map((v,i)=>v+(sign*q[i]-v)*t))
 }
 function matrix([w,x,y,z]){return [
   1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),
   2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),
   2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)
 ]}
 const neutral=unit([.810134,-.497356,-.306073,.051377])
 const pose=(yaw,pitch,roll)=>multiply(Rz(roll),multiply(Rx(-PI/2+pitch),Rz(yaw)))
 const options=[
   [neutral,1,[0,0,0],'为项目星系设计的轨道探测器。拖动改变视角，缩放查看细节，也可以分解六组部件。'],
   [pose(.49,.43,-.16),2.68,[-.23,-1.71,.04],'四根细支杆把馈源固定在抛物面天线的焦点。转到背面，可以看到支撑碟面的十二根辐条。'],
   [pose(-.19,.55,.237),2.14,[3.75,0,0],'每侧太阳翼由三段折叠板组成。深蓝色电池片之间的细线是导电栅线，外框用金属铰链相连。'],
   [pose(PI-.46,.33,-.16),2.77,[0,1.25,0],'主引擎位于机身尾部，蓝色发光环围绕出口。四角的小喷口用于调整探测器的朝向。']
 ]
 const offsets=[[0,0,0],[0,-1.37,0],[0,0,1.38],[-1.5,0,0],[1.5,0,0],[0,1.45,0]]
 const sets=[-1,1,4,5]
 let loop=0,then=0,turn=0,part=0,spin=false,dismantled=false,busy=false,dragTime=0
 let q=neutral,aim=q,zoom=1,zAim=1,gap=0,point=[0,0,0],target=[0,0,0],imp=[0,0],pinch=new Map()
 let last=0
 async function load(){
   let data
   const zipped=typeof DecompressionStream==='function'
   const read=async file=>{
     const signal=typeof AbortSignal==='function'&&AbortSignal.timeout?AbortSignal.timeout(18000):undefined
     const response=await fetch(window.localStudio?.[file]||'studio/yx01.'+file,{signal})
     if(!response.ok)throw Error('Mesh '+response.status)
     return response
   }
   if(zipped)try{
     const file=await read('mesh')
     data=await new Response(file.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
   }catch{}
   if(!data)data=await (await read('bin')).arrayBuffer()
   if(String.fromCharCode(...new Uint8Array(data,0,4))!=='YX01')throw Error('Unrecognized mesh')
   const [n,count]=new Uint32Array(data,4,2)
   const bytes=new Uint8Array(data,12,n*12)
   const indices=new (n>65535?Uint32Array:Uint16Array)(data,12+n*12,count)
   model={n,bytes,indices}
   try{
     artist=(setupGraphics||graphics())()
     setupGraphics=null
     canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback()},{once:true})
   }catch{fallback()}
   frame.dataset.mode=artist.mode
   redraw();wake()
 }
 function fallback(){
   const replacement=canvas.cloneNode(false)
   canvas.replaceWith(replacement);canvas=replacement
   artist=raster();frame.dataset.mode=artist.mode;redraw();wake()
 }
 function graphics(){
   if(document.documentElement.dataset.renderer==='cpu')throw Error('Software projection')
   const gl=canvas.getContext('webgl2',graphicsOptions)
   if(!gl)throw Error('Software renderer requested')
   const program=gl.createProgram()
   function shader(kind,source){
     const sh=gl.createShader(kind)
     gl.shaderSource(sh,source);gl.compileShader(sh)
     if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
     gl.attachShader(program,sh)
   }
   shader(gl.VERTEX_SHADER,`#version 300 es
   layout(location=0) in vec3 pt;
   layout(location=1) in vec3 normal;
   layout(location=2) in vec3 finish;
   uniform vec3 target,scale,spread[6];
   uniform mat3 basis;
   uniform float separation;
   out vec3 vN,vP,local;
   out float ao;
   flat out int mat,assembly;
   void main(){
     mat=int(finish.x+.5);assembly=int(finish.z+.5);
     ao=finish.y/255.;
     local=pt/4096.;
     vP=basis*(local+spread[assembly]*separation-target);
     vN=basis*normal;
     float perspective=1./(1.-vP.z*.011);
     gl_Position=vec4(vP.xy*scale.xy*perspective,-vP.z*.071,1.);
   }`)
   shader(gl.FRAGMENT_SHADER,`#version 300 es
   precision highp float;
   in vec3 vN,vP,local;
   in float ao;
   flat in int mat,assembly;
   uniform float time,detail,isolate;
   uniform int selected;
   out vec4 pixel;
   float sat(float x){return clamp(x,0.,1.);}
   float spe(vec3 n,vec3 l,vec3 eye,float exponent){return pow(sat(dot(n,normalize(l+eye))),exponent);}
   const vec3 color[16]=vec3[](
    vec3(.753,.776,.738),vec3(.418,.509,.565),vec3(.018,.0212,.032),vec3(.0024,.004,.007),
    vec3(.784,.392,.074),vec3(.723,.352,.051),vec3(.015,.038,.168),vec3(.847,.905,.947),
    vec3(.020,.091,.191),vec3(.23,.83,1.),vec3(1.,.08,.018),vec3(1.,.45,.061),
    vec3(.266,.323,.515),vec3(.0075,.0185,.092),vec3(.347,.112,.0116),vec3(.815,.839,.823));
   const float metals[16]=float[](.31,.86,.58,.11,.77,.78,.44,.82,.77,.32,.2,.22,.58,.35,.75,.29);
   const float rough[16]=float[](.26,.24,.29,.48,.26,.33,.21,.17,.108,.23,.3,.21,.26,.2,.26,.2);
   void main(){
     if(selected>=0&&selected!=assembly){
       if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<isolate)discard;
     }
     vec3 n=normalize(vN);
     if(!gl_FrontFacing)n=-n;
     vec3 eye=normalize(vec3(-vP.xy*.011,1.));
     vec3 albedo=color[mat];
     float metallic=metals[mat],polish=rough[mat];
     if(mat==5){
       n=normalize(n+.08*vec3(sin(local.x*145.+sin(local.y*135.)),cos(local.y*163.+local.z*163.),sin(local.z*183.)));
     }
     vec3 solar=normalize(vec3(-.76,.83,.64));
     vec3 bounce=normalize(vec3(.53,-.67,.16));
     vec3 rim=normalize(vec3(.38,.91,-.64));
     float visible=sat(dot(n,eye));
     vec3 tint=mix(vec3(.045),albedo,metallic);
     vec3 warm=vec3(1.,.88,.69),cold=vec3(.32,.57,1.);
     vec3 diffuse=solar.y*warm*sat(dot(n,solar))*2.1+cold*.57*sat(dot(n,bounce));
     diffuse+=vec3(.6,.85,1.)*sat(dot(n,rim))*1.58+vec3(.076,.11,.208);
     float power=2./(polish*polish+.005);
     vec3 sheen=tint*(6.*warm*spe(n,solar,eye,power)+cold*2.32*spe(n,bounce,eye,power*.76)+vec3(.7,.86,1.)*5.1*spe(n,rim,eye,power));
     vec3 refl=reflect(-eye,n);
     vec3 wall=mix(vec3(.04,.11,.32),vec3(.31,.35,.40),sat(refl.y*.45+.45));
     wall+=smoothstep(.77,.98,dot(refl,normalize(vec3(-.17,.59,.74))))*warm*1.87;
     wall+=smoothstep(.9,.992,dot(refl,normalize(vec3(-.81,-.1,.59))))*cold*.91;
     wall+=smoothstep(.74,.96,dot(refl,normalize(vec3(.2,-.86,.35))))*cold*.91;
     vec3 c=albedo*(1.-.61*metallic)*diffuse+tint*wall+sheen;
     c+=pow(1.-visible,4.)*mix(cold,warm,sat(n.y))*(.11+.48*metallic);
     c*=.08+.92*ao*ao;
     if(mat==6||mat==13){
       c*=.72+.14*sin(local.x*3.+2.*local.z);
       float grid=abs(fract(local.x*32.)-.5)/max(.001,fwidth(local.x*32.));
       c+=vec3(.02,.028,.041)*(1.-smoothstep(.02,.7,grid))*detail;
     }
     if(mat==9||mat==10||mat==11)c+=albedo*(1.57+.75*sin(time*4.+float(mat)));
     if(selected>=0&&selected!=assembly)c*=1.-.6*isolate;
     c*=1.08;
     c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
     pixel=vec4(pow(clamp(c,0.,1.),vec3(.47)),1.);
   }`)
   gl.linkProgram(program)
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
   return ()=>{
   gl.useProgram(program)
   const vao=gl.createVertexArray()
   gl.bindVertexArray(vao)
   gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ARRAY_BUFFER,model.bytes,gl.STATIC_DRAW)
   for(const [i,t,n,d] of [[0,gl.SHORT,false,0],[1,gl.BYTE,true,6],[2,gl.UNSIGNED_BYTE,false,9]]){
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,t,n,12,d)
   }
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.indices,gl.STATIC_DRAW)
   gl.enable(gl.DEPTH_TEST)
   const u={}
   for(const name of ['target','scale','basis','spread','selected','detail','isolate','separation','time'])u[name]=gl.getUniformLocation(program,name)
   gl.uniform3fv(u.spread,offsets.flat())
   return {mode:'webgl2',draw(m,o,k,a,t,sel,large){
     gl.viewport(0,0,canvas.width,canvas.height)
     gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
     gl.uniformMatrix3fv(u.basis,false,m)
     gl.uniform3fv(u.target,o)
     gl.uniform3f(u.scale,k*2/canvas.width,k*2/canvas.height,1)
     gl.uniform1f(u.separation,a);gl.uniform1f(u.time,t)
     gl.uniform1f(u.detail,large?1:0);gl.uniform1i(u.selected,sel);gl.uniform1f(u.isolate,large?mask:0)
     gl.drawElements(gl.TRIANGLES,model.indices.length,model.n>65535?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,0)
   }}
   }
 }
 // Indexed CPU fallback. It uses the same positions and part offsets as the GPU.
 function raster(){
   const ctx=canvas.getContext('2d')
   const {n,bytes,indices}=model
   const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
   const coords=new Float32Array(n*3),normals=new Float32Array(n*3)
   const x=new Float32Array(n),y=new Float32Array(n),z=new Float32Array(n),ao=new Float32Array(n)
   const component=new Uint8Array(n),finish=new Uint8Array(n)
   const palette=[0xe1e4df,0xadbdc6,0x242832,0x080d14,0xe5a84d,0xdda040,0x264485,0xedf4f9,0x275579,0x84ebff,0xff5025,0xffb346,0x8d9abe,0x192f64,0x9f5e1c,0xe9ecea]
   let depth,buffer,rgba
   for(let i=0;i<n;i++){
     for(let j=0;j<3;j++){
       coords[i*3+j]=data.getInt16(i*12+j*2,true)/4096
       normals[i*3+j]=data.getInt8(i*12+6+j)/127
     }
     finish[i]=bytes[i*12+9]
     ao[i]=bytes[i*12+10]/255
     component[i]=bytes[i*12+11]
   }
   return {mode:'cpu',draw(m,o,k,gap,t,sel){
     const w=canvas.width,h=canvas.height
     if(!buffer||buffer.width!==w||buffer.height!==h){
       buffer=ctx.createImageData(w,h);rgba=new Uint32Array(buffer.data.buffer);depth=new Float32Array(w*h)
     }
     depth.fill(-100);rgba.fill(0)
     for(let i=0;i<n;i++){
       const off=offsets[component[i]]
       const a=coords[i*3]+off[0]*gap-o[0],b=coords[i*3+1]+off[1]*gap-o[1],c=coords[i*3+2]+off[2]*gap-o[2]
       z[i]=m[2]*a+m[5]*b+m[8]*c
       const s=k/(1.-z[i]*.011)
       x[i]=w*.5+(m[0]*a+m[3]*b+m[6]*c)*s
       y[i]=h*.5-(m[1]*a+m[4]*b+m[7]*c)*s
     }
     for(let h0=0;h0<indices.length;h0+=3){
       const i=indices[h0],j=indices[h0+1],l=indices[h0+2]
       const x0=x[i],x1=x[j],x2=x[l],y0=y[i],y1=y[j],y2=y[l]
       const ax=x1-x0,ay=y1-y0,bx=x2-x0,by=y2-y0,det=ax*by-ay*bx
       const mat=finish[i],p=component[i]
       if(sel>=0&&sel!==p&&mask>.38)continue
       if(abs(det)<.018||det>0&&p!==3&&p!==4&&mat!==15)continue
       const top=max(0,Math.ceil(min(y0,y1,y2))),bottom=min(h-1,max(y0,y1,y2)|0)
       const left=max(0,Math.ceil(min(x0,x1,x2))),right=min(w-1,max(x0,x1,x2)|0)
       if(top>bottom||left>right)continue
       const d=det>0?-1:1
       const n1=normals[i*3]*d,n2=normals[i*3+1]*d,n3=normals[i*3+2]*d
       const nx=n1*m[0]+n2*m[3]+n3*m[6],ny=n1*m[1]+n2*m[4]+n3*m[7],nz=n1*m[2]+n2*m[5]+n3*m[8]
       const lum=max(0,-nx*.63+ny*.61+nz*.57)
       let bright=(.38+.87*lum+.13*nz)*(.37+.63*ao[i])
       if([9,10,11].includes(mat))bright=1.4
       if(sel>=0&&sel!==p&&!(sel===4&&p===3))bright*=.71
       const v=palette[mat],spec=92*min(1,max(0,ny*.38-nx*.38+nz*.842))**20
       const r=min(255,(v>>16)*bright+spec)|0
       const g=min(255,((v>>8)&255)*bright+spec+max(0,ny*9))|0
       const b=min(255,(v&255)*(bright*.87+.15)+spec+max(0,-ny*26))|0
       const packed=(255<<24)|(b<<16)|(g<<8)|r
       const du=by/det,dv=-ay/det,za=z[j]-z[i],zb=z[l]-z[i]
       for(let row=top;row<=bottom;row++){
         const dy=row-y0
         let u=((left-x0)*by-dy*bx)/det,v=(dy*ax-(left-x0)*ay)/det
         for(let f=row*w+left,end=f+right-left;f<=end;f++,u+=du,v+=dv){
           if(u<0||v<0||u+v>1)continue
           const val=z[i]+za*u+zb*v
           if(val>depth[f]){depth[f]=val;rgba[f]=packed}
         }
       }
     }
     ctx.putImageData(buffer,0,0)
   }}
 }
 const parts=get('parts').querySelectorAll('[role="group"] button'),info=get('partInfo')
 let dpr=1,fit=1,mask=0
 function resize(){
   const big=lab.open
   const w=frame.clientWidth,h=frame.clientHeight
   if(w<=0||h<=0)return
   dpr=min(devicePixelRatio||1,artist?.mode==='cpu'?1.25:2.2,sqrt((artist?.mode==='cpu'?790000:3500000)/(w*h)))
   if(!big)dpr=max(dpr,1.8)
   const x=Math.round(w*dpr),y=Math.round(h*dpr)
   if(canvas.width!==x||canvas.height!==y){
     canvas.width=x;canvas.height=y
   }
   fit=big?min(x/12.9,y/8.35):min(x/11.36,y/7.1)
 }
 function show(dt,time,pointerX,pointerY,hover,force=false){
   if(lab.open||!artist||broken||!vessel.clientWidth)return
   if(artist.mode==='cpu'){frame.classList.remove('ready');return}
   if(!force&&time-last<.037&&time>=last&&!hover)return
   last=time
   if(force||abs(frame.clientWidth*dpr-canvas.width)>3)resize()
   const rz=.025*sin(time*.58)-.048*pointerY
   const rot=multiply(Rz(rz),multiply(Ry(pointerX*.18+sin(time*.29)*.093),multiply(Rx(.078*sin(.47*time)+pointerY*.086),neutral)))
   artist.draw(matrix(rot),[0,0,0],fit,0,time,-1,false)
   frame.classList.add('ready')
 }
 function setSpin(v){
   spin=v
   const b=get('rotateShip')
   b.innerHTML=icon(v?'pause':'play')
   b.setAttribute('aria-pressed',v)
   b.setAttribute('aria-label',b.title=v?'暂停旋转':'自动旋转')
   wake()
 }
 function choose(index,immediate=false){
   if(index>0&&dismantled)split(false)
   if(index>0&&index!==part&&part>0)mask=.978
   part=index;lab.dataset.part=index
   if(!index)mask=0
   for(const [i,b] of parts.entries())b.setAttribute('aria-pressed',i===index)
   info.textContent=options[part][3]
   aim=options[part][0];zAim=options[part][1];imp=[0,0]
   target=options[part][2]
   setSpin(false)
   if(immediate||reduced.matches){mask=index?1:0;q=aim;zoom=zAim;point=target.map((x,i)=>x+offsets[max(0,sets[index])][i]*gap)}
   wake()
 }
 function split(val){
   dismantled=val
   get('explode').setAttribute('aria-pressed',val)
   const text=val?'合拢结构':'分解结构'
   get('explode').querySelector('span').textContent=text
   get('explode').setAttribute('aria-label',text)
   wake()
 }
 function wake(){
   if(lab.open&&!loop&&!document.hidden)loop=requestAnimationFrame(draw)
 }
 function draw(time){
   loop=0
   if(!lab.open||document.hidden)return
   let dt=min(.06,(time-then)*.001)||.016
   if(!busy&&artist?.mode==='cpu'&&dt<.045){wake();return}
   then=time
   const r=reduced.matches?1:1-exp(-dt*8)
   if(!reduced.matches)turn+=dt
   let fresh=false
   if(spin){
     aim=multiply(Ry(dt*.27),aim)
   }else if(!pinch.size&&hypot(...imp)>.006){
     aim=multiply(Rx(imp[1]*dt),multiply(Ry(imp[0]*dt),aim))
     imp=imp.map(x=>x*exp(-dt*4.8))
     fresh=true
   }
   if(!pinch.size)q=blend(q,aim,r)
   zoom+=(zAim-zoom)*r
   gap+=((dismantled?1:0)-gap)*r
   mask+=((part?1:0)-mask)*min(1,r*2.2)
   if(mask>.995)mask=1
   let motion=abs(zoom-zAim)+abs(Number(dismantled)-gap)+abs((part?1:0)-mask)
   const pivot=offsets[max(0,sets[part])]
   for(let j=0;j<3;j++){
     const f=target[j]+pivot[j]*gap
     point[j]+=(f-point[j])*r;motion+=abs(f-point[j])
   }
   if(artist){
     artist.draw(matrix(q),point,fit*zoom/(1.+(part?0:.245)*gap),gap,turn,sets[part],true)
     frame.classList.add('ready')
   }
   if(fresh||busy||spin||motion>.001||abs(1-Math.abs(q.reduce((s,c,i)=>s+c*aim[i],0)))>1e-7||!reduced.matches&&artist?.mode==='webgl2')wake()
 }
 function open(){
   if(lab.open)return
   get('journey').classList.add('inLab')
   lab.showModal();bay.append(frame);frame.style.transform='none';frame.classList.remove('ready')
   pinch.clear();gap=0;then=0;busy=false;split(false);choose(0,true)
   if(!artist)info.textContent=broken?'当前显示 Blender 渲染预览。':'正在装配探测器…'
   resize();wake()
 }
 function close(){
   if(!lab.open)return
   lab.close();vessel.prepend(frame);pinch.clear();busy=false
   get('journey').classList.remove('inLab')
   frame.classList.remove('ready');resize();redraw()
   vessel.focus({preventScroll:true})
 }
 vessel.onclick=()=>{location.hash='yx-01'}
 get('leave').onclick=()=>{history.replaceState(null,'','#tour');close()}
 get('align').onclick=()=>{split(false);choose(0)}
 get('rotateShip').onclick=()=>setSpin(!spin)
 get('explode').onclick=()=>{if(part)choose(0);split(!dismantled)}
 for(const [i,b] of parts.entries())b.onclick=()=>choose(i)
 lab.addEventListener('cancel',e=>{e.preventDefault();get('leave').click()})
 function distance(){const [a,b]=pinch.values();return hypot(a.x-b.x,a.y-b.y)}
 function rotate(yaw,pitch){
   q=aim=unit(multiply(Rx(pitch),multiply(Ry(yaw),q)))
   wake()
 }
 function zoomBy(k){zAim=clip(.46,zAim*k,4.6);wake()}
 bay.onpointerdown=e=>{
   if(e.button!==0)return
   bay.setPointerCapture(e.pointerId);setSpin(false)
   pinch.set(e.pointerId,{x:e.clientX,y:e.clientY})
   busy=true;imp=[0,0];dragTime=performance.now()
   bay.classList.add('dragging');wake()
 }
 bay.onpointermove=e=>{
   const a=pinch.get(e.pointerId)
   if(!a)return
   const old=pinch.size===2?distance():0,dx=e.clientX-a.x,dy=e.clientY-a.y,now=performance.now()
   a.x=e.clientX;a.y=e.clientY
   if(old>0)zoomBy(distance()/old)
   else{
     const gain=3.98/max(230,min(bay.clientWidth,bay.clientHeight))
     const k=gain*1000/clip(11,now-dragTime,80)
     rotate(dx*gain,dy*gain)
     imp=reduced.matches?[0,0]:[clip(-3.1,dx*k,3.1),clip(-3.1,dy*k,3.1)]
   }
   dragTime=now
 }
 bay.onpointerup=bay.onpointercancel=bay.onlostpointercapture=e=>{
   if(!pinch.delete(e.pointerId))return
   if(!pinch.size){busy=false;bay.classList.remove('dragging')}
   if(performance.now()-dragTime>100)imp=[0,0]
   wake()
 }
 bay.addEventListener('wheel',e=>{
   if(e.metaKey||e.ctrlKey)return
   e.preventDefault();zoomBy(exp(-clip(-230,e.deltaY*(e.deltaMode?16:1),230)*.00157))
 },{passive:false})
 bay.ondblclick=()=>{split(false);choose(0)}
 lab.addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return
   if(e.key.startsWith('Arrow')){
     e.preventDefault();setSpin(false)
     rotate(e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0,e.key==='ArrowDown'?.14:e.key==='ArrowUp'?-.14:0)
   }else if(e.key==='Home'){split(false);choose(0)}
   else if(e.key==='+'||e.key==='=')zoomBy(1.23)
   else if(e.key==='-')zoomBy(.81)
 })
 addEventListener('resize',()=>{resize();wake()})
 document.addEventListener('visibilitychange',wake)
 const retry=get('tryAgain')
 function enableControls(value){
   for(const b of [get('rotateShip'),get('explode'),get('align'),...parts])b.disabled=!value
 }
 function acquire(){
   retry.hidden=true;broken=false
   enableControls(false)
   if(lab.open)info.textContent='正在装配探测器…'
   load().then(()=>{
     enableControls(true)
     if(lab.open){choose(part);resize()}
   }).catch(()=>{
     broken=true;frame.dataset.mode='image'
     if(lab.open)info.textContent='当前显示 Blender 渲染预览。'
     retry.hidden=false
   })
 }
 retry.onclick=acquire
 acquire()
 return {show,resize,open,close,get active(){return lab.open}}
}

