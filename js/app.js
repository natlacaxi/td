import{R}from'./realtime.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],LS=localStorage;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DEF={size:56,speed:6,color:'#ffffff',bg:'#000000',font:'-apple-system,system-ui,sans-serif',align:'center',mirror:false,guide:true,bold:true,tDir:'up',tMin:5,tSec:0,tShow:true,tSize:18,tWarn:30,tEnd:true,tStop:false,tSync:true};
const saved=JSON.parse(LS.dnwCfg||'{}'),cfg={...DEF,...saved};
if(saved.tDur!=null&&saved.tMin==null){cfg.tMin=Math.floor(saved.tDur);cfg.tSec=Math.round(saved.tDur%1*60)}delete cfg.tDur;
let code=LS.dnwCode,name=LS.dnwName,ID=LS.dnwId||(LS.dnwId=crypto.randomUUID().slice(0,8));
let dev={},texts={},inbox={},sess={},target=LS.dnwTarget||null,editId=null,mode='in',nc=null,presOn=null,wl,run=false,pos=0,last=0,lr=-1,idle,q={},qt,rl='',ip;
const ua=navigator.userAgent,kind=()=>/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)?'tablette':/Mobi|iPhone|Android/i.test(ua)?'téléphone':'ordinateur';
const TYPE={tablette:'Tablette',téléphone:'Téléphone',ordinateur:'Ordinateur'};
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2800)}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

// Installation PWA
const showInst=()=>$$('.inst').forEach(b=>b.classList.remove('hidden'));
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;showInst()});
addEventListener('appinstalled',()=>$$('.inst').forEach(b=>b.classList.add('hidden')));
if(/iPad|iPhone|iPod/.test(ua)&&!matchMedia('(display-mode: standalone)').matches)showInst();
$$('.inst').forEach(b=>b.onclick=async()=>{if(ip){ip.prompt();await ip.userChoice;ip=null}else toast('Partager, puis « Sur l’écran d’accueil »')});

// Arrivée : 2 s d'animation puis connexion
setTimeout(()=>{$('#splash').remove();code&&name?enter(code,name):showLogin()},2000);
const dg=$('#digits');dg.innerHTML='<input inputmode="numeric" maxlength="1" autocomplete="off">'.repeat(6);const ds=[...dg.children];
ds.forEach((d,i)=>{d.oninput=()=>{d.value=d.value.replace(/\D/g,'');if(d.value&&ds[i+1])ds[i+1].focus()};
 d.onkeydown=e=>{if(e.key==='Backspace'&&!d.value&&ds[i-1]){ds[i-1].focus();ds[i-1].value=''}else if(e.key==='Enter')go()};
 d.onpaste=e=>{const t=(e.clipboardData.getData('text')||'').replace(/\D/g,'').slice(0,6);if(t){e.preventDefault();ds.forEach((x,j)=>x.value=t[j]||'');ds[Math.min(t.length,5)].focus()}}});
function showLogin(){$('#app').classList.add('hidden');$('#login').classList.remove('hidden');$('#dname').value=name||({tablette:'Tablette',téléphone:'Téléphone',ordinateur:'Ordinateur'})[kind()];ds[0].focus()}
$$('#lTabs button').forEach(b=>b.onclick=()=>{mode=b.dataset.m;nc=null;$('#lTabs').dataset.m=mode;$$('#lTabs button').forEach(x=>x.classList.toggle('on',x===b));
 $('#lHint').textContent=mode==='in'?'Entre ton code à 6 chiffres pour retrouver tes appareils.':'Un nouveau code à 6 chiffres sera généré pour ton compte.';
 dg.classList.toggle('hidden',mode==='new');ds.forEach(d=>{d.readOnly=false;d.value=''});$('#go').textContent=mode==='in'?'Se connecter':'Créer mon compte'});
