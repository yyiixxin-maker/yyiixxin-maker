// CPU path for browsers without a working WebGL context.
function softwareOrrery(canvas) {
  const ctx = canvas.getContext('2d',{willReadFrequently:true}), cache = new Map()
  const {sin, cos, sqrt, max, min, abs, PI} = Math
  const turn = 2 * PI
  function surface(size) {
    const c = document.createElement('canvas')
    c.width = c.height = size
    return c
  }

  // Reading local files as pixel data may be blocked on a file:// origin.
  // Keep the globe rotatable in that case with a small tileable cloud field.
  function albedo(body, img, w) {
    if (img) {
      const c = surface(w)
      c.height = w / 2
      const g = c.getContext('2d', {willReadFrequently:true})
      try {
        g.drawImage(img, 0, 0, w, w / 2)
        return g.getImageData(0, 0, w, w / 2).data
      } catch (_) { /* use procedural colors */ }
    }
    const rgb = body.id === 'sun' ? [1,.65,.16] : body.color
    const pixels = new Uint8ClampedArray(w * w * 2)
    for (let i=0; i<pixels.length; i+=4) {
      const x=(i/4%w)*turn/w, y=(i/4/w|0)*turn/w
      const v=y+.044*sin(5*x+4*y+.7*sin(9*x+8*y))
      const k=.66+.13*cos(27*v)+.08*sin(78*v+cos(8*x))+.17*cos(4*x+18*v)
      for (let j=0;j<3;j++) pixels[i+j]=255*k*rgb[j]
    }
    return pixels
  }

  // The tilted plane projects to an ellipse. In its own x,z coordinates it
  // remains a circle, so both halves can reuse one face-on radial texture.
  const density = new Float32Array(512)
  for(let i=0; i<512; i++){
    const r = i*2.2/512
    const band = r<1.17?0:r<1.4?.32:r<1.79?.96:r<1.86?.07:r<2.08?.73:r<2.13?0:r<2.16?.29:0
    density[i]=band*(.8+.09*sin(i*.47)+.065*cos(i*2.1)+.06*sin(i*.13))
  }
  function rings(b,s,lx,ly,lz) {
    const n=640
    if(!s.ring){
      s.ring=surface(n)
      const g=s.ring.getContext('2d')
      const grad=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
      for(let i=0;i<512;i++){
        const k=1.04+.13*cos(i*.27)+.09*sin(i)
        const rgb=(b.ring===1?[248,197,136]:[196,147,255]).map(x=>x*k|0)
        grad.addColorStop(i/511,'rgba('+rgb+','+density[i]+')')
      }
      g.fillStyle=grad
      g.fillRect(0,0,n,n)
      s.shaded=surface(n)
    }
    const g=s.shaded.getContext('2d')
    g.clearRect(0,0,n,n)
    g.drawImage(s.ring,0,0)
    // A spherical body casts a half-ellipse onto its rings.
    g.save()
    g.translate(n/2,n/2)
    g.scale(n/4.4,n/4.4)
    g.rotate(Math.atan2(-lz,-lx))
    g.globalCompositeOperation='source-atop'
    g.fillStyle='rgba(9,8,20,.78)'
    g.beginPath()
    g.ellipse(0,0,1/max(.01,abs(ly)),1,0,-PI/2,PI/2)
    g.fill()
    g.restore()
  }

  function shade(b,s,n,now) {
    const sun=b.id==='sun', cp=cos(b.pole), sp=sin(b.pole)
    const ct=cos(b.tilt), st=sin(b.tilt), [a,d,lz]=b.light
    const lx=a*ct+d*st, ly=d*ct-a*st, north=ly*cp+lz*sp
    if (b.ring) rings(b,s,lx,north,lz*cp-ly*sp)
    const earth=b.earth, img=earth?.day||(b.image?.naturalWidth?b.image:null), w=earth&&n>380?2048:n>160?1024:512
    if (!s.map||s.img!==img||s.width!==w) {
      s.img=img
      s.width=w
      s.map=albedo(b,img,w)
      if(earth){
        s.night=albedo(b,earth.night,w)
        s.cloud=albedo(b,earth.weather,w)
      }
    }
    if(s.n!==n) {
      s.n=n
      s.disc=surface(n)
      s.g=s.disc.getContext('2d')
      s.frame=s.g.createImageData(n,n)
      s.z=new Float32Array(n*n)
      s.uv=new Uint32Array(n*n)
      s.pole=NaN
    }
    const project=!(abs(b.pole-s.pole)<.0008)
    const dst=s.frame.data, tex=s.map, shift=Math.floor(b.spin*w/turn), mask=w-1
    const [red,green,blue]=b.color
    for(let j=0;j<n;j++) {
      const y=1-(2*j+1)/n
      for(let i=0;i<n;i++) {
        const p=j*n+i, x=(2*i+1)/n-1, k=p*4
        if(project){
          const z2=1-x*x-y*y
          if(z2<=0)continue
          const z=s.z[p]=sqrt(z2)
          const u=(.5+Math.atan2(x,z*cp-y*sp)/turn)*w
          const v=Math.acos(max(-1,min(1,y*cp+z*sp)))/turn*w
          s.uv[p]=min(w/2-1,v|0)*w+((u|0)&mask)
          dst[k+3]=min(255,z2*n*92)
        }
        const z=s.z[p]
        if(!z)continue
        const uv=s.uv[p], t=((uv&~mask)|((uv+shift)&mask))*4
        const dot=lx*x+ly*y+lz*z
        if(earth){
          const f=min(1,max(0,dot+.08)), day=min(1,max(0,(dot+.16)*3.5)), dark=1-day
          const cloud=min(1,s.cloud[t]*.00478),land=(1-cloud)
          const city=max(0,(s.night[t]-11)*1.76)*dark*(1-.65*cloud)
          const bright=(.17+1.01*sqrt(f))*day
          const sky=(1-z)*(1-z)*(.35+.80*min(1,max(0,dot+.52)))
          const side=max(0,1-abs(dot)*2.5)
          const rim=(1-z)*(1-z)*sky
          dst[k]=(tex[t]*.53*land+235*cloud)*bright+(4+cloud*18)*dark+city+sky*41+rim*135+side*7
          dst[k+1]=((tex[t+1]*.84+10)*land+248*cloud)*bright+(9+cloud*31)*dark+city*.63+sky*95+rim*138+side*17
          dst[k+2]=((tex[t+2]*.91+31)*land+260*cloud)*bright+(18+cloud*51)*dark+city*.28+sky*172+rim*147+side*43
          continue
        }
        let light=sun?.86+.24*z:.093+1.04*sqrt(max(0,dot+.045))
        if(b.ring&&abs(north)>.001){
          const ray=-(y*cp+z*sp)/north
          if(ray>0&&ray<3.25){
            const q=sqrt(max(0,1+ray*(ray+2*dot)))
            if(q<2.2) light*=1-.55*density[q*512/2.2|0]
          }
        }
        if(b.shadow&&dot>0){
           const [sx,sy,sz,radius]=b.shadow
           const ax=sx*ct+sy*st-x,ay=sy*ct-sx*st-y,az=sz-z
           const f=ax*lx+ay*ly+az*lz
           if(f>0){
             const d=sqrt(max(0,ax*ax+ay*ay+az*az-f*f))
             const blend=min(1,max(0,.5+(radius-d)/(.028+.104*f)))
             light*=1.-.8*blend
           }
        }
        if(b.child)light*=1.-.79*b.tone
        const haze=(1-z)*(1-z)*(sun?45:34+145*max(0,dot))
        dst[k]=tex[t]*light+red*haze+4
        dst[k+1]=tex[t+1]*light+green*haze+4
        dst[k+2]=tex[t+2]*light+blue*haze+9
      }
    }
    s.g.putImageData(s.frame,0,0)
    if(project)s.pole=b.pole
    s.time=now
    s.spin=b.spin
    s.tilt=b.tilt
    s.light=b.light.slice()
  }

  function render(bodies,now,flying=false){
    ctx.clearRect(0,0,canvas.width,canvas.height)
    for(const b of bodies){
      const {x,y,r}=b, extent=r*(b.ring?2.2:1)
      if(!(r>0)||b.opacity<=0||x+extent<0||x-extent>canvas.width||y+extent<0||y-extent>canvas.height) continue
      let s=cache.get(b.id)
      if(!s){s={};cache.set(b.id,s)}
      const n=flying?(r<46?72:r<145?160:288)
          :r>220&&b.focus>.6?576:r<32?64:r<52?100:r<80?144:r<128?216:r<176?304:384
      const moved=b.shadow||!s.light||abs(b.spin-s.spin)>.002||abs(b.pole-s.pole)>.001||
        abs(b.tilt-s.tilt)>.005||b.light.some((v,i)=>abs(v-s.light[i])>.006)
      if(s.n!==n||s.img!==(b.earth?.day||(b.image?.naturalWidth?b.image:null))||
          (moved&&(now<s.time||now-s.time>=(b.focus>.5?.032:.071)))) shade(b,s,n,now)
      ctx.save()
      ctx.globalAlpha=b.opacity??1
      ctx.translate(x,y)
      ctx.rotate(-b.tilt)
      const ringHalf=front=>{
        ctx.save()
        ctx.scale(1,sin(b.pole))
        ctx.drawImage(s.shaded,0,front?320:0,640,320,-extent,front?0:-extent,2*extent,extent)
        ctx.restore()
      }
      if(b.ring)ringHalf(false)
      ctx.drawImage(s.disc,-r,-r,2*r,2*r)
      if(b.ring)ringHalf(true)
      ctx.restore()
    }
  }
  // Decode one miniature surface per interval, while still outside the system.
  function prepareMini(b,now){
    if(!b||!b.image?.naturalWidth||cache.has(b.id))return
    const s={}
    cache.set(b.id,s)
    shade(b,s,72,now)
  }
  return {render,prepareMini}
}
