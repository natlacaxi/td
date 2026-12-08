// TalcoDNW — couche temps réel (Firebase Realtime Database). Données : /tdnw/<code>/{meta,devices,texts,inbox,session}
import{initializeApp}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import{getDatabase,ref,get,set,update,remove,push,onValue,onChildAdded,onDisconnect,serverTimestamp as TS}from"https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
const db=getDatabase(initializeApp({apiKey:"AIzaSyDSlrxGsR6SyAlTDkTecOo_WZQafIrCRzI",authDomain:"itn-1-b2660.firebaseapp.com",databaseURL:"https://itn-1-b2660-default-rtdb.europe-west1.firebasedatabase.app",projectId:"itn-1-b2660",storageBucket:"itn-1-b2660.firebasestorage.app",messagingSenderId:"1014813288647",appId:"1:1014813288647:web:1dd6fac88435d63650b6e2"}));
let code,id,offs=[],offset=0,ready=false;
const P=p=>ref(db,`tdnw/${code}/${p}`);
export const R={
 TS,now:()=>Date.now()+offset,
 exists:async c=>(await get(ref(db,`tdnw/${c}/meta`))).exists(),
 async create(){for(let i=0;i<12;i++){const c=String(Math.floor(Math.random()*1e6)).padStart(6,'0');if(!await R.exists(c)){await set(ref(db,`tdnw/${c}/meta`),{createdAt:TS()});return c}}throw Error('plein')},
 join(c,i,info,h){code=c;id=i;ready=false;setTimeout(()=>ready=true,1500);const me=P(`devices/${id}`);
  offs=[onValue(ref(db,'.info/serverTimeOffset'),s=>offset=s.val()||0),
  onValue(ref(db,'.info/connected'),s=>{if(!s.val())return;onDisconnect(me).update({online:false,state:null,lastSeen:TS()});onDisconnect(P(`session/${id}`)).remove();update(me,{...info,online:true,lastSeen:TS()})}),
  onValue(P('devices'),s=>h.devices(s.val()||{})),onValue(P('texts'),s=>h.texts(s.val()||{})),
  onValue(P(`inbox/${id}`),s=>h.inbox(s.val()||{})),onValue(P('session'),s=>h.session(s.val()||{})),
  onChildAdded(P(`inbox/${id}`),s=>ready&&h.msg(s.val()))]},
 leave(){offs.forEach(f=>f());offs=[];if(!code)return;onDisconnect(P(`devices/${id}`)).cancel();onDisconnect(P(`session/${id}`)).cancel();update(P(`devices/${id}`),{online:false,state:null});code=null},
 sess:(d,p)=>update(P(`session/${d}`),{...p,ts:TS(),from:id}),
 endSess:d=>remove(P(`session/${d}`)),
 report:s=>set(P(`devices/${id}/state`),s),
 rename:n=>update(P(`devices/${id}`),{name:n}),
 forget:d=>remove(P(`devices/${d}`)),
 saveText:(k,t)=>{k=k||push(P('texts')).key;set(P(`texts/${k}`),{...t,updated:TS()});return k},
 delText:k=>remove(P(`texts/${k}`)),
 sendMsg:(d,m)=>push(P(`inbox/${d}`),{...m,from:id,ts:TS()}),
 delMsg:k=>remove(P(`inbox/${id}/${k}`)),clearInbox:()=>remove(P(`inbox/${id}`))
};