$('#go').onclick=go;
async function go(){const n=$('#dname').value.trim();if(!n)return toast('Donne un nom à cet appareil');const b=$('#go');b.disabled=true;
 try{if(nc)return enter(nc,n);
  if(mode==='in'){const c=ds.map(d=>d.value).join('');if(c.length<6)return toast('Le code contient 6 chiffres');if(!await R.exists(c))return toast('Code inconnu');enter(c,n)}
  else{nc=await R.create();ds.forEach((d,i)=>{d.value=nc[i];d.readOnly=true});dg.classList.remove('hidden');$('#lHint').textContent='Compte créé ! Note bien ton code.';b.textContent='Continuer'}
 }catch(e){toast('Connexion impossible : vérifie les règles Firebase')}finally{b.disabled=false}}
function enter(c,n){code=LS.dnwCode=c;name=LS.dnwName=n;nc=null;$('#login').classList.add('hidden');$('#app').classList.remove('hidden');
 $('#setCode').textContent=c;$('#setName').value=n;R.join(c,ID,{name:n,type:kind()},H);showView('devices')}
$('#out').onclick=()=>{R.leave();delete LS.dnwCode;code=null;sess={};renderStage();ds.forEach(d=>d.value='');$('#go').textContent='Se connecter';showLogin()};
$('#rename').onclick=()=>{const n=$('#setName').value.trim();if(n){name=LS.dnwName=n;R.rename(n);toast('Renommé')}};
$('#copy').onclick=()=>navigator.clipboard?.writeText(code).then(()=>toast('Code copié'));

// Handlers temps réel
const H={devices:d=>{dev=d;if((!target||!dev[target])&&dev[ID])target=ID;renderDev();renderTarget()},
 texts:t=>{texts=t;renderTexts();renderLib();renderP()},inbox:m=>{inbox=m;renderInbox()},
 session:s=>{sess=s;if(sess[target]?.mode!=='present')presOn=null;renderStage();renderDev();renderState()},
 msg:m=>{toast(`Nouveau message de ${m.fromName} : ${m.title||'Message'}`);navigator.vibrate?.(100);notify('Message de '+m.fromName,m.title||'Message','msg')}};

