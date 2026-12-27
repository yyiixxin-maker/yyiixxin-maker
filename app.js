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
function icon(which){
 return '<svg viewBox="0 0 24 24" class="icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75">'+shapes[which]+'</svg>'
}
document.querySelectorAll('[data-i]').forEach(i=>i.outerHTML=icon(i.dataset.i))
const byId=id=>document.getElementById(id), map=byId('map'), library=byId('library'), dialog=byId('detail'), sheet=byId('sheet')
const owner='yyiixxin-maker', github='https://github.com/'+owner, baseTitle=document.title
const attr=' target="_blank" rel="noopener noreferrer"'
const art=p=>'<span class="mini'+(p.ring?' ring':'')+'"><img src="space/'+p.id+'.webp" alt=""></span>'
const tags=tech=>'<div class="tags">'+tech.map(t=>'<span>'+t+'</span>').join('')+'</div>'
const system=createOrrery(select)
let filter='全部',returnView='map',timer
function select(id){location.hash=id}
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
function project(p){
 const url=github+'/'+p.id
 const [path,label]=p.doc
 const demo=p.demo?'<a href="./demo/'+p.id+'/index.html"'+attr+'>'+icon('demo')+p.demo+'</a>':''
 sheet.innerHTML='<div class="detailHead">'+art(p)+'<div><h2>'+p.name+'</h2><p>'+p.theme+'</p></div></div>'+
 tags(p.stack)+'<p class="copy">'+p.intro+'</p><div class="sample" id="sample"></div><p class="note">'+p.insight+'</p>'+
 '<a class="docLink" href="'+url+'/blob/main/'+path+'"'+attr+'>'+label+'</a><div class="actions">'+demo+'<a href="'+url+'"'+attr+'>'+icon('github')+'项目源码</a></div>'
 window.showExperiment(byId('sample'),p.id,p.accent)
}
function profile(){
 sheet.innerHTML='<div class="detailHead">'+art({id:'sun',ring:true})+'<div><h2>'+owner+'</h2><p>关于我</p></div></div>'+
 tags(['后端开发','信息检索','路径优化'])+
 '<p class="copy">我从商城后端做起，把下单、搜索和配送中遇到的问题做成可以复现的实验。</p>'+
 '<div class="featured">'+[projects[2],projects[1],projects[0]].map(p=>'<button data-slug="'+p.id+'">'+art(p)+p.name+'<small>'+p.theme+'</small></button>').join('')+'</div>'+
 '<p class="note" style="margin-top:18px">星系中心是我的个人主页仓库。这里汇集了项目入口、技术栈和公开贡献记录，周围的八颗行星各自对应一个项目。</p>'+
 '<div class="actions"><a href="'+github+'/'+owner+'"'+attr+'>'+icon('github')+'主页仓库</a><a href="'+github+'"'+attr+'>GitHub 主页</a></div>'
 sheet.querySelectorAll('[data-slug]').forEach(b=>b.onclick=()=>select(b.dataset.slug))
}
function render(){
 const name=location.hash.slice(1)
 const p=projects.find(p=>p.id===name)
 if(p||name==='about'){
  system.pause(true)
  dialog.style.setProperty('--accent',p?.accent||'#ccb7ff')
  if(p)project(p);else profile()
  document.title=(p?p.name:'关于我')+' · '+owner
  if(!dialog.open)dialog.showModal()
  byId('close').focus({preventScroll:true})
  dialog.scrollTop=0
  return
 }
 if(dialog.open)dialog.close()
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
 system.pause(list)
}
function hide(){history.replaceState(null,'','#'+returnView);render()}
byId('close').onclick=hide
dialog.addEventListener('cancel',e=>{e.preventDefault();hide()})
dialog.addEventListener('click',e=>{if(e.target===dialog)hide()})
byId('bio').onclick=byId('profileLine').onclick=()=>select('about')
byId('mapBtn').onclick=()=>{if(!map.hidden)system.reset();select('map')}
byId('listBtn').onclick=()=>select('list')
document.querySelector('.identity').onclick=()=>system.reset()
byId('share').onclick=async()=>{
 const status=byId('toast')
 dialog.append(status)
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
