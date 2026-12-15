import { readFileSync } from 'node:fs';
import { edges, layers, planned, publicDreams, rooms, spaces } from '../site/between/network.js';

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
    if(c.layer!==undefined&&!layers.some(layer=>layer.id===c.layer))fail("invalid layer "+c.id);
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
    }
    const destination = Object.entries(spaces).find(([,space]) => space.app === a.id);
    if (destination || c.space) {
      const arrival = edges.find(edge => edge.to === destination?.[0]);
      if (!arrival || !spaces[c.space]?.floor || arrival.returnTo !== c.space ||
          destination[1].layer !== c.layer || !str(c.saveOwner) || !id(a.kind) || a.status !== 'open')
        fail('invalid spatial contract ' + a.id);
    }
    claim(a.id+"-name");claim(a.id+"-description");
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
  const e = escapeHtml;
  const entry = app => {
    const category = r.categories.find(c => c.id === app.category);
    const destination = category.space ? ` data-world="${e(app.id)}" data-return="${e(category.space)}" data-kind="${e(app.kind)}" data-owner="${e(category.saveOwner)}"` : '';
    return `<li data-index-entry>
    <a href="${e(app.href)}" data-portal-app="${e(app.id)}"${destination}${app.ariaLabel ? ` aria-label="${e(app.ariaLabel)}"` : ` aria-labelledby="${e(app.id)}-name"`} aria-describedby="${e(app.id)}-description">
      <strong id="${e(app.id)}-name"${app.lang ? ` lang="${e(app.lang)}"` : ''}>${e(app.title)}</strong>
      <span id="${e(app.id)}-description">${e(app.description)}</span>
    </a>
  </li>`;
  };
  const nav = `<nav class="legacy-index-links" aria-label="应用分区">${r.categories.map(c =>
    `<a href="#${e(c.id)}" data-index-layer="${e(c.layer ?? 'L0')}">${e(c.title)}</a>`).join('')}</nav>`;
  const sections = r.categories.map(c => {
    const items = r.apps.filter(app => app.category === c.id);
    const content = c.layout === 'groups' ? c.groups.map(g => `<section aria-labelledby="${e(g.id)}-title">
      <h4 id="${e(g.id)}-title" class="visually-hidden">${e(g.title)}</h4>
      <ul class="index-list">${items.filter(app => app.group === g.id).map(entry).join('')}</ul>
    </section>`).join('') : `<ul class="index-list">${items.map(entry).join('')}</ul>`;
    return `<section id="${e(c.id)}" data-index-group data-index-layer="${e(c.layer ?? 'L0')}" aria-labelledby="${e(c.id)}-title">
      <h3 id="${e(c.id)}-title">${e(c.title)}</h3>
      ${content}
    </section>`;
  }).join('\n');
  const roomsList = rooms.map(([id, room]) => `<li data-index-entry>
    <a href="#space=${e(id)}" data-arrival="${e(id)}">
      <strong>${e(room.name)}</strong><span lang="en">${e(room.english)}</span>
    </a>
  </li>`).join('');
  const valley = spaces.valley;
  const stops = publicDreams.map(({ id }) => {
    const world = id === "train" ? valley : spaces[id];
    const routeId = id === "train" ? "valley" : id;
    const route = edges.find(edge => edge.to === routeId);
    return `<li data-index-entry><a href="${e(world.href)}" data-world="${routeId}" data-return="${route.returnTo}" data-kind="${world.kind}" data-owner="${world.saveOwner}"><strong>${e(world.name)}</strong><span>${e(world.description)}</span></a></li>`;
  }).join('');
  const spaceEntries = `<section data-index-group data-index-layer="L0">
    <h3>开放空间</h3><ul class="index-list">${roomsList}</ul>
  </section>
  <section data-index-group data-index-layer="${e(valley.layer)}">
    <h3>Central Station · Dream Atlas</h3><ul class="index-list">${stops}</ul>
  </section>` + layers.map(layer => `<section data-index-group data-index-layer="${e(layer.id)}">
    <h3>${e(layer.name)}规划</h3><ul class="index-list">${planned.filter(item => item.layer === layer.id).map(item =>
      `<li data-index-entry><strong>${e(item.name)}</strong><span>规划中 · 未开放</span></li>`).join('')}</ul>
  </section>`).join('');
  const content = {
    '<!-- PORTAL_NAV -->': nav,
    '<!-- PORTAL_SECTIONS -->': sections,
    '<!-- SPATIAL_ENTRIES -->': spaceEntries
  };
  for (const [marker, markup] of Object.entries(content)) {
    if (template.split(marker).length !== 2) throw new Error("Invalid portal template: " + marker);
    template = template.replace(marker, () => markup);
  }
  return template;
}

export function loadPortal() {
  const registry = JSON.parse(readFileSync(new URL('../portal/apps.json', import.meta.url), 'utf8'));
  const template = readFileSync(new URL('../portal/index.template.html', import.meta.url), 'utf8');
  return { registry: validateRegistry(registry), html: renderPortal(registry, template) };
}