// Navigation
$$('nav button').forEach(b=>b.onclick=()=>showView(b.dataset.v));
function showView(v){$$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));$$('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));$('#main').dataset.v=v;$('#main').scrollTop=0}
function pick(k){target=LS.dnwTarget=k;renderDev();renderTarget()}
$('#tSel').onchange=e=>pick(e.target.value);
function renderTarget(){$('#tSel').innerHTML=Object.entries(dev).map(([k,d])=>`<option value="${k}" ${k===target?'selected':''}>${esc(d.name)}${k===ID?' (moi)':''}${d.online?'':' — hors ligne'}</option>`).join('');renderState()}
function renderState(){const S=sess[target],d=dev[target];if(!$('#tState'))return;const t=tfmt(S);
 $('#tState').innerHTML=S?`<span class="dot on"></span>${S.mode==='present'?'Présentation en direct':S.running?'Prompteur en lecture':'Prompteur en pause'}${S.mode==='prompter'&&d?.state?` · ${Math.round(d.state.progress*100)} %`:''}${t?` · Minuteur ${t}`:''}`:'<span class="dot"></span>Aucune session'}
function renderDev(){$('#devList').innerHTML=Object.entries(dev).sort((a,b)=>(b[1].online?1:0)-(a[1].online?1:0)).map(([k,d])=>`<div class="card ${k===target?'sel':''}" data-d="${k}"><div><span class="dot ${d.online?'on':''}"></span><b>${esc(d.name)}</b></div><small>${TYPE[d.type]||'Appareil'} · ${k===ID?'Cet appareil · ':''}${d.online?'En ligne':'Hors ligne'}${sess[k]?' · session active':''}</small><div class="row"><button data-go="prompt">Prompteur</button><button data-go="present">Présenter</button>${d.online&&k!==ID?'<button data-init class="pri">Initialiser</button>':''}${!d.online&&k!==ID?'<button data-del class="dng">Oublier</button>':''}</div></div>`).join('')}
$('#devList').onclick=e=>{const c=e.target.closest('[data-d]');if(!c)return;const k=c.dataset.d,b=e.target.closest('button');pick(k);if(b?.dataset.go)showView(b.dataset.go);else if(b&&'init'in b.dataset){initScreen(k);showView('present')}else if(b&&'del'in b.dataset)R.forget(k)};

// Contrôles (partagés entre Prompteur et Présentation)
const SPEC={size:['r','Taille',16,220],speed:['r','Vitesse',1,40],color:['c','Couleur du texte'],bg:['c','Fond'],font:['s','Police'],align:['g','Alignement'],mirror:['w','Miroir'],guide:['w','Repère de lecture'],bold:['w','Gras'],tShow:['w','Afficher sur l’écran'],tSize:['r','Taille du minuteur',12,96],tWarn:['n','Alerte avant la fin',0,3600,'s'],tEnd:['w','Alerte de fin (flash + vibration)'],tStop:['w','Figer l’affichage à 0:00'],tSync:['w','Minuteur lié au prompteur (lancer / pause ensemble)']};
const FONTS=[['Système','-apple-system,system-ui,sans-serif'],['Serif','Georgia,serif'],['Mono','ui-monospace,Menlo,monospace'],['Impact','Impact,sans-serif'],['Arrondie','ui-rounded,"SF Pro Rounded",system-ui,sans-serif']];
const SW=['#ffffff','#ffd60a','#30d158','#64d2ff','#ff453a','#000000'];
function ctl(keys){return keys.map(k=>{const[t,l,a,b,u]=SPEC[k];let i;
 if(t==='r')i=`<input type="range" data-k="${k}" min="${a}" max="${b}"><output data-o="${k}"></output>`;
 else if(t==='c')i=`<input type="color" data-k="${k}">`+SW.map(c=>`<button class="sw" data-sw="${k}" data-c="${c}" style="background:${c}"></button>`).join('');
 else if(t==='n')i=`<input type="number" data-k="${k}" min="${a}" max="${b}" inputmode="numeric" class="tn"><small class="mut">${u}</small>`;
 else if(t==='s')i=`<select data-k="${k}">${FONTS.map(f=>`<option value='${f[1]}'>${f[0]}</option>`).join('')}</select>`;
 else if(t==='g')i=`<div class="seg3" data-k="${k}">${['left','center','right'].map((v,j)=>`<button data-v="${v}">${['Gauche','Centre','Droite'][j]}</button>`).join('')}</div>`;
 else i=`<label class="sw-t"><input type="checkbox" data-k="${k}"><span></span></label>`;
 return`<div class="ctl"><span>${l}</span><div class="ci">${i}</div></div>`}).join('')}
$('#ctlP').innerHTML=ctl(['size','speed','color','bg','font','align','mirror','guide','bold']);$('#ctlS').innerHTML=ctl(['size','color','bg','font','align','bold']);
$('#ctlTA').innerHTML=ctl(['tShow','tSize','tWarn','tEnd','tStop','tSync']);
// Minuteur : minutes + secondes, réglages rapides / avancés
const LIM={tMin:[0,600],tSec:[0,59],tWarn:[0,3600]};
const CH=[['up','Chrono ↑'],[30,'30 s'],[60,'1 min'],[120,'2 min'],[180,'3 min'],[300,'5 min'],[600,'10 min'],[900,'15 min'],[1800,'30 min']];
$('#tChips').innerHTML=CH.map(([v,l])=>`<button data-q="${v}">${l}</button>`).join('');
$('#tAdj').innerHTML=[[-60,'− 1 min'],[-30,'− 30 s'],[30,'+ 30 s'],[60,'+ 1 min']].map(([v,l])=>`<button data-qa="${v}">${l}</button>`).join('');
const dsec=()=>Math.max(1,cfg.tMin*60+cfg.tSec);
function setDur(t){t=Math.max(1,Math.min(36000,Math.round(t)));change('tMin',Math.floor(t/60));change('tSec',t%60)}
function tUI(){const d=cfg.tDir==='down',n=dsec();$('#tDurRow').classList.toggle('dim',!d);$('#tDurHint').textContent=d?'':'(compte à rebours)';
 $$('#tChips [data-q]').forEach(b=>b.classList.toggle('on',b.dataset.q==='up'?!d:d&&+b.dataset.q===n))}
$('#timer').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.q){if(b.dataset.q==='up')change('tDir','up');else{change('tDir','down');setDur(+b.dataset.q)}}
 else if(b.dataset.qa){change('tDir','down');setDur(dsec()+ +b.dataset.qa)}
 else if(b.dataset.t){$('#tTabs').dataset.t=b.dataset.t;$$('#tTabs button').forEach(x=>x.classList.toggle('on',x===b));$('#tq').classList.toggle('hidden',b.dataset.t!=='q');$('#ta').classList.toggle('hidden',b.dataset.t!=='a')}});
