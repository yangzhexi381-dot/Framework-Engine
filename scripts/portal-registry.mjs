import { readFileSync } from 'node:fs';

function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

export function validateRegistry(r){
  const fail=m=>{throw new Error("Portal registry: "+m)};
  const id=v=>typeof v==="string"&&/^[a-z][a-z0-9-]*$/.test(v);
  const str=v=>typeof v==="string"&&v.trim().length>0;
  const local=v=>str(v)&&/^\.\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)*(?:\/|\.html|\.webp|\.jpg|\.svg)?(?:\?[a-z0-9_-]+=[a-z0-9_-]+)?(?:#[a-z0-9_./-]+)?$/i.test(v);
  const external=v=>str(v)&&/^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::[0-9]+)?(?:\/[^\s\\]*)?$/i.test(v);
  if(!r||r.schemaVersion!==1||!Array.isArray(r.categories)||!Array.isArray(r.apps))fail("unsupported schema");
  const categories=new Map(),groups=new Set(),apps=new Map(),domIds=new Set(["main"]);
  const claim=v=>{if(domIds.has(v))fail("duplicate DOM id "+v);domIds.add(v)};
  for(const c of r.categories){
    if(!id(c.id)||!str(c.title)||!["worlds","groups","list"].includes(c.layout)||categories.has(c.id))fail("invalid category "+c.id);
    claim(c.id);claim(c.id+"-title");categories.set(c.id,c);
    if(c.layout==="groups"){
      if(!Array.isArray(c.groups)||!c.groups.length)fail("missing groups "+c.id);
      for(const g of c.groups){if(!id(g.id)||!str(g.title)||groups.has(g.id))fail("invalid group "+g.id);groups.add(g.id);claim(g.id+"-title")}
    }else if(c.groups!==undefined)fail("unexpected groups "+c.id);
    if(c.subtitle!==undefined&&!str(c.subtitle))fail("invalid subtitle "+c.id);
  }
  for(const a of r.apps){
    const c=categories.get(a.category);
    if(!id(a.id)||apps.has(a.id)||!c||!str(a.title)||!str(a.description))fail("invalid app "+a.id);
    if(a.launch==="local"?!local(a.href):a.launch==="external"?!external(a.href):true)fail("invalid launch "+a.id);
    if(c.layout==="groups"?!c.groups.some(g=>g.id===a.group):a.group!==undefined)fail("invalid group for "+a.id);
    if(a.lang!==undefined&&!/^[a-z]{2}(?:-[A-Z]{2})?$/.test(a.lang))fail("invalid lang "+a.id);
    if(a.role!==undefined&&(a.role!=="hub"||c.layout!=="worlds"))fail("invalid role "+a.id);
    if(c.layout==="worlds"&&a.role!=="hub"){
      if(!local(a.cover)||!/\.(webp|jpg|svg)$/.test(a.cover)||!id(a.theme)||!str(a.ariaLabel))fail("invalid world presentation "+a.id);
    }else if(c.layout!=="worlds"){claim(a.id+"-name");claim(a.id+"-description")}
    apps.set(a.id,a);
  }
  for(const c of categories.values()){
    const items=r.apps.filter(a=>a.category===c.id);
    if(!items.length)fail("empty category "+c.id);
    if(c.layout==="worlds"&&(items.filter(a=>a.role==="hub").length!==1||items.length<2))fail("worlds require one hub and at least one world");
    if(c.layout==="groups")for(const g of c.groups)if(!items.some(a=>a.group===g.id))fail("empty group "+g.id);
  }
  for(const a of apps.values()){
    const seen=new Set([a.id]);let current=a;
    while(current.parent!==undefined){const p=apps.get(current.parent);if(!p||seen.has(p.id))fail("missing or cyclic parent for "+a.id);seen.add(p.id);current=p}
  }
  return r;
}

