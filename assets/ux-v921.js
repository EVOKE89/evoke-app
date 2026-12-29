/* EVOKE V9.2.1 | presentation-only UX. Existing app and server own all data and permissions. */
(()=>{'use strict';
const q=(r,s)=>r?.querySelector(s)||null, all=(r,s)=>r?[...r.querySelectorAll(s)]:[];
function node(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function details(label,children,open=false){const d=node('details','ux921-disclosure');d.open=open;d.append(node('summary','',label));children.filter(Boolean).forEach(n=>d.append(n));return d;}
function link(text,href,cls='button button-outline'){const a=node('a',cls,text);a.href=href;return a;}
function btn(text,attr,value,cls='button button-outline'){const b=node('button',cls,text);b.type='button';b.dataset[attr]=value;return b;}
function mark(n,show){if(n)n.hidden=!show;}
function discover(root,searching=false){if(!root)return;const hero=q(root,'.hero-intro'),search=q(root,'.search-box'),teaser=q(root,'#swmmDiscover');if(!hero||!search)return;
 if(!q(root,'#ux921DiscoverHelp')){const intro=node('div','ux921-help-content');const legacy=['.v88-welcome-link','.journey-strip','[data-v897-discover]'].map(s=>q(root,s)).filter(Boolean);legacy.forEach(n=>intro.append(n));const help=details('New to EVOKE? Learn more', [intro]);help.id='ux921DiscoverHelp';root.append(help);const lead=q(hero,'.lead');if(lead)lead.textContent='Find local events. Save memories. Create your own digital magazine.';const head=q(hero,'h1');if(head)head.innerHTML='Find something<br><em>worth feeling.</em>';
 const mood=q(root,'.v84-discovery');if(mood){const d=details('Explore by feeling (optional)',[]);d.id='ux921Mood';mood.before(d);d.append(mood);}
 const grid=q(root,'#eventGrid'),featured=q(root,'#featuredEvent')?.closest('.section-block');if(grid&&featured){grid.closest('.section-block').after(featured);}
 const sync=q(root,'#syncStatus'),org=q(root,'#organizerSyncStatus');if(sync&&org){const d=details('Event sources and update status',[]);d.id='ux921Sources';org.after(d);d.append(sync,org);}
 const h=q(root,'#eventGrid')?.closest('.section-block')?.querySelector('h2');if(h)h.textContent='Browse events';
 const count=q(root,'#eventCount');if(count){count.setAttribute('aria-live','polite');count.setAttribute('aria-atomic','true');}
 }
 if(teaser&&teaser.previousElementSibling!==search)search.after(teaser);
 const featured=q(root,'#featuredEvent')?.closest('.section-block');mark(teaser,!searching);mark(featured,!searching);
}
function story(root,{mode='quick',onMode}={}){if(!root)return;const shell=q(root,'.form-shell'),head=q(root,'.screen-header h1');if(!shell||!head)return;
 const cards=all(shell,':scope > .form-card'),composer=q(shell,'#smartComposer'),event=q(shell,'[data-action="select-story-event"]')?.closest('.form-card'),writing=q(shell,'#storyTitle')?.closest('.form-card'),photos=q(shell,'#storyPhotoInput')?.closest('.form-card'),motion=q(shell,'#storyVideoInput')?.closest('.form-card'),design=q(shell,'.template-choices')?.closest('.form-card'),extra=q(shell,'#storyChapterList')?.closest('.form-card'),designer=q(shell,'.v62-designer'),actions=q(shell,'.form-actions');
 if(!writing||!photos||!design||!actions)return;
 const bar=node('div','ux921-mode');bar.setAttribute('role','group');bar.setAttribute('aria-label','Magazine editor mode');const quick=btn('Quick Magazine','uxMode','quick'),advanced=btn('Advanced Studio','uxMode','advanced');bar.append(quick,advanced);shell.prepend(bar);
 const guide=node('p','ux921-guide','Add a title, a few words and optional photos. Pick a style and preview your magazine.');bar.after(guide);
 const fieldIDs=['storySubtitle','storyHighlight','storyClosing'];const extraFields=fieldIDs.map(id=>q(writing,'#'+id)?.closest('.field')).filter(Boolean);
 const layout=q(design,'.layout-options')?.closest('.field'),templates=q(design,'.template-choices');const selectWrap=node('div','field ux921-quick-style');const label=node('label','','Magazine style');label.htmlFor='ux921Style';const select=node('select');select.id='ux921Style';for(const b of all(templates,'[data-template]')){const o=node('option','',q(b,':scope > strong')?.textContent||b.dataset.template);o.value=b.dataset.template;o.selected=b.getAttribute('aria-pressed')==='true';select.append(o);}selectWrap.append(label,select);templates.before(selectWrap);
 select.addEventListener('change',()=>{const b=all(templates,'[data-template]').find(b=>b.dataset.template===select.value);if(b)b.click();});
 templates.addEventListener('click',e=>{const b=e.target.closest('[data-template]');if(b)select.value=b.dataset.template;});
 const info=node('p','ux921-private','Your magazine stays private on this device until you choose to share or save it to your account.');actions.before(info);
 const preview=q(actions,'[data-action="preview-story"]');if(preview)preview.textContent='Preview magazine';const save=q(actions,'[data-action="save-story"]');if(save)save.textContent='Save draft';
 // Existing field nodes, listeners, upload controls and story draft are shared by both modes.
 function paint(next){mode=next==='advanced'?'advanced':'quick';const isQuick=mode==='quick';root.dataset.uxStoryMode=mode;head.textContent=isQuick?'Quick Magazine':'Advanced Studio';for(const b of [quick,advanced]){b.setAttribute('aria-pressed',String(b.dataset.uxMode===mode));b.classList.toggle('ux921-selected',b.dataset.uxMode===mode);}mark(guide,isQuick);mark(selectWrap,isQuick);mark(templates,!isQuick);mark(layout,!isQuick);extraFields.forEach(n=>mark(n,!isQuick));for(const n of [composer,motion,extra,designer,...cards.filter(n=>!([composer,event,writing,photos,motion,design,extra,designer].includes(n)))])mark(n,!isQuick);
 const intro=q(writing,'#storyIntro');if(intro){const l=q(writing,'label[for="storyIntro"]');if(l)l.textContent=isQuick?'Your memory or takeaway':'Introduction';}
 if(isQuick){q(writing,'h2').textContent='1. Tell your story';q(photos,'h2').textContent='2. Add photos (optional)';q(design,'h2').textContent='3. Choose a style';}else{q(writing,'h2').textContent='Give your story a title';q(photos,'h2').textContent='Bring your memories to life';q(design,'h2').textContent='Choose your visual style';}
 onMode?.(mode);}
 bar.addEventListener('click',e=>{const b=e.target.closest('[data-ux-mode]');if(b)paint(b.dataset.uxMode);});paint(mode);
}
let libOpen=new Set();
function library(root){if(!root||q(root,'.ux921-library-actions'))return;const header=q(root,'.screen-header'),plans=q(root,'#v85LibraryPlans'),cloud=q(root,'.cloud-library'),pub=q(root,'.pub-panel'),heading=q(root,':scope > .section-heading');if(!header||!heading)return;
 const title=q(header,'h1');if(title)title.textContent='My EVOKE';const sub=q(header,'p:last-child');if(sub)sub.textContent='Your magazines, plans and account in one place.';
 const actions=node('div','ux921-library-actions');actions.append(btn('Account settings','nav','profile'),link('Explore community','?community=1'));header.after(actions);
 const h=q(heading,'h2');if(h)h.textContent='My magazines';const newStory=q(heading,'[data-action="create-menu"]');if(newStory)newStory.textContent='New magazine';
 const empty=q(root,':scope > .empty-state');if(empty){const h=q(empty,'h3'),p=q(empty,'p'),b=q(empty,'button');if(h)h.textContent='Create your first magazine';if(p)p.textContent='Start with a personal memory or an event. Add a few thoughts and photos.';if(b)b.textContent='Create magazine';}
 const content=all(root,':scope > .content-section');const groups=[['plans','Saved events and plans',[plans]],['cloud','Private cloud library',[cloud]],['published','Published magazines',[pub]],['reviews','My reviews and feedback',content]];for(const [key,title,nodes] of groups){if(!nodes.some(Boolean))continue;const d=details(title,nodes,libOpen.has(key));d.addEventListener('toggle',()=>{if(!d.isConnected)return;if(d.open)libOpen.add(key);else libOpen.delete(key);});root.append(d);}
}
function eventDetail(root){if(!root||q(root,'.ux921-event-artwork'))return;const gallery=q(root,'.evoke-artwork-gallery');if(gallery){const d=details('Event artwork and source images',[gallery]);d.classList.add('ux921-event-artwork');root.append(d);}const journey=q(root,'#v85Experience'),entry=q(root,'.v90-entry');if(journey&&entry)entry.before(journey);const open=q(root,'[data-action="v90-experience"]');if(open)open.textContent='Explore & reflect';const copy=q(root,'[data-action="v90-copy"]');if(copy)copy.textContent='Copy event link';}
function profile(root){if(!root||q(root,'.ux921-profile-extra')||q(root,'.v891-portal'))return;const head=q(root,'.screen-header h1');if(head)head.textContent='Account settings';const header=q(root,'.screen-header');header?.after(btn('Back to My EVOKE','nav','library','button button-outline button-small ux921-back'));
 const cards=all(root,':scope > .cloud-panel'),org=cards.filter(n=>n.matches('[data-v897-account]')||q(n,'.v87-profile-links')),creator=cards.filter(n=>q(n,'a[href*="space"]')&&!org.includes(n));const advanced=all(root,':scope > .v83-panel,:scope > .form-card').filter(Boolean);const pilot=cards.filter(n=>q(n,'[data-nav="pilot"]'));
 for(const [title,items] of [['Organizer and business tools',org],['Privacy, storage and help',advanced],['Pilot feedback',pilot]])if(items.length){const d=details(title,items);d.classList.add('ux921-profile-extra');root.append(d);}
}
function portal(host,user,recovering){if(!user||recovering)return;const p=q(host,'.v891-portal'),hero=q(p,'.v891-hero'),work=q(p,'.v891-work');if(!p||!work)return;const auth=all(p,':scope > .cloud-panel').find(n=>n!==work);if(!auth)return;
 const d=details('Account and sign out',[auth]);d.classList.add('ux921-portal-account');work.after(d);if(hero){const intro=q(hero,'h1');if(intro)intro.textContent='Your organizer workspace';hero.classList.add('ux921-portal-hero');}p.classList.add('ux921-portal');
}
const orgStates=new WeakMap();
function organizer(root,approved){const top=q(root,'.v895-overview');if(!top||q(top,'.ux921-org-grid'))return;const groups=[['events','My events','Browse connected listings and manage your own events.',['v895-imported','v895-managed']],['promote','Promote','Create posters, QR codes and invitations.',['v901-promote']],['insights','Audience insights','Review authorized feedback and impact reports.',['v902-insights','v895-reports']],['stories','Community & stories','Manage creator requests and explore SWMM editorial tools.',['v895-requests']],['settings','Organization profile','Review your organization and approval status.',['v895-profile']]];
 const grid=node('div','ux921-org-grid');const panels=new Map();let active=orgStates.get(root)||(!approved?'settings':'events');
 const legacy=q(top,'.v895-jump');if(legacy){const d=details('All workspace links',[legacy]);top.append(d);}top.insertBefore(grid,top.querySelector('details'));
 for(const [key,title,desc,ids] of groups){const sections=ids.map(id=>q(root,'#'+id)).filter(Boolean);if(!sections.length)continue;const b=btn('','uxOrg',key,'ux921-org-tile');b.append(node('strong','',title),node('small','',desc));grid.append(b);const section=node('div','ux921-org-panel');section.dataset.uxOrgPanel=key;section.id='ux921-org-'+key;for(const el of sections)section.append(el);root.append(section);panels.set(key,section);if(key==='stories'&&approved)section.prepend(link('SWMM collective edition (check access)','?swmm=1#swmmCollective'));}
 if(approved){const sw=node('div','ux921-swmm-link');sw.append(node('strong','','SWMM 2027'),node('p','','Open the conference workspace and check your separate permissions.'),link('Open SWMM workspace','?swmm=1#swmmOrganizer'));top.append(sw);}
 function show(key,scroll=false,target){if(!panels.has(key))key=panels.keys().next().value;active=key;orgStates.set(root,key);for(const [k,p] of panels)p.hidden=k!==key;for(const b of all(grid,'button'))b.setAttribute('aria-pressed',String(b.dataset.uxOrg===key));if(scroll)(target||panels.get(key))?.scrollIntoView({block:'start',behavior:'instant'});}
 function resolve(id){for(const [key,p] of panels){const dest=all(p,'[id]').find(n=>n.id===id);if(dest){show(key,true,dest);return true;}}return false;}
 grid.addEventListener('click',e=>{const b=e.target.closest('[data-ux-org]');if(b)show(b.dataset.uxOrg,true);});legacy?.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&resolve(a.getAttribute('href').slice(1)))e.preventDefault();});
 show(active);const hash=location.hash.slice(1);if(hash)resolve(hash);
}
function decorateView(name){document.body.dataset.uxView=name;const nav=q(document,'.bottom-nav');if(!nav)return;const my=q(nav,'[data-nav="library"]'),create=q(nav,'[data-action="create-menu"]');if(my&&['profile','library'].includes(name)){my.classList.add('active');my.setAttribute('aria-current','page');}if(create&&['story','preview'].includes(name)){all(nav,'[aria-current]').forEach(n=>{n.removeAttribute('aria-current');n.classList.remove('active');});create.classList.add('active');create.setAttribute('aria-current','page');}}
window.EvokeUX921=Object.freeze({discover,story,library,profile,portal,organizer,decorateView,eventDetail});
})();
