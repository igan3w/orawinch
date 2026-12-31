// Standalone controls from the Oratech guide. These seven pages have no video slots.
const actions=(host,sheet)=>{
 const q=s=>sheet.querySelector(s),all=s=>[...sheet.querySelectorAll(s)]
 const main=q('#product'), nav=q('#tabs'), standalone=host===window
 const id=main.dataset.classic, title=main.dataset.model || id
 const dlg=document.createElement('dialog')
 dlg.setAttribute('aria-label','제품 자료 크게 보기')
 dlg.innerHTML='<div class="tools"><strong></strong><button type="button" data-zoom="-1" aria-label="축소">−</button><button type="button" data-zoom="0">맞춤</button><button type="button" data-zoom="1" aria-label="확대">+</button><button type="button" data-dismiss>닫기</button></div><div class="viewport"></div>'
 sheet.append(dlg)
 const viewport=dlg.querySelector('.viewport'), caption=dlg.querySelector('strong')
 let scale=1, frame=0
 const opt={passive:true}
 const tabs=[...nav.querySelectorAll('[data-go]')]
 const active=()=>{
  frame=0
  if(!nav.offsetHeight)return
  const limit=nav.getBoundingClientRect().bottom+10
  const isEnd=standalone ? window.scrollY+innerHeight>=document.documentElement.scrollHeight-3 : host.scrollTop+host.clientHeight>=host.scrollHeight-3
  const pick=isEnd ? tabs.at(-1) : tabs.slice().reverse().find(a=>q('#'+a.dataset.go)?.getBoundingClientRect().top<=limit)||tabs[0]
  tabs.forEach(t=>t===pick?t.setAttribute('aria-current','location'):t.removeAttribute('aria-current'))
 }
 const refresh=()=>{if(!frame)frame=requestAnimationFrame(active)}
 const zoom=(n)=>{
  scale=n?Math.max(1,Math.min(5,scale+n*.5)):1
  const pic=viewport.querySelector('.frame')
  if(!pic)return
  pic.style.width=(scale*100)+'%'
  dlg.querySelector('[data-zoom="-1"]').disabled=scale<=1
  dlg.querySelector('[data-zoom="1"]').disabled=scale>=5
  dlg.querySelector('[data-zoom="0"]').textContent=scale===1?'맞춤':Math.round(scale*100)+'%'
  if(!n)viewport.scrollTo({top:0,left:0,behavior:'instant'})
 }
 async function copyArea(box,status){
  try{await navigator.clipboard.writeText(box.value);status.textContent='복사했습니다.'}
  catch{box.focus();box.select();status.textContent='선택된 글을 복사해 주세요.'}
 }
 const memo=()=>{
  const area=q('[data-memo]');if(!area)return
  const values=all('input[data-field]').filter(b=>b.value.trim()).map(b=>b.dataset.field+' : '+b.value.trim())
  const chosen=q('[data-variant-choice][aria-pressed="true"]')?.dataset.variantChoice || q('[data-plan-choice][aria-pressed="true"]')?.dataset.planChoice
  area.value=[title+' 제품 문의',chosen&&'비교 항목 : '+chosen,...values].filter(Boolean).join('\n')
  q('.local [role="status"]').textContent=''
 }
 // Keep the same variant selected across the spec and dimension sections.
 // Never substitute the nearest model where two technical sheets differ.
 const selectors={}
 const modelKeys={variant:all('[data-variant-choice]'),plan:all('[data-plan-choice]')}
 const groups={variant:all('[data-variant]'),plan:all('[data-plan]')}
 // A model selector and a dimensions selector can describe different sets
 // (e.g. CM-439 is not among the three illustrated CM dimensions).
 // Keep the unfiltered comparison available, but label the mismatch
 // above the figures. Never infer a correspondence from a similar name.
 const missingNote={}
 function explainSelection(kind,choice,use){
  if(!modelKeys[kind].length)return
  const mismatch=!!choice&&!use
  if(!mismatch&&!missingNote[kind])return
  const dims=kind==='plan'
  if(!missingNote[kind]){
   const label=document.createElement('p')
   label.className='journal-alert'
   label.setAttribute('role','status')
   q(dims?'#drawing h2':'#spec h2')?.after(label)
   missingNote[kind]=label
  }
  const note=missingNote[kind]
  note.textContent=mismatch
   ? '선택하신 ‘'+choice+'’의 '+(dims?'치수':'제원')+'는 이 표에 없습니다. 다른 모델의 수치를 대신 적용하지 마세요.'
   : ''
  note.hidden=!mismatch
 }
 function mark(kind,choice){
  const key=kind+'Choice'
  const buttons=modelKeys[kind]
  const use=buttons.some(n=>n.dataset[key]===choice)?choice:''
  for(const n of buttons)n.setAttribute('aria-pressed',String(n.dataset[key]===use))
  for(const n of groups[kind])n.hidden=!!use&&n.dataset[kind]!==use
  if(selectors[kind])selectors[kind].value=use
  explainSelection(kind,choice,use)
 }
 function choose(kind,choice,anchor){
  const ref=anchor.getBoundingClientRect().top
  mark(kind,choice)
  mark(kind==='plan'?'variant':'plan',choice)
  if(kind==='plan'){
   const delta=anchor.getBoundingClientRect().top-ref
   if(Math.abs(delta)>1)host.scrollBy({top:delta,behavior:'instant'})
  }
  memo();refresh()
 }
 for(const [kind,buttons] of Object.entries(modelKeys)){
  if(buttons.length<8)continue
  const bar=buttons[0].closest('.variant-bar')
  const sel=document.createElement('select')
  const lead=kind==='plan'?'치수를 볼 형식':'제원을 볼 형식'
  const heading=document.createElement('label')
  heading.textContent=lead
  sel.setAttribute('aria-label',lead)
  heading.append(sel)
  selectors[kind]=sel
  for(const n of buttons){
   const opt=document.createElement('option')
   opt.value=n.dataset[kind+'Choice']
   opt.textContent=opt.value||'전체 '+(buttons.length-1)+'개 형식'
   sel.append(opt)
  }
  sel.addEventListener('change',()=>choose(kind,sel.value,bar))
  bar.append(heading)
  bar.classList.add('long-series')
 }
 const click=e=>{
  const target=e.target.closest('button,a')
  if(!target)return
  const b=target.dataset
  if('go' in b){e.preventDefault();const section=q('#'+b.go);if(section)host.scrollBy({top:section.getBoundingClientRect().top-nav.getBoundingClientRect().bottom,behavior:'auto'});refresh()}
  else if('shot' in b&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&typeof dlg.showModal==='function'){
   const img=target.querySelector('.frame')?.cloneNode(true)
   if(!img)return
   e.preventDefault()
   const hi=img.querySelector('img'); hi.loading='eager'
   const big=hi.dataset.hires
   if(big&& /^\.\/studio\/art\/[a-f0-9]{20}\.webp$/.test(big))hi.src=big
   caption.textContent=img.querySelector('img').alt
   dlg.dataset.mode='photo';viewport.replaceChildren(img)
   dlg.showModal();zoom(0)
  }else if('dismiss' in b)dlg.close()
  else if('zoom' in b)zoom(Number(b.zoom))
  else if('variantChoice' in b || 'planChoice' in b){
   const kind='planChoice'in b?'plan':'variant'
   choose(kind,b[kind+'Choice'],target.closest('.variant-bar'))
  }
  else if('memoCopy' in b)copyArea(q('[data-memo]'),q('.local [role=status]'))
  else if('top' in b){host.scrollTo({top:0,behavior:'instant'});refresh()}
 }
 dlg.addEventListener('close',()=>viewport.replaceChildren())
 dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}})
 const preparePrint=()=>{for(const im of all('main img[loading="lazy"]'))im.loading='eager'}
 const onInput=e=>{if(e.target.matches('input[data-field]'))memo()}
 sheet.addEventListener('click',click)
 sheet.addEventListener('input',onInput)
 host.addEventListener('scroll',refresh,opt)
 window.addEventListener('beforeprint',preparePrint)
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null
 resize?.observe(sheet)
 memo();sheet.classList.add('interactive');refresh()
 return {refresh,destroy(){
  window.removeEventListener('beforeprint',preparePrint)
  host.removeEventListener('scroll',refresh)
  sheet.removeEventListener('click',click);sheet.removeEventListener('input',onInput)
  if(dlg.open)dlg.close()
  dlg.remove();resize?.disconnect();cancelAnimationFrame(frame)
 }}
}
function standaloneGuide(){
 const sheet=document.querySelector('.studio.journal')
 if(sheet)actions(window,sheet)
}

standaloneGuide()