function setUI(){$$('[data-k]').forEach(e=>{const k=e.dataset.k,v=cfg[k];if(e.type==='checkbox')e.checked=!!v;else if(e.classList.contains('seg3'))[...e.children].forEach(b=>b.classList.toggle('on',b.dataset.v===v));else if(e.value!==String(v))e.value=v});$$('[data-o]').forEach(o=>o.textContent=cfg[o.dataset.o]);tUI()}
function patch(p){if(!sess[target])return;Object.assign(q,p);clearTimeout(qt);qt=setTimeout(()=>{R.sess(target,q);q={}},50)}
function change(k,v){cfg[k]=v;LS.dnwCfg=JSON.stringify(cfg);setUI();patch({[k]:v})}
document.addEventListener('input',e=>{const t=e.target,k=t.dataset?.k;if(!k)return;let v=t.type==='checkbox'?t.checked:(t.type==='range'||t.type==='number')?+t.value:t.value;if(LIM[k])v=Math.max(LIM[k][0],Math.min(LIM[k][1],Math.round(v)||0));change(k,v)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-sw]');if(b)return change(b.dataset.sw,b.dataset.c);const g=e.target.closest('.seg3 button');if(g)change(g.parentElement.dataset.k,g.dataset.v)});
setUI();

// Envoi / pilotage
function start(m,text,title,x){if(!target)return toast('Sélectionne un appareil');const S=sess[target]||{};
 R.sess(target,{mode:m,text,title:title||'',size:cfg.size,speed:cfg.speed,color:cfg.color,bg:cfg.bg,font:cfg.font,align:cfg.align,mirror:cfg.mirror,guide:cfg.guide,bold:cfg.bold,running:m==='prompter',blank:false,restart:(S.restart||0)+1,init:false,tDir:cfg.tDir,tMin:cfg.tMin,tSec:cfg.tSec,tShow:cfg.tShow,tSize:cfg.tSize,tWarn:cfg.tWarn,tEnd:cfg.tEnd,tStop:cfg.tStop,tSync:cfg.tSync,...(cfg.tSync&&m==='prompter'?{tRun:true,tStart:R.TS()}:{tRun:false}),tBase:0,...x})}
// Initialiser un écran à distance : l’appareil est prévenu (notification) et passe en écran prêt
function initScreen(k){k=k||target;if(!k)return toast('Sélectionne un appareil');if(k!==ID&&!dev[k]?.online)return toast('Cet appareil est hors ligne');
 pick(k);start('present','Écran prêt','',{init:true,guide:false});presOn=k;toast('Écran initialisé : '+(dev[k]?.name||''))}
$('#sInit').onclick=()=>initScreen();
const need=()=>sess[target]?true:(toast('Aucune session active sur cet appareil'),false);
$('#pGo').onclick=()=>{const t=$('#pText').value;if(!t.trim())return toast('Texte vide');start('prompter',t,$('#pTitle').value)};
$('#pUpd').onclick=()=>need()&&R.sess(target,{text:$('#pText').value,title:$('#pTitle').value});
$('#pToggle').onclick=()=>{if(!need())return;const S=sess[target],r=!S.running;R.sess(target,{running:r,...tsy(S,r)})};
$('#pTop').onclick=()=>need()&&R.sess(target,{restart:(sess[target].restart||0)+1});
$('#pStop').onclick=$('#sEnd').onclick=()=>{if(target){R.endSess(target);presOn=null}};
$('#pMsg').onclick=()=>{const b=$('#pText').value.trim();if(!target||!b)return toast('Texte ou appareil manquant');R.sendMsg(target,{fromName:name,title:$('#pTitle').value||'Message',body:b});toast('Message envoyé')};
$('#pSave').onclick=()=>{const b=$('#pText').value.trim();if(!b)return;R.saveText(null,{title:$('#pTitle').value.trim()||'Sans titre',body:b});toast('Enregistré')};
$('#pLib').onchange=e=>{const t=texts[e.target.value];if(t){$('#pTitle').value=t.title;$('#pText').value=t.body}};
function renderLib(){const v=$('#pLib').value;$('#pLib').innerHTML='<option value="">Bibliothèque…</option>'+Object.entries(texts).map(([k,t])=>`<option value="${k}">${esc(t.title)}</option>`).join('');$('#pLib').value=v}
const linked=S=>cfg.tSync&&S.mode==='prompter';
// minuteur lié : pause / reprise du défilement => pause / reprise du minuteur
const tsy=(S,run)=>S.tSync&&S.mode==='prompter'&&(S.tRun||S.tBase)?run?(S.tRun?{}:{tRun:true,tStart:R.TS()}):(S.tRun?{tRun:false,tBase:(S.tBase||0)+R.now()-S.tStart}:{}):{};
$('#tStart').onclick=()=>{const S=sess[target];if(!need()||S.tRun)return;R.sess(target,{tRun:true,tStart:R.TS(),tDir:cfg.tDir,tMin:cfg.tMin,tSec:cfg.tSec,...linked(S)&&{running:true}})};
$('#tPause').onclick=()=>{const S=sess[target];if(S?.tRun)R.sess(target,{tRun:false,tBase:(S.tBase||0)+R.now()-S.tStart,...linked(S)&&{running:false}})};
$('#tReset').onclick=()=>need()&&R.sess(target,{tRun:false,tBase:0});
// Présentation en direct
function sInput(){const t=$('#sText').value;if(presOn!==target||!sess[target]){presOn=target;start('present',t)}else patch({text:t,init:false})}
$('#sText').oninput=sInput;
$('#sBlankB').onclick=()=>need()&&R.sess(target,{blank:!sess[target].blank});
$('#sClear').onclick=()=>{$('#sText').value='';if(sess[target])patch({text:''})};

// Textes
$('#tQ').oninput=()=>renderTexts();
function renderTexts(){const f=($('#tQ').value||'').toLowerCase();$('#tList').innerHTML=Object.entries(texts).filter(([,t])=>(t.title+t.body).toLowerCase().includes(f)).map(([k,t])=>`<div class="card"><b>${esc(t.title)}</b><small>${esc(t.body.slice(0,100))}</small><div class="row"><button data-a="p" data-k="${k}">Prompteur</button><button data-a="s" data-k="${k}">Présenter</button><button data-a="e" data-k="${k}">Éditer</button><button data-a="d" data-k="${k}" class="dng">Supprimer</button></div></div>`).join('')||'<small class="mut">Aucun texte.</small>'}
$('#tList').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,t=texts[k],a=b.dataset.a;
 if(a==='e'){editId=k;$('#tTitle').value=t.title;$('#tBody').value=t.body}
 else if(a==='p'){$('#pTitle').value=t.title;$('#pText').value=t.body;showView('prompt')}
 else if(a==='s'){$('#sText').value=t.body;showView('present');sInput()}
 else if(confirm('Supprimer ce texte ?'))R.delText(k)};
