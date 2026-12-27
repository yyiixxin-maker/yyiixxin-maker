// Analytic sphere + annulus intersections. The camera sees the actual surface normal,
// including on the dark side. All coordinates here use +Y up, +Z toward the eye.
function webglOrrery(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:true,depth:false,stencil:false,antialias:false,premultipliedAlpha:true})
  if(!gl)throw new Error('WebGL 2 unavailable')
  const program=gl.createProgram()
  function stage(type,source){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
  }
  stage(gl.VERTEX_SHADER,`#version 300 es
    uniform vec2 screen;
    uniform vec4 disc;
    out vec2 pos;
    void main(){
      vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2)-1.;
      pos=corner*disc.w;
      vec2 p=disc.xy+pos*disc.z*vec2(1.,-1.);
      gl_Position=vec4((2.*p/screen-1.)*vec2(1.,-1.),0.,1.);
    }`)
  stage(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    uniform sampler2D albedo, weather, night;
    uniform vec4 disc, pose, params, satellite;
    uniform vec3 tint, light;
    uniform float clock;
    in vec2 pos;
    out vec4 frag;
    const float tau=6.28318530718;
    float sat(float x){return clamp(x,0.,1.);}
    vec3 shoulder(vec3 c){
      vec3 top=max(c-vec3(.77),0.);
      return min(c,vec3(.77))+.23*(1.-exp(-top/.23));
    }
    float gap(float a,float b,float r,float dx){
      return smoothstep(a-dx,a+dx,r)*(1.-smoothstep(b-dx,b+dx,r));
    }
    // Concentric ice particles with a gap. Projected filter width suppresses aliasing.
    float bands(float r,float w){
      w=max(w,.0015);
      float fine = .5+.24*sin(r*198.)+.15*cos(r*425.)+.09*sin(r*931.);
      float var = mix(fine,.52,smoothstep(.004,.032,w));
      float band = .25*gap(1.17,1.38,r,w+.025)+.87*gap(1.39,1.78,r,w)
                 +.60*gap(1.83,2.12,r,w)+.16*gap(2.15,2.17,r,w);
      if(params.x>1.5)band=.34*gap(1.31,1.6,r,w)+.62*gap(1.67,1.93,r,w)+.42*gap(2.0,2.06,r,w)+.54*gap(2.17,2.188,r,w);
      return sat(band*(.76+.45*var+.095*sin(55.*r)+.05*sin(96.*r)));
    }
    void main(){
      float radius=length(pos);
      float px=1./disc.z;
      float aa=max(.00075,px*.75);
      float alpha=1.-smoothstep(1.-aa,1.+aa,radius);
      vec3 rgb=vec3(0.);
      float a=pose.x, b=pose.y;
      vec3 east=vec3(cos(a),sin(a),0.);
      vec3 north=vec3(-sin(a)*cos(b),cos(a)*cos(b),sin(b));
      vec3 towards=cross(east,north);
      float clipZ=sqrt(max(0.,1.-dot(pos,pos)));
      vec3 N=normalize(vec3(pos,clipZ));
      vec3 P=vec3(dot(N,east),dot(N,north),dot(N,towards));
      float lng=atan(P.x,P.z), lat=asin(clamp(P.y,-1.,1.));
      vec2 uv=vec2(.5+lng/tau+pose.z/tau,.5-lat*2./tau);
      vec2 dx=dFdx(uv),dy=dFdy(uv);
      dx.x-=round(dx.x);dy.x-=round(dy.x);
      vec3 map=textureGrad(albedo,uv,dx,dy).rgb;
      vec3 alb=mix(tint*.85,map,params.y);
      float lit=dot(light,N);
      float limb=1.-N.z;
      float outside=max(radius-1.,0.);
      float kind=params.z;
      if(kind==1.) {
        float phase=atan(pos.y,pos.x);
        float flame=.46+.16*sin(phase*47.+clock*.42)+.17*sin(phase*19.-clock*.31)+.22*sin(phase*182.+clock*.6);
        float filaments=textureLod(albedo,vec2(phase/tau+.014*sin(phase*15.+outside*4.),.45+outside*.32-clock*.014),1.).g;
        vec2 c=vec2(phase/tau,1.-outside*.7);
        float burst=textureLod(albedo,c+vec2(clock*.008,-.41),.7).g;
        rgb=alb*(1.15+.08*sin(phase*4.+clock*.41)*limb)+vec3(.09,.035,.012);
        rgb+=pow(limb,3.)*vec3(.42,.33,.15);
        float corona=exp(-outside*29.)*(.94+.37*burst)+exp(-outside*6.)*(.12+1.48*flame*burst)*filaments;
        corona+=smoothstep(.66,.84,filaments)*exp(-outside*13.)*(.56+.49*flame);
        vec3 aura=vec3(1.,.40+.28*corona,.06)*corona;
        frag=vec4((rgb*alpha+(1.-alpha)*aura)*pose.w,alpha*pose.w);
        return;
      }
      if(kind==4.){
        float albedo=dot(map,vec3(.35,.46,.19));
        float side=pow(sat(lit+.06),.71);
        vec3 face=mix(vec3(.028,.025,.032),vec3(.98,.91,.8),side)*(.22+.79*albedo);
        face+=tint*(.044+.21*sat(-lit))*(albedo+.18);
        face*=1.-.84*params.w;
        face+=tint*pow(limb,3.)*(.04+.27*sat(lit));
        frag=vec4(shoulder(face)*alpha,alpha)*pose.w;
        return;
      }
      if(kind==3. && params.w>.5){
        // Light reflected by open water, varying cloud coverage, night lights
        // and an optical limb. The cloud shell has a slightly greater radius.
        vec3 lunar=vec3(.007,.015,.035);
        float f=clamp(lit+.08,0.,1.);
        float daylight=smoothstep(-.16,.145,lit);
        float lowSun=1.-smoothstep(.01,.46,abs(lit));
        float sea=smoothstep(.065,.25,map.b-map.r)*(1.-smoothstep(.33,.61,map.g));
        vec3 N2=normalize(vec3(pos,sqrt(max(0.,1.0123-dot(pos,pos)))));
        vec3 C=vec3(dot(N2,east),dot(N2,north),dot(N2,towards));
        vec2 uvW=vec2(.5+atan(C.x,C.z)/tau+(pose.z+clock*.0022)/tau,.5-asin(clamp(C.y,-1.,1.))*2./tau);
        float sky=textureGrad(weather,uvW,dx,dy).r;
        vec2 off=vec2(dot(light,east),-2.*dot(light,north));
        float shadow=textureGrad(weather,uvW+.0022*off,dx,dy).g;
        float aerial=pow(max(.0,sky),.83);
        vec3 city=textureGrad(night,uv,dx,dy).rgb;
        float electric=max(0.,1.22*city.r+.21*city.g-.068);
        vec3 lights=vec3(1.,.59,.21)*pow(electric,.75)+.46*vec3(1.,.91,.74)*electric*electric;
        vec3 land=map*vec3(.57,.76,.895)+vec3(.013,.037,.086);
        land=mix(land,vec3(.009,.107,.252)+map.b*vec3(.018,.127,.33),sea);
        vec3 H=normalize(light+vec3(0.,0.,1.));
        float reflected=pow(sat(dot(N,H)),52.);
        float glint=reflected*(.74*sea+.025)*(1.-.85*aerial);
        land=land*(1.-.50*shadow)+vec3(.91,.89,.76)*glint;
        vec3 cloud=vec3(.98,1.,1.06)*(.9+.38*(sky-shadow));
        vec3 blue=vec3(.065,.36,.88);
        vec3 dusk=mix(vec3(.91,.97,1.06),vec3(1.,.72,.55),.57*lowSun);
        vec3 day=mix(land,cloud,sat(aerial*1.22))*dusk*(.19+1.17*pow(f,.66));
        vec3 dark=lunar+map*vec3(.045,.047,.074)+vec3(.08,.126,.215)*aerial;
        dark+=lights*(1.-.72*aerial)*1.36;
        vec3 face=mix(dark,day,daylight);
        float litEdge=smoothstep(-.67,.62,lit);
        face+=vec3(.11,.35,.82)*pow(limb,1.3)*(.12+.83*litEdge);
        face+=blue*vec3(.65,.73,.9)*(.28+.76*litEdge)*pow(limb,3.);
        face+=vec3(.9,.91,.92)*pow(limb,7.4)*(.16+.99*litEdge);
        face+=blue*vec3(.38,.42,.55)*lowSun*(.22+.21*daylight);
        face+=vec3(.68,.29,.06)*lowSun*pow(limb,3.)*(.20+.36*daylight);
        vec3 outer=vec3(.083,.43,1.)*(.16+1.05*litEdge);
        vec3 air=(outer*(.72*exp(-outside*79.)+.25*exp(-outside*24.)+.044*exp(-outside*9.))+
                 vec3(.58,.82,1.)*(.22+.83*litEdge)*exp(-outside*180.));
        air*=1.-smoothstep(1.22,1.345,radius);
        frag=vec4(shoulder(face)*alpha+shoulder(air)*(1.-alpha),alpha)*pose.w;
        return;
      }
      if(alpha>0.){
        vec3 normal=N;
        if(kind==2.||kind==3.) {
          // Local texture-space slopes give rocky relief grazing illumination.
          vec2 eps=vec2(.00082,.00164);
          vec3 h=vec3(.3,.55,.15);
          float nx=dot(textureGrad(albedo,uv+vec2(eps.x,0.),dx,dy).rgb-alb,h);
          float ny=dot(textureGrad(albedo,uv+vec2(0.,eps.y),dx,dy).rgb-alb,h);
          vec3 t=normalize(east*cos(lng)-towards*sin(lng));
          vec3 s=cross(N,t);
          normal=normalize(N+(-nx*t+ny*s)*params.y*(kind==2.?1.9:.39));
        }
        float k=dot(normal,light);
        float day=pow(sat(k+.045),.69);
        float ambient=.055+.07*N.z;
        float terminator=smoothstep(-.12,.1,lit);
        vec3 diff=vec3(1.064,1.036,1.023)*day;
        vec3 face=alb*(ambient+diff)+vec3(.006,.009,.025);
        if(kind==3.){
          vec3 H=normalize(light+vec3(0.,0.,1.));
          float sea=smoothstep(.04,.26,alb.b-alb.r)*(1.-smoothstep(.44,.88,alb.g));
          face+=vec3(1.,.90,.81)*(.30*sea+.008)*pow(sat(dot(normal,H)),72.)*terminator;
        }
        // Ring-plane shadow cast onto the sphere, from its local light source.
        float NL=dot(north,light);
        if(params.x>0.&&abs(NL)>.01){
          float hit=-P.y/NL;
          if(hit>0.)face*=1.-.72*bands(length(N+light*hit),.025+px*1.5);
        }
        float fres=pow(limb,2.25), air=pow(limb,4.5);
        face+=tint*((.085+.57*terminator)*fres+.30*air);
        face+=vec3(1.,.89,.76)*pow(sat(lit),2.)*pow(limb,1.48)*.55;
        float fill=sat(dot(N,normalize(vec3(-light.x,.5,-.34))));
        face+=tint*fill*.085;
        // Between the point on the primary sphere and the light, test
        // the angular radius of the companion and soften its penumbra.
        if(satellite.w>0.){
          vec3 m=satellite.xyz-N;
          float forward=dot(m,light);
          if(forward>0.){
            float d=length(m-light*forward);
            float edge=.014+forward*.052;
            float umbra=1.-smoothstep(max(0.,satellite.w-edge),satellite.w+edge,d);
            face*=1.-.86*umbra*smoothstep(.0,.16,lit);
          }
        }
        rgb=shoulder(face)*alpha;
      }
      rgb+=tint*(.1+.52*sat(lit+.12))*(1.-alpha)*(exp(-outside*41.)+.12*exp(-outside*8.));
      // Intersect a tilted ring plane. The sphere can occlude the rings,
      // and the segment from a particle toward the sun can hit the sphere.
      if(params.x>0.&&abs(north.z)>.005){
        float z=-dot(pos,north.xy)/north.z;
        vec3 point=vec3(pos,z);
        float r=length(point);
        float w=min(.045,px*.76/max(abs(north.z),.24));
        float band=bands(r,w);
        if(radius<1. && z<clipZ)band*=1.-alpha;
        float toward=dot(point,light);
        float shadow=1.;
        if(toward<0.)shadow=.16+.84*smoothstep(.86,1.12,r*r-toward*toward);
        vec3 warm=mix(vec3(.80,.56,.33),vec3(1.,.925,.79),.59+.18*sin(28.*r));
        vec3 cold=mix(vec3(.48,.3,.86),vec3(.96,.75,1.),.57+.26*sin(72.*r));
        vec3 dust=(params.x>1.5?cold:warm)*shadow*(.94+.16*sin(r*42.)+.057*cos(r*144.));
        rgb=mix(rgb,dust,band);
        alpha=band+(1.-band)*alpha;
      }
      frag=vec4(rgb,alpha)*pose.w;
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  const u={}
  for(const key of ['screen','disc','pose','params','tint','light','clock','satellite'])u[key]=gl.getUniformLocation(program,key)
  gl.uniform1i(gl.getUniformLocation(program,'night'),1)
  gl.uniform1i(gl.getUniformLocation(program,'weather'),2)
  const textures=new Map()
  function bind(image){
    if(textures.has(image)){gl.bindTexture(gl.TEXTURE_2D,textures.get(image));return}
    const t=gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D,t)
    if(image)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,175,77,255]))
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.generateMipmap(gl.TEXTURE_2D)
    textures.set(image,t)
  }
  return {render(bodies,now){
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(u.screen,canvas.width,canvas.height)
    gl.uniform1f(u.clock,now)
    for(const body of bodies){
      const {x,y,r,ring,spin,tilt,pole,opacity,light,color,id,image}=body
      const kind=id==='moon'?4:id==='sun'?1:id==='llm-learning'||id==='mall-swarm-tradeflow'?2:id==='bridge-route'?3:0
      const extent=ring?2.24:kind===1?2.0:1.35
      if(x<-extent*r||x>canvas.width+extent*r||y<-extent*r||y>canvas.height+extent*r||opacity<.002)continue
      const earth=kind===3&&body.earth
      if(earth){
        gl.activeTexture(gl.TEXTURE1);bind(earth.night)
        gl.activeTexture(gl.TEXTURE2);bind(earth.weather)
        gl.activeTexture(gl.TEXTURE0)
      }
      bind(earth?earth.day:image)
      gl.uniform4f(u.disc,x,y,r,extent)
      gl.uniform4f(u.pose,tilt,pole,spin,opacity)
      gl.uniform4f(u.params,ring,image?1:0,kind,earth?1:body.tone||0)
      gl.uniform4fv(u.satellite,body.shadow||[0,0,0,0])
      gl.uniform3fv(u.tint,color)
      gl.uniform3fv(u.light,light)
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    }
  }}
}
