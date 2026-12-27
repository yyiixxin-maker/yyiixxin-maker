const shapes={
 orbit:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.7"/><circle cx="18" cy="6" r="2.5" fill="currentColor"/><circle cx="5" cy="16" r="1.45" fill="currentColor"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1" stroke-width="2"/>',
 github:'<path fill="currentColor" stroke="none" d="M12 0a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58l-.01-2.23c-3.34.72-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.21.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.31-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23A11.4 11.4 0 0 1 12 5.8c1.02 0 2.04.14 3 .4 2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.24 2.87.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.62-5.49 5.92.44.37.82 1.1.82 2.23l-.01 3.29c0 .32.22.7.83.58A12 12 0 0 0 12 0Z"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
 reset:'<circle cx="12" cy="12" r="7.75"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/><circle cx="12" cy="12" r="1.5"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 small:'<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>',
 play:'<path fill="currentColor" d="M6 4.8Q6 3 7.7 4l12 7q1.5 1 0 2l-12 7Q6 21 6 19z"/>',
 pause:'<path d="M7 5v14m10-14v14" stroke-width="4"/>',
 drag:'<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3"/>',
 mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
 tap:'<path d="m4 3 6 17 2.6-7.4L20 10zm9 10 7.8 7.8"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 link:'<path d="M10 13a5 5 0 0 0 7 .15l3.5-3.6a5 5 0 0 0-7-7L11 5m3 6a5 5 0 0 0-7-.15l-3.5 3.6a5 5 0 0 0 7 7L13 19"/>',
 expand:'<path d="M5 12h14M12 5v14"/>',
 demo:'<rect x="2" y="3" width="20" height="18" rx="3"/><path d="m10 8 6 4-6 4z"/>'
}
Object.assign(shapes,{
 back:'<path d="m14.5 5-7 7 7 7"/>',
 forward:'<path d="m9.5 5 7 7-7 7"/>',
 light:'<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.8 1.8M18.2 18.2 20 20M20 4l-1.8 1.8M5.8 18.2 4 20"/>',
 restore:'<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>',
 ship:'<path d="M7 13 4 10l4-3 3 .2M11 17l3 3 3-4-.2-3M7 13c4-7 8-10 14-10 0 6-3 10-10 14zM7 17l-4 4 1-4"/> <circle cx="15.7" cy="8.3" r="1.7"/>'
})
function icon(which){
 return '<svg viewBox="0 0 24 24" class="icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75">'+shapes[which]+'</svg>'
}
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i))
const byId=id=>document.getElementById(id), map=byId('map'), library=byId('library'), dialog=byId('detail'), sheet=byId('sheet')
const owner='yyiixxin-maker', github='https://github.com/'+owner, baseTitle=document.title
const attr=' target="_blank" rel="noopener noreferrer"'
const art=p=>'<span class="mini'+(p.ring?' ring':'')+'"><img loading="lazy" src="space/'+p.id+'.webp" alt=""></span>'
const tags=tech=>'<div class="tags">'+tech.map(t=>'<span>'+t+'</span>').join('')+'</div>'
const system=createOrrery(select)
let filter='全部',returnView='map',timer
let current=-1,dir=1
function select(id){
  if(dialog.open){
    history.replaceState(null,'','#'+id)
    render()
  }else location.hash=id
}
function libraryView(){
 const filters=byId('filters')
 filters.replaceChildren()
 for(const name of ['全部','Python','Rust','TypeScript','Java','Go','WebAssembly']){
  const b=document.createElement('button')
  b.textContent=name;b.setAttribute('aria-pressed',filter===name)
  b.onclick=()=>{
   filter=name
   for(const btn of filters.children)btn.setAttribute('aria-pressed',btn===b)
   displayRows()
  }
  filters.append(b)
 }
 displayRows()
}
function displayRows(){
 const rows=byId('rows')
 rows.replaceChildren()
 for(const p of projects.filter(p=>filter==='全部'||p.stack.includes(filter))){
  const b=document.createElement('button')
  b.className='line'
  b.style.setProperty('--color',p.accent)
  b.innerHTML=art(p)+'<strong>'+p.name+'</strong><span class="theme">'+p.theme+'</span><span class="tech">'+p.stack.slice(0,3).join(' · ')+'</span>'+icon('expand')
  b.onclick=()=>select(p.id)
  rows.append(b)
 }
 byId('profileLine').hidden=filter!=='全部'
}
const actions=byId('actions')
const number=i=>String(i).padStart(2,'0')
function project(p){
 const url=github+'/'+p.id
 const [path,label]=p.doc
 const demo=p.demo?'<a href="./demo/'+p.id+'/index.html"'+attr+'>'+icon('demo')+p.demo+'</a>':''
 sheet.innerHTML='<div class="detailHead"><h2 id="projectName">'+p.name+'</h2><p>'+p.theme+'</p></div>'+
 tags(p.stack)+'<p class="copy">'+p.intro+'</p><div class="sample" id="sample"></div><p class="note">'+p.insight+'</p>'+
 '<a class="docLink" href="'+url+'/blob/main/'+path+'"'+attr+'>'+label+'</a>'
 actions.innerHTML=demo+'<a href="'+url+'"'+attr+'>'+icon('github')+'项目源码</a>'
 window.showExperiment(byId('sample'),p.id,p.accent)
}
function profile(){
 sheet.innerHTML='<div class="detailHead"><h2 id="projectName">'+owner+'</h2><p>关于我</p></div>'+
 tags(['后端开发','信息检索','路径优化'])+
 '<p class="copy">我从商城后端做起，把下单、搜索和配送中遇到的问题做成可以复现的实验。</p>'+
 '<div class="featured">'+[projects[2],projects[1],projects[0]].map(p=>'<button data-slug="'+p.id+'">'+art(p)+p.name+'<small>'+p.theme+'</small></button>').join('')+'</div>'+
 '<p class="note">恒星是我的个人主页仓库，记录了技术栈、公开贡献和项目进展。每颗行星都藏着一个可以上手的实验。</p>'
 actions.innerHTML='<a href="'+github+'/'+owner+'"'+attr+'>'+icon('github')+'主页仓库</a><a href="'+github+'"'+attr+'>GitHub 主页</a>'
 sheet.querySelectorAll('[data-slug]').forEach(b=>b.onclick=()=>select(b.dataset.slug))
}
const moons=byId('moons')
projects.forEach((p,i)=>{
 const b=document.createElement('button')
 b.innerHTML=art(p)
 b.style.setProperty('--color',p.accent)
 b.title=p.name
 b.setAttribute('aria-label',p.name)
 b.onclick=()=>{dir=i>current?1:-1;select(p.id)}
 moons.append(b)
})
function go(d){
 dir=d
 const i=current<0?(d>0?0:projects.length-1):(current+d+projects.length)%projects.length
 select(projects[i].id)
}
byId('prevProject').onclick=()=>go(-1)
byId('nextProject').onclick=()=>go(1)
byId('visit').onclick=()=>select(projects[0].id)
window.addEventListener('keydown',e=>{
 if(!dialog.open||e.target.matches('input,textarea')||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(e.key==='ArrowRight'?1:-1)}
})
function render(){
 const name=location.hash.slice(1)
 const p=projects.find(p=>p.id===name)
 if(p||name==='about'){
  document.body.classList.add('observing')
  const wasOpen=dialog.open
  const active=document.activeElement
  current=projects.indexOf(p)
  dialog.style.setProperty('--accent',p?.accent||'#ffcb84')
  byId('back').querySelector('span').textContent=returnView==='map'?'返回星图':'返回列表'
  byId('counter').innerHTML=p?'<strong>'+number(current+1)+'</strong> / '+number(projects.length):'个人主页'
  ;[...moons.children].forEach((b,i)=>b.setAttribute('aria-current',String(i===current)))
  if(p)project(p);else profile()
  document.title=(p?p.name:'关于我')+' · '+owner
  if(!wasOpen)dialog.showModal()
  else if(!matchMedia('(prefers-reduced-motion:reduce)').matches)
    sheet.animate([{opacity:.18,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:290,easing:'ease-out'})
  if(!wasOpen||!active?.isConnected)byId('close').focus({preventScroll:true})
  sheet.scrollTop=0
  system.setFocus(p?.id||'sun',dir)
  dir=1
  return
 }
 if(dialog.open)dialog.close()
 current=-1
 document.body.classList.remove('observing')
 const list=name==='list'
 document.title=baseTitle
 returnView=list?'list':'map'
 document.body.classList.toggle('listing',list)
 byId('listBtn').setAttribute('aria-pressed',list)
 byId('mapBtn').setAttribute('aria-pressed',!list)
 map.hidden=list;library.hidden=!list
 const intro=document.querySelector('.intro')
 if(list)library.prepend(intro)
 else document.querySelector('main').prepend(intro)
 system.overview(list)
}
function hide(){
 byId('toast').textContent=''
 history.replaceState(null,'','#'+returnView)
 render()
}
byId('close').onclick=hide
byId('back').onclick=()=>dialog.classList.contains('expanded')?system.immersive(false):hide()
dialog.addEventListener('cancel',e=>{e.preventDefault();byId('back').click()})
byId('bio').onclick=byId('profileLine').onclick=()=>select('about')
byId('mapBtn').onclick=()=>{if(!map.hidden)system.reset();select('map')}
byId('listBtn').onclick=()=>select('list')
document.querySelector('.identity').onclick=()=>system.reset()
byId('share').onclick=async()=>{
 const status=byId('toast')

 try{
   if(location.protocol==='file:')throw Error('local')
   await navigator.clipboard.writeText(location.href)
   status.textContent='项目链接已复制'
 }catch{window.prompt('复制此链接',location.href);return}
 clearTimeout(timer);timer=setTimeout(()=>status.textContent='',1900)
}
const full=byId('full')
if(!document.fullscreenEnabled)full.hidden=true
full.onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()}
 catch{full.hidden=true}
}
document.addEventListener('fullscreenchange',()=>{
 const small=!!document.fullscreenElement
 full.innerHTML=icon(small?'small':'full')
 full.setAttribute('aria-label',full.title=small?'退出全屏':'全屏')
})
window.addEventListener('hashchange',render)
libraryView();render()