$('#tSave').onclick=()=>{const b=$('#tBody').value;if(!b.trim())return toast('Texte vide');editId=R.saveText(editId,{title:$('#tTitle').value.trim()||'Sans titre',body:b});$('#tNew').click();toast('Enregistré')};
$('#tNew').onclick=()=>{editId=null;$('#tTitle').value=$('#tBody').value=''};
$('#tFile').onchange=async e=>{const f=e.target.files[0];if(f){$('#tBody').value=await f.text();$('#tTitle').value=f.name.replace(/\.\w+$/,'')}};

// Boîte de réception
function renderInbox(){const e=Object.entries(inbox).sort((a,b)=>(b[1].ts||0)-(a[1].ts||0));$('#badge').textContent=e.length;$('#badge').classList.toggle('hidden',!e.length);
 $('#iList').innerHTML=e.map(([k,m])=>`<div class="card"><small>${esc(m.fromName)} · ${m.ts?new Date(m.ts).toLocaleString('fr-FR'):''}</small><b>${esc(m.title)}</b><div class="msg">${esc(m.body)}</div><div class="row"><button data-i="r" data-k="${k}">Prompteur</button><button data-i="s" data-k="${k}">Enregistrer</button><button data-i="a" data-k="${k}">Répondre</button><button data-i="d" data-k="${k}" class="dng">Supprimer</button></div></div>`).join('')||'<small class="mut">Aucun message.</small>'}
