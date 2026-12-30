/* محرك قوالب واجهة v2: يعرض قوالب المسودات كما هي (sc-for / sc-if / {{مسار}}) ويحدّث الصفحة بالفروق فقط.
   لا يقيّم أي شيفرة من القالب: المسارات تُقرأ من كائن القيم فقط، والنقرات تُربط بدوال تأتي من الشيفرة. */
(()=>{
'use strict';
/* ثيم اليوم (day-theme.js) يلوّن قيم الخصائص عند الرسم إن كان مفعّلًا؛ المحرك نفسه لا يخزّن ولا يتصل. */
const paint=value=>window.BestCareDayTheme?window.BestCareDayTheme.paint(value):value;
const SVG_NS='http://www.w3.org/2000/svg';
const lookup=(expr,scope)=>{
  const key=String(expr).trim();
  if(key==='true')return true;if(key==='false')return false;
  if(/^-?\d+(\.\d+)?$/.test(key))return Number(key);
  let value=scope;
  for(const part of key.split('.')){if(value===null||value===undefined)return undefined;value=value[part]}
  return value;
};
const fill=(text,scope)=>String(text).replace(/\{\{\s*([^}]+?)\s*\}\}/g,(_,expr)=>{const value=lookup(expr,scope);return value===null||value===undefined?'':String(value)});
const single=text=>{const m=/^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/.exec(text);return m?m[1]:''};
function build(node,scope,acts,out,svg){
  if(node.nodeType===3){const text=fill(node.nodeValue,scope);if(text)out.push(document.createTextNode(text));return}
  if(node.nodeType!==1)return;
  const tag=node.localName;
  if(tag==='sc-for'){
    const list=lookup(single(node.getAttribute('list')),scope),name=node.getAttribute('as')||'item';
    (Array.isArray(list)?list:[]).forEach(item=>{const inner=Object.create(scope);inner[name]=item;node.childNodes.forEach(child=>build(child,inner,acts,out,svg))});
    return;
  }
  if(tag==='sc-if'){if(lookup(single(node.getAttribute('value')),scope))node.childNodes.forEach(child=>build(child,scope,acts,out,svg));return}
  if(tag==='x-dc'){node.childNodes.forEach(child=>build(child,scope,acts,out,svg));return}
  if(tag==='helmet'||tag==='script'||tag==='link'||tag==='style')return;
  const inSvg=svg||tag==='svg';
  const el=inSvg?document.createElementNS(SVG_NS,node.tagName.toLowerCase()==='svg'?'svg':node.tagName):document.createElement(tag);
  for(const attr of node.attributes){
    const name=attr.name;
    if(name.startsWith('hint-'))continue;
    if(name.startsWith('on')){
      if(name==='onclick'){const fn=lookup(single(attr.value),scope);if(typeof fn==='function'){acts.push(fn);el.setAttribute('data-act',String(acts.length-1))}}
      continue;
    }
    el.setAttribute(name,paint(fill(attr.value,scope)));
  }
  const kids=[];node.childNodes.forEach(child=>build(child,scope,acts,kids,inSvg));
  kids.forEach(kid=>el.appendChild(kid));
  out.push(el);
}
function morph(parent,fresh){
  const current=[...parent.childNodes];
  fresh.forEach((next,index)=>{
    const old=current[index];
    if(!old){parent.appendChild(next);return}
    if(old.nodeType!==next.nodeType||old.nodeName!==next.nodeName){parent.replaceChild(next,old);return}
    if(next.nodeType===3){if(old.nodeValue!==next.nodeValue)old.nodeValue=next.nodeValue;return}
    for(const attr of [...old.attributes])if(!next.hasAttribute(attr.name))old.removeAttribute(attr.name);
    for(const attr of next.attributes)if(old.getAttribute(attr.name)!==attr.value)old.setAttribute(attr.name,attr.value);
    /* data-keep: عنصر يحتضن عناصر حية من الصفحة (حقول إدخال حقيقية) فلا تُمس محتوياته */
    if(!old.hasAttribute('data-keep'))morph(old,[...next.childNodes]);
  });
  for(let index=current.length-1;index>=fresh.length;index--)current[index].remove();
}
function mount(container,html,values){
  const template=document.createElement('template');template.innerHTML=html;
  let acts=[];
  container.addEventListener('click',event=>{
    const target=event.target.closest('[data-act]');if(!target||!container.contains(target))return;
    const fn=acts[Number(target.getAttribute('data-act'))];if(typeof fn==='function')fn(event,target);
  });
  const update=()=>{
    const nextActs=[],out=[];
    let scope;try{scope=values()||{}}catch(error){console.error('v2 values failed',error);return}
    template.content.childNodes.forEach(node=>build(node,scope,nextActs,out,false));
    acts=nextActs;morph(container,out);
  };
  update();
  return {update};
}
window.BestCareEngine=Object.freeze({mount});
})();
