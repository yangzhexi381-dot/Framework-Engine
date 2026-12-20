// One explicit choice per browser. With no choice keep each edition's original language.
(()=>{
  const key='fe.language.v1', choices=['zh','en'];
  let current='';
  try { current=localStorage.getItem(key)||'' } catch {}
  if(!choices.includes(current))current='';
  const lexicon={zh:new Map(),en:new Map()},rules=[],memory=new WeakMap();
  const attrs=['aria-label','placeholder','title','alt'];
  const skip='script,style,code,textarea,pre,[contenteditable],[translate=no],#archive-reading,#archive-shelf,#lines,#reader,.endless-reader__scroll,.endless-reader__contents nav,.endless-reader__location,.fe-language';
  const clean=s=>s.trim().replace(/\s+/g,' ');
  function add(pairs,rule){
    for(const [zh,en] of pairs){
      if(!zh||!en)continue;
      lexicon.en.set(clean(zh),en);
      lexicon.zh.set(clean(en),zh);
    }
    if(rule)rules.push(rule);
  }
  function translate(text,lang=current){
    if(!lang||!text)return text;
    const source=clean(text);
    if(!source||!/[a-zA-Z\u3400-\u9fff]/.test(source))return text;
    let result=lexicon[lang].get(source);
    if(!result)for(const rule of rules){
      const candidate=rule(source,lang);
      if(candidate&&candidate!==source){result=candidate;break}
    }
    return result?text.replace(text.trim(),()=>result):text;
  }
  function localize(node,attr){
    const value=attr?node.getAttribute(attr):node.data;
    if(!value)return;
    const saved=memory.get(node)?.[attr];
    const original=saved?.display===value?saved.original:value;
    const display=translate(original);
    if(display===value)return;
    if(!memory.has(node))memory.set(node,{});
    memory.get(node)[attr]={original,display};
    if(attr)node.setAttribute(attr,display);
    else node.data=display;
  }
  function scan(node){
    if(node.nodeType===3){
      if(node.parentElement&&!node.parentElement.closest(skip))localize(node,'');
    }else if(node.nodeType===1&&!node.matches(skip)){
      for(const name of attrs)if(node.hasAttribute(name))localize(node,name);
      for(const child of node.childNodes)scan(child);
    }
  }
  const observer=new MutationObserver(records=>{
    for(const record of records){
      const n=record.target;
      if(!n.isConnected)continue;
      if(record.type==='characterData')scan(n);
      else if(!n.closest(skip)){
        if(record.type==='attributes')localize(n,record.attributeName);
        else for(const child of record.addedNodes)if(child.isConnected)scan(child);
      }
    }
  });
  function render(){
    observer.disconnect();
    for(const el of document.querySelectorAll('.fe-language'))el.value=current;
    if(!current)return;
    document.documentElement.lang=current==='zh'?'zh-CN':'en';
    document.documentElement.dataset.feLanguage=current;
    scan(document.documentElement);
    observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributeFilter:attrs});
  }
  function select(lang,persist=true){
    if(!choices.includes(lang))return;
    current=lang;
    if(persist)try{localStorage.setItem(key,lang)}catch{}
    render();
    dispatchEvent(new CustomEvent('fe-language',{detail:current}));
  }
  window.feLanguage={add,translate,select,get current(){return current}};
  addEventListener('storage',e=>{if(e.key===key)select(e.newValue,false)});
  function start(){
    const css=document.createElement('style');
    css.textContent=`
    select.fe-language{box-sizing:border-box;display:inline-block;position:relative;z-index:4;pointer-events:auto;
      font:500 13px/1.3 system-ui,sans-serif;letter-spacing:normal;text-transform:none;width:auto;max-width:110px;
      height:38px;min-height:38px;margin:6px 0;padding:0 8px;color:#f4f5ed;background:#20302eee;
      border:1px solid #bbc6b877;border-radius:7px;cursor:pointer;color-scheme:dark;appearance:auto}
    select.fe-language:focus-visible{outline:2px solid #e4be83;outline-offset:2px}
    .spatial-controls>select.fe-language{position:absolute;top:46px;left:0;border-radius:0;background:#f4f6ef;color:#243831;color-scheme:light}
    .spatial-controls:has(details[open])>select.fe-language{visibility:hidden}
    body>select.fe-language{position:fixed;top:max(8px,env(safe-area-inset-top));right:12px;z-index:100}
    body:has(#stage:not([hidden]))>select.fe-language{display:none}
    #welcome .fe-language,#menu .fe-language,#intro .fe-language{margin-inline-start:8px}
    [data-fe-language] #app .translation,[data-fe-language] #app .intro>p:first-child,
    [data-fe-language] [data-arrival]>span[lang=en],
    [data-fe-language] #location-english,[data-fe-language] #cover .en{display:none}
    [data-fe-language] .space-panel{overflow-wrap:anywhere}
    [data-fe-language="zh"] main#menu h1{display:flex;flex-direction:row-reverse;justify-content:flex-end;align-items:baseline;gap:.15em}
    [data-fe-language="zh"] #welcome h1{line-height:1.05;letter-spacing:.02em;font-size:clamp(55px,14vw,130px)}
    body:has(>#app) .mast-right{flex-wrap:wrap}
    .mast-right select.fe-language{margin:0}
    [data-fe-language] .map-plan button{white-space:normal;overflow-wrap:anywhere}
    @media(max-width:480px){[data-fe-language] .spatial-controls>a,[data-fe-language] .spatial-hud summary{font-size:12px;padding:6px}}
    `;
    document.head.append(css);
    for(const parent of document.querySelectorAll('.spatial-controls,.index-header>div,.archive-header>div,#cover section,#menu .panel,#intro .panel,#settingsPanel,#welcome .intro,main#menu,div#settings,.departures-body,dialog#menu,body:has(>#app),body:has(>main:not(#world)>canvas#view)')){
      const control=document.createElement('select');
      control.className='fe-language';
      control.setAttribute('aria-label','语言 / Language');
      control.translate=false;
      for(const [value,label] of [['','中 / EN'],['zh','中文'],['en','English']]){
        const option=new Option(label,value);
        option.disabled=!value;
        control.add(option);
      }
      control.onchange=()=>select(control.value);
      control.onkeydown=e=>e.stopPropagation();
      const mount=parent===document.body?document.querySelector('#app .mast-right'):null;
      (mount||parent).append(control);
    }
    render();
  }
  if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',start,{once:true});
  else queueMicrotask(start);
})();