$('#iList').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,m=inbox[k],a=b.dataset.i;
 if(a==='r'){$('#pTitle').value=m.title;$('#pText').value=m.body;pick(ID);showView('prompt')}
 else if(a==='s'){R.saveText(null,{title:m.title,body:m.body});toast('Ajouté à tes textes')}
 else if(a==='a'){if(dev[m.from]){pick(m.from);showView('prompt')}else toast('Appareil introuvable')}
 else R.delMsg(k)};
$('#iClear').onclick=()=>R.clearInbox();

// Écran récepteur (prompteur / présentation) sur CET appareil
let wlk,acc=false,asked=false;const sc=$('#stScroll'),sb=$('#stBody'),st=$('#stage');
function hideStage(){if(!st.classList.contains('hidden')){st.classList.add('hidden');run=false;wl?.release?.()}}
const lock=()=>navigator.wakeLock?.request('screen').then(l=>wl=l).catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!st.classList.contains('hidden'))lock()});
// Notifications (app ouverte ou en arrière-plan : Web Notifications via le service worker)
const nOk=()=>'Notification'in window;
async function notify(title,body,tag,o={}){if(!nOk()||Notification.permission!=='granted'||LS.dnwNotif==='0'||(!o.force&&!document.hidden))return;
 const opt={body,tag,renotify:true,icon:'icons/icon-192.png',badge:'icons/badge-96.png',vibrate:[120,60,120],data:{tag},...o.actions&&{actions:o.actions}};
 try{const r=await navigator.serviceWorker?.getRegistration();r?await r.showNotification(title,opt):new Notification(title,opt)}catch{}}
function nUI(){$('#nOn').checked=LS.dnwNotif!=='0'&&nOk()&&Notification.permission==='granted';$('#nBanner').classList.toggle('hidden',!(nOk()&&Notification.permission==='default'&&LS.dnwNotif!=='0'));$('#nAsk').checked=LS.dnwAsk==='1';
 $('#nHint').textContent=!nOk()?'Notifications non prises en charge par ce navigateur.':Notification.permission==='denied'?'Notifications bloquées : autorise-les dans les réglages du navigateur ou du site.':/iPad|iPhone|iPod/.test(ua)&&!matchMedia('(display-mode: standalone)').matches?'Sur iPhone / iPad, installe d’abord l’application sur l’écran d’accueil.':'Les notifications arrivent tant que l’application reste ouverte ou en arrière-plan sur cet appareil.'}
$('#nOn').onchange=async e=>{if(!e.target.checked){LS.dnwNotif='0';return nUI()}if(!nOk()){toast('Notifications indisponibles ici');return nUI()}
 const p=Notification.permission==='granted'?'granted':await Notification.requestPermission();LS.dnwNotif=p==='granted'?'1':'0';if(p!=='granted')toast('Autorisation refusée');nUI()};
