// The interface is written in Spanish and shown in Spanish or English. Text is
// translated as it reaches the page, before it is painted. Shared with Studio.
const LANG=(localStorage.language||(/^(es|ca|gl|eu)\b/i.test(navigator.language)?'es':'en'))==='es'?'es':'en'
const LOCALE=LANG==='es'?'es-ES':/^en/i.test(navigator.language)?navigator.language:'en-GB'
document.documentElement.lang=LANG
function tr(text){
 if(LANG==='es'||!text)return text
 const [,before,core,after]=/^(\s*)([^]*?)(\s*)$/.exec(text)
 if(!core)return text
 let out=Object.prototype.hasOwnProperty.call(EN,core)?EN[core]:null
 for(const [pattern,to] of EN_PATTERNS){
  if(out!==null)break
  const found=pattern.exec(core)
  if(found)out=to.replace(/\$(\d)/g,(_,n)=>tr(found[n]||''))
 }
 // Lines made of parts, such as "3 elegidos · Hora"
 if(out===null){
  const parts=core.split(/(\s+[·/]\s+|\s{3,}|: )/)
  out=parts.length>1?parts.map((s,i)=>i%2?s:tr(s)).join(''):core
 }
 return before+out+after
}
if(LANG!=='es'){
 const names=['data-value','data-heading','aria-label','title','placeholder','alt']
 const attributes=el=>{for(const name of names){
  const value=el.getAttribute(name),next=value&&tr(value)
  if(next!==value)el.setAttribute(name,next)
 }}
 const visit=node=>{
  if(node.nodeType===3){
   const next=/^(SCRIPT|STYLE)$/.test(node.parentNode?.tagName)?node.data:tr(node.data)
   if(next!==node.data)node.data=next
  }else if(node.nodeType===1){attributes(node);node.childNodes.forEach(visit)}
 }
 const observer=new MutationObserver(list=>{
  for(const m of list){
   if(m.type==='childList')m.addedNodes.forEach(visit)
   else if(m.type==='attributes')attributes(m.target)
   else visit(m.target)
  }
  observer.takeRecords()
 })
 visit(document.documentElement)
 observer.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:names})
 const ask=window.confirm.bind(window)
 window.confirm=text=>ask(tr(text))
}