export function renderPortal(r,template){
  validateRegistry(r);
  const e=escapeHtml;
  const lang=a=>a.lang?' lang="'+e(a.lang)+'"':'';
  const tags = {
    cf: ['LAB-01 // KNOWLEDGE ATLAS', 'atlas'],
    literature: ['LAB-02 // PAPER READER', 'paper'],
    traitor: ['ARCHIVE // MULTI-ENDING', 'folder']
  };
  const entry=a=>`<li>
  <a href="${e(a.href)}" data-portal-app="${e(a.id)}" aria-labelledby="${a.id}-name" aria-describedby="${a.id}-description">
    ${tags[a.id] ? `<span class="entry-meta"><span class="entry-icon ${tags[a.id][1]}" aria-hidden="true"></span><span lang="en">${tags[a.id][0]}</span></span>` : ''}
    <span class="entry-title" id="${a.id}-name"${lang(a)}>${e(a.title)}</span>
    <span class="entry-detail" id="${a.id}-description">${e(a.description)}</span>
    <span class="entry-arrow" aria-hidden="true">↗</span>
  </a>
</li>`;
  const nav=r.categories.map(c=>`<a href="#${c.id}">${e(c.title)}</a>`).join("\n        ");
  const sections=r.categories.map(c=>{
    const items=r.apps.filter(a=>a.category===c.id);
    if(c.layout==="worlds"){
      const hub=items.find(a=>a.role==="hub");
      const cards=items.filter(a=>a!==hub).map(a=>`<a class="world ${e(a.theme)}" href="${e(a.href)}" aria-label="${e(a.ariaLabel)}">
  <img src="${e(a.cover)}" alt="" width="960" height="492" loading="lazy" decoding="async">
  <div class="world-copy"><h3${lang(a)}>${e(a.title)}</h3><p>${e(a.description)}</p></div>
  <span class="play" aria-hidden="true"><span class="triangle"></span>进入世界 <span aria-hidden="true">→</span></span>
</a>`).join("\n");
      return `<section id="${c.id}" aria-labelledby="${c.id}-title">
  <div class="section-head"><div><h2 id="${c.id}-title">${e(c.title)}</h2>${c.subtitle?`<p>${e(c.subtitle)}</p>`:""}</div><a class="subtle-button" href="${e(hub.href)}" data-portal-app="${e(hub.id)}">${e(hub.description)}</a></div>
  <div class="world-grid">${cards}</div>
</section>`;
    }
    const groupContent=c.layout==="groups"?`<div class="project-groups">${c.groups.map(g=>`<section class="project-group" aria-labelledby="${g.id}-title">
  <h3 id="${g.id}-title">${e(g.title)}</h3>
  <ul class="entry-list">${items.filter(a=>a.group===g.id).map(entry).join("\n")}</ul>
</section>`).join("\n")}</div>`:`<ul class="entry-list story-list">${items.map(entry).join("\n")}</ul>`;
    return `<section id="${c.id}" class="project-section${c.layout==="list"?" stories":""}" aria-labelledby="${c.id}-title">
  <div class="section-head"><h2 id="${c.id}-title">${e(c.title)}</h2><p lang="en">${c.id === "chemistry" ? "Chemistry &amp; Literature" : c.id === "stories" ? "Interactive Narrative" : ""}</p></div>
  ${groupContent}
</section>`;
  }).join("\n\n");
  for(const marker of ["<!-- PORTAL_NAV -->","<!-- PORTAL_SECTIONS -->"])if(template.split(marker).length!==2)throw new Error("Invalid portal template: "+marker);
  return template.replace("<!-- PORTAL_NAV -->",()=>nav).replace("<!-- PORTAL_SECTIONS -->",()=>sections);
}

export function loadPortal() {
  const registry = JSON.parse(readFileSync(new URL('../portal/apps.json', import.meta.url), 'utf8'));
  const template = readFileSync(new URL('../portal/index.template.html', import.meta.url), 'utf8');
  return { registry: validateRegistry(registry), html: renderPortal(registry, template) };
}