$('#nEnable').onclick=()=>{$('#nOn').checked=true;$('#nOn').onchange({target:$('#nOn')})};
$('#nAsk').onchange=e=>LS.dnwAsk=e.target.checked?'1':'0';
$('#nTest').onclick=()=>!nOk()||Notification.permission!=='granted'||LS.dnwNotif==='0'?toast('Active d’abord les notifications'):notify('TalcoDNW','Notification de test : tout fonctionne.','test',{force:true});
nUI();
// Demande d’écran (confirmation avant ouverture à distance)
function showAsk(S){const n=dev[S.from]?.name||'Un appareil',t=`${n} ${S.init?'veut initialiser':S.mode==='present'?'veut afficher une présentation sur':'veut lancer un prompteur sur'} cet écran.`;
 $('#askT').textContent=t;$('#ask').classList.remove('hidden');
 if(!asked){asked=true;navigator.vibrate?.([100,60,100]);notify('Demande d’écran',t,'ask',{actions:[{action:'open',title:'Ouvrir'},{action:'refuse',title:'Refuser'}]})}}
$('#askYes').onclick=()=>{acc=true;renderStage()};
$('#askNo').onclick=()=>{acc=false;R.endSess(ID)};
navigator.serviceWorker?.addEventListener('message',e=>{const d=e.data;if(d?.t==='notif'&&d.tag==='ask'&&!$('#ask').classList.contains('hidden'))$(d.a==='refuse'?'#askNo':'#askYes').click()});
function renderStage(){const S=sess[ID];
 if(!S||!code){acc=asked=false;$('#ask').classList.add('hidden');hideStage();return}
 const remote=S.from&&S.from!==ID;
 if(LS.dnwAsk==='1'&&remote&&!acc){hideStage();showAsk(S);return}
 $('#ask').classList.add('hidden');
 if(st.classList.contains('hidden')){st.classList.remove('hidden');lock();wake();if(remote)notify(S.init?'Écran initialisé':'Écran lancé',`${dev[S.from]?.name||'Un appareil'} ${S.init?'a initialisé':'a ouvert'} cet écran.`,'screen')}
 st.dataset.mode=S.mode;st.style.background=S.bg||'#000';st.style.color=S.color||'#fff';
 if(sb.textContent!==(S.text||''))sb.textContent=S.text||'';
 Object.assign(sb.style,{fontSize:(S.size||56)+'px',fontFamily:S.font||'',textAlign:S.align||'center',fontWeight:S.bold?800:500,transform:S.mirror?'scaleX(-1)':''});
 $('#stTitle').textContent=S.title||'';$('#stGuide').style.display=S.mode==='prompter'&&S.guide?'block':'none';
 st.classList.toggle('blank',!!S.blank);$('#stPlay').textContent=S.running?'Pause':'Lecture';
 if(S.restart!==lr){lr=S.restart;pos=0;sc.scrollTop=0}
 const go=S.mode==='prompter'&&S.running;if(go&&!run){run=true;last=0;pos=sc.scrollTop;requestAnimationFrame(tick)}else if(!go)run=false}
function tick(t){const S=sess[ID];if(!run||!S)return run=false;if(last){pos+=(S.speed||6)*10*(t-last)/1000;sc.scrollTop=pos;if(pos>=sc.scrollHeight-sc.clientHeight){run=false;R.sess(ID,{running:false});return}}last=t;requestAnimationFrame(tick)}
$$('[data-s]').forEach(b=>b.onclick=e=>{e.stopPropagation();const S=sess[ID];if(!S)return;const a=b.dataset.s,v=S.speed||6,z=S.size||56;
 if(a==='close')return R.endSess(ID);
 R.sess(ID,{toggle:{running:!S.running,...tsy(S,!S.running)},slower:{speed:Math.max(1,v-1)},faster:{speed:Math.min(40,v+1)},smaller:{size:Math.max(16,z-6)},bigger:{size:Math.min(260,z+6)},top:{restart:(S.restart||0)+1},blank:{blank:!S.blank}}[a])});
sc.onclick=()=>{const S=sess[ID];if(S?.mode==='prompter')R.sess(ID,{running:!S.running,...tsy(S,!S.running)})};
function wake(){st.classList.add('awake');clearTimeout(idle);idle=setTimeout(()=>st.classList.remove('awake'),3000)}
['pointermove','pointerdown'].forEach(ev=>st.addEventListener(ev,wake));
addEventListener('keydown',e=>{if(st.classList.contains('hidden')||e.target.matches('input,textarea'))return;const k={' ':'toggle',ArrowUp:'faster',ArrowDown:'slower',Escape:'close',Home:'top',b:'blank'}[e.key];if(k){e.preventDefault();$(`[data-s=${k}]`).click();wake()}});

// Minuteur partagé + retour d'état
const dur=S=>Math.max(1,S.tMin!=null||S.tSec!=null?(S.tMin||0)*60+(S.tSec||0):(S.tDur||5)*60)*1000;
function tval(S){if(!S||!(S.tRun||S.tBase))return null;const el=(S.tBase||0)+(S.tRun?R.now()-S.tStart:0);return S.tDir==='down'?dur(S)-el:el}
function fmt(ms,down){const s=down&&ms>0?Math.ceil(ms/1000):Math.floor(Math.abs(ms)/1000);return(ms<=-1000?'−':'')+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function tfmt(S){const v=tval(S);return v==null?'':fmt(S.tStop&&S.tDir==='down'?Math.max(0,v):v,S.tDir==='down')}
const tflag=(S,v)=>S&&S.tDir==='down'&&v!=null?(v<=0?'over':S.tWarn>0&&v<=S.tWarn*1000?'warn':''):'';
function endAlert(){st.classList.add('flash');setTimeout(()=>st.classList.remove('flash'),2600);navigator.vibrate?.([300,120,300,120,600]);notify('Minuteur terminé','Le temps est écoulé.','timer')}
let pv=null;
setInterval(()=>{const S=sess[ID],v=tval(S),t=tfmt(S),el=$('#stTimer'),f=tflag(S,v);
 el.textContent=t&&S.tShow!==false?'Minuteur '+t:'';el.style.fontSize=(S?.tSize||18)+'px';el.classList.toggle('over',f==='over');el.classList.toggle('warn',f==='warn');
 if(S&&S.tDir==='down'&&v!=null){if(pv!=null&&pv>0&&v<=0&&S.tEnd!==false)endAlert();pv=v}else pv=null;
 const T=sess[target],tv=tval(T),tp=$('#tPrev'),g=tflag(T,tv);tp.textContent=tfmt(T)||(cfg.tDir==='down'?fmt(dsec()*1000,true):'0:00');tp.classList.toggle('over',g==='over');tp.classList.toggle('warn',g==='warn');
 if(code)renderState()},250);
setInterval(()=>{if(!code)return;const S=sess[ID];let o=null;if(S){const m=sc.scrollHeight-sc.clientHeight;o={mode:S.mode,running:!!S.running,progress:S.mode==='prompter'&&m>0?Math.min(1,sc.scrollTop/m):0}}const j=JSON.stringify(o);if(j!==rl){rl=j;R.report(o)}},1000);

// Prompts enregistrés (affichage direct sur l'appareil cible)
function renderP(){$('#pList').innerHTML=Object.entries(texts).map(([k,t])=>`<div class="card"><b>${esc(t.title)}</b><small>${esc(t.body.slice(0,80))}</small><div class="row"><button class="pri" data-a="go" data-k="${k}">Afficher</button><button data-a="ld" data-k="${k}">Charger</button><button data-a="rm" data-k="${k}" class="dng">Supprimer</button></div></div>`).join('')||'<small class="mut">Aucun prompt enregistré.</small>'}
$('#pList').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,t=texts[k],a=b.dataset.a;if(a==='go')start('prompter',t.body,t.title);else if(a==='ld'){$('#pTitle').value=t.title;$('#pText').value=t.body}else if(confirm('Supprimer ce prompt ?'))R.delText(k)};
