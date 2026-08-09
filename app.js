const DB_NAME='ExpensePlannerV4DB',DB_VERSION=1,TX_STORE='transactions',META_STORE='meta',SYNC_KEY='expensePlannerV4Sync',DEVICE_KEY='expensePlannerV4Device';
let db,syncConfig=JSON.parse(localStorage.getItem(SYNC_KEY)||'null'),currentView='dashboard',meta;
const defaults=[['Housing',5000,'🏠'],['Food',6000,'🍱'],['Transport',3000,'🚗'],['Shopping',2000,'🛍️'],['Bills & EMI',7000,'💳'],['Entertainment',2000,'🎬'],['Other',2000,'📦']];
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:0}),today=()=>new Date().toISOString().slice(0,10),esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])),uid=()=>crypto.randomUUID?crypto.randomUUID():'TX-'+Date.now()+'-'+Math.random().toString(16).slice(2);
function openDB(){return new Promise((ok,no)=>{let r=indexedDB.open(DB_NAME,DB_VERSION);r.onupgradeneeded=()=>{let d=r.result;if(!d.objectStoreNames.contains(TX_STORE))d.createObjectStore(TX_STORE,{keyPath:'id'});if(!d.objectStoreNames.contains(META_STORE))d.createObjectStore(META_STORE,{keyPath:'key'})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function allTx(){return new Promise((ok,no)=>{let r=db.transaction(TX_STORE).objectStore(TX_STORE).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function putTx(x){return new Promise((ok,no)=>{let r=db.transaction(TX_STORE,'readwrite').objectStore(TX_STORE).put(x);r.onsuccess=ok;r.onerror=()=>no(r.error)})}
function clearTx(){return new Promise((ok,no)=>{let r=db.transaction(TX_STORE,'readwrite').objectStore(TX_STORE).clear();r.onsuccess=ok;r.onerror=()=>no(r.error)})}
function getMeta(){return new Promise((ok,no)=>{let r=db.transaction(META_STORE).objectStore(META_STORE).get('meta');r.onsuccess=()=>ok(r.result?.value||{income:0,budget:0,categories:defaults.map(x=>({name:x[0],budget:x[1],icon:x[2]}))});r.onerror=()=>no(r.error)})}
function putMeta(){return new Promise((ok,no)=>{let r=db.transaction(META_STORE,'readwrite').objectStore(META_STORE).put({key:'meta',value:meta});r.onsuccess=ok;r.onerror=()=>no(r.error)})}
function deviceId(){let x=localStorage.getItem(DEVICE_KEY);if(!x){x='DEV-'+uid();localStorage.setItem(DEVICE_KEY,x)}return x}
function totals(a){let spent=a.filter(x=>x.type==='expense').reduce((s,x)=>s+Number(x.amount),0),budget=Number(meta.budget||meta.categories.reduce((s,x)=>s+x.budget,0));return{spent,budget,available:Number(meta.income||0)-spent}}
function iconFor(c){return meta.categories.find(x=>x.name===c)?.icon||'₹'}
function txHtml(x){return `<div class="tx"><div class="txIcon">${x.type==='income'?'💰':iconFor(x.category)}</div><div class="txMain"><b>${esc(x.note||x.category||'Income')}</b><small>${esc(x.date)} · ${esc(x.category||'Income')}${x.method?' · '+esc(x.method):''}</small></div><div class="txAmt ${x.type==='income'?'income':'expense'}">${x.type==='income'?'+':'−'}${money(x.amount)}</div></div>`}
async function render(){let a=await allTx();document.getElementById('main').innerHTML=await ({dashboard:dashboard,transactions:transactions,planner:planner,reports:reports,settings:settings}[currentView])(a);document.getElementById('pageTitle').textContent={dashboard:'Dashboard',transactions:'Transactions',planner:'Budget Planner',reports:'Reports',settings:'Settings & Sync'}[currentView];document.getElementById('eyebrow').textContent=currentView==='dashboard'?'AUGUST 2026':'EXPENSE PLANNER';document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===currentView))}
async function dashboard(a){let t=totals(a),p=t.budget?Math.min(100,t.spent/t.budget*100):0,r=a.slice().sort((x,y)=>y.created-x.created).slice(0,5);return `<section class="hero"><div class="heroTop"><div><small>Available this month</small><strong>${money(t.available)}</strong></div><div class="monthPill">August 2026</div></div><div class="heroStats"><div><small>Income</small><b>${money(meta.income)}</b></div><div><small>Expenses</small><b>${money(t.spent)}</b></div><div><small>Budget left</small><b>${money(Math.max(t.budget-t.spent,0))}</b></div></div></section><div class="grid2"><div class="card"><small>Budget used</small><h3>${Math.round(p)}%</h3><div class="progress"><i style="width:${p}%"></i></div><small>${money(t.spent)} of ${money(t.budget)}</small></div><div class="card"><small>Today's spending</small><h3>${money(a.filter(x=>x.type==='expense'&&x.date===today()).reduce((s,x)=>s+x.amount,0))}</h3><small>${syncConfig?'Cloud sync enabled':'Local only'}</small></div></div><div class="sectionHead"><h2>Quick actions</h2></div><div class="actions"><button class="primary" onclick="openExpense()">＋ Expense</button><button onclick="openIncome()">＋ Income</button><button onclick="showView('planner')">Budget</button></div><div class="sectionHead"><h2>Budget overview</h2><button onclick="showView('planner')">Edit</button></div>${meta.categories.map(c=>{let s=a.filter(x=>x.type==='expense'&&x.category===c.name).reduce((z,x)=>z+x.amount,0),q=c.budget?Math.round(s/c.budget*100):0;return `<div class="category"><div class="catTop"><b>${c.icon} ${esc(c.name)}</b><span>${money(s)} / ${money(c.budget)} · ${q}%</span></div><div class="bar"><i class="${q>100?'over':''}" style="width:${Math.min(100,q)}%"></i></div></div>`}).join('')}<div class="sectionHead"><h2>Recent transactions</h2><button onclick="showView('transactions')">See all</button></div>${r.length?r.map(txHtml).join(''):'<div class="empty"><b>No transactions yet</b>Add your first expense.</div>'}<div class="card insight"><b>Smart insight</b><p>${t.spent===0?'Start logging expenses to see spending insights.':t.spent>t.budget&&t.budget?'⚠️ You are over your monthly budget.':'✅ You are currently within your monthly budget.'}</p></div>`}
async function transactions(a){a.sort((x,y)=>y.created-x.created);return `<h2 class="pageTitle">Transactions</h2><p class="subtle">${a.length} local records · ${syncConfig?'Cloud connected':'Local only'}</p><input class="search" id="txSearch" oninput="filterTx()" placeholder="Search merchant, category or note"><div id="txList">${a.length?a.map(txHtml).join(''):'<div class="empty"><b>No transactions</b>Your records appear here.</div>'}</div>`}
async function filterTx(){let q=document.getElementById('txSearch').value.toLowerCase(),a=(await allTx()).filter(x=>`${x.note} ${x.category} ${x.method} ${x.date}`.toLowerCase().includes(q)).sort((x,y)=>y.created-x.created);document.getElementById('txList').innerHTML=a.map(txHtml).join('')||'<div class="empty">No matching transactions.</div>'}
async function planner(a){let t=totals(a);return `<h2 class="pageTitle">Budget Planner</h2><p class="subtle">Your plan is stored locally and synced safely.</p><div class="summaryGrid"><div class="metric"><small>Monthly income</small><b>${money(meta.income)}</b></div><div class="metric"><small>Total budget</small><b>${money(t.budget)}</b></div></div><div class="settingCard"><div class="settingRow"><div class="grow"><b>Monthly income & total budget</b><small>Edit your monthly plan.</small></div><button onclick="editPlan()">Edit</button></div>${meta.categories.map(c=>`<div class="settingRow"><div class="grow"><b>${c.icon} ${esc(c.name)}</b><small>Budget ${money(c.budget)}</small></div><button onclick="editCategory('${esc(c.name)}')">Edit</button></div>`).join('')}</div>`}
async function reports(a){let t=totals(a),by=meta.categories.map(c=>({name:c.name,spent:a.filter(x=>x.type==='expense'&&x.category===c.name).reduce((s,x)=>s+x.amount,0)})).sort((x,y)=>y.spent-x.spent);return `<h2 class="pageTitle">Reports</h2><p class="subtle">August 2026 summary.</p><div class="summaryGrid"><div class="metric"><small>Income</small><b>${money(meta.income)}</b></div><div class="metric"><small>Expenses</small><b>${money(t.spent)}</b></div><div class="metric"><small>Remaining</small><b>${money(t.available)}</b></div><div class="metric"><small>Budget used</small><b>${t.budget?Math.round(t.spent/t.budget*100):0}%</b></div></div><div class="sectionHead"><h2>Top categories</h2></div>${by.map(x=>`<div class="category"><div class="catTop"><b>${esc(x.name)}</b><span>${money(x.spent)}</span></div></div>`).join('')}`}
async function settings(){
  let last=syncConfig?.lastSync?new Date(syncConfig.lastSync).toLocaleString():'Never';
  let devices=syncConfig?.devices||[];
  let deviceRows=devices.length?devices.map(d=>{
    const age=Date.now()-new Date(d.lastSeen||0).getTime();
    const online=age<180000;
    return `<div class="device"><span class="dot ${online?'online':''}"></span><div><b>${esc(d.deviceName||'Device')}</b><small>${online?'Online':'Offline'} · ${d.lastSeen?'Last seen '+new Date(d.lastSeen).toLocaleString():'Not seen yet'}</small></div></div>`;
  }).join(''):'<div class="empty">No other devices have checked in yet.</div>';
  return `<h2 class="pageTitle">Settings & Sync</h2>
  <p class="subtle">One shared Google Sheet connection. Sync is merge-first and never clears old logs.</p>
  <div class="settingCard">
    <div class="settingRow"><div class="grow"><b>Google Sheets</b><small>${syncConfig?'Connected · '+esc(syncConfig.sheetLabel||'Expense Planner'):'Not connected'}</small></div><span class="status ${syncConfig?'connected':''}">${syncConfig?'CONNECTED':'OFFLINE'}</span></div>
    ${syncConfig?`
      <div class="settingRow"><div class="grow"><b>Last sync</b><small>${last}</small></div><button onclick="syncNow(true)">Sync now</button></div>
      <div class="settingRow"><div class="grow"><b>Connection ID</b><small>${esc(syncConfig.connectionId||'')}</small></div></div>
      <div class="settingRow"><div class="grow"><b>Google Sheet</b><small>${esc(syncConfig.sheetLabel||'Expense Planner')}</small></div></div>
      <div class="settingRow"><div class="grow"><b>Remove connection</b><small>Disconnect this device only. Cloud data and other devices stay connected.</small></div><button onclick="removeConnection()">Remove</button></div>`
      :`<div class="settingRow"><div class="grow"><b>Connect Google Sheets</b><small>The first connected device creates the shared connection. Other devices discover it automatically.</small></div><button onclick="connectWizard()">Connect</button></div>`}
  </div>
  <div class="sectionHead"><h2>Devices</h2><button onclick="syncNow(true)">Refresh</button></div>
  <div class="settingCard">${devices.length?deviceRows:`<div class="device"><span class="dot ${syncConfig?'online':''}"></span><div><b>${esc(syncConfig?.deviceName||deviceNameGuess())}</b><small>${syncConfig?'This device · Connected':'This device · Local only'}</small></div></div>`}</div>
  <div class="settingCard">
    <div class="settingRow"><div class="grow"><b>Export CSV</b><small>Download local transactions.</small></div><button onclick="exportCSV()">Export</button></div>
    <div class="settingRow"><div class="grow"><b>Clear local database</b><small>Does not delete Google Sheet data.</small></div><button onclick="clearLocal()">Clear</button></div>
  </div>`;
}
function form(type){let cats=meta.categories.map(c=>`<option value="${esc(c.name)}">${c.icon} ${esc(c.name)}</option>`).join('');return `<h2>Add ${type==='expense'?'Expense':'Income'}</h2><div class="segment"><button class="${type==='expense'?'active':''}" onclick="openExpense()">Expense</button><button class="${type==='income'?'active':''}" onclick="openIncome()">Income</button></div><div class="field"><label>Amount</label><input id="amount" class="amountInput" type="number" inputmode="decimal" placeholder="₹ 0"></div>${type==='expense'?`<div class="field"><label>Category</label><select id="category">${cats}</select></div>`:''}<div class="field"><label>Date</label><input id="date" type="date" value="${today()}"></div>${type==='expense'?`<div class="field"><label>Payment method</label><select id="method"><option>UPI</option><option>Cash</option><option>Debit Card</option><option>Credit Card</option><option>Bank Transfer</option></select></div>`:''}<div class="field"><label>${type==='expense'?'Merchant / note':'Income source'}</label><input id="note" placeholder="${type==='expense'?'e.g. Groceries':'e.g. Salary'}"></div><button class="submit" onclick="addTx('${type}')">Save ${type}</button>`}
function openExpense(){openModal(form('expense'))}function openIncome(){openModal(form('income'))}function openModal(x){document.getElementById('modalContent').innerHTML=x;document.getElementById('modal').classList.remove('hidden');setTimeout(()=>document.getElementById('amount')?.focus(),50)}function closeModal(){document.getElementById('modal').classList.add('hidden')}function modalOutside(e){if(e.target.id==='modal')closeModal()}
async function addTx(type){let amount=Number(document.getElementById('amount').value);if(!amount||amount<=0)return alert('Enter a valid amount.');let x={id:uid(),created:Date.now(),updated:Date.now(),deleted:false,type,amount,category:type==='expense'?document.getElementById('category').value:'Income',date:document.getElementById('date').value,method:document.getElementById('method')?.value||'',note:document.getElementById('note').value.trim()};await putTx(x);if(type==='income')meta.income+=amount;await putMeta();closeModal();await render();if(syncConfig)syncNow(false)}
function editPlan(){openModal(`<h2>Edit monthly plan</h2><div class="field"><label>Monthly income</label><input id="planIncome" type="number" value="${meta.income}"></div><div class="field"><label>Total budget</label><input id="planBudget" type="number" value="${meta.budget||meta.categories.reduce((s,x)=>s+x.budget,0)}"></div><button class="submit" onclick="savePlan()">Save plan</button>`)}async function savePlan(){meta.income=Number(document.getElementById('planIncome').value)||0;meta.budget=Number(document.getElementById('planBudget').value)||0;await putMeta();closeModal();render();if(syncConfig)syncNow(false)}function editCategory(n){let c=meta.categories.find(x=>x.name===n);openModal(`<h2>Edit category</h2><div class="field"><label>Category</label><input disabled value="${esc(c.name)}"></div><div class="field"><label>Monthly budget</label><input id="catBudget" type="number" value="${c.budget}"></div><button class="submit" onclick="saveCategory('${esc(n)}')">Save</button>`)}async function saveCategory(n){meta.categories.find(x=>x.name===n).budget=Number(document.getElementById('catBudget').value)||0;await putMeta();closeModal();render()}
function openDrawer(){document.getElementById('drawer').classList.add('open');document.getElementById('backdrop').classList.remove('hidden')}function closeDrawer(){document.getElementById('drawer').classList.remove('open');document.getElementById('backdrop').classList.add('hidden')}function showView(v){currentView=v;render();window.scrollTo({top:0,behavior:'smooth'})}
function toast(s){let t=document.getElementById('toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)}
function updateBadge(){let b=document.getElementById('syncBadge');b.classList.toggle('online',!!syncConfig);b.querySelector('span').textContent=syncConfig?'Online':'Offline'}

const DEFAULT_API_URL='https://script.google.com/macros/s/AKfycby00swQ-oSPEPW4aWnyL-jf_suo_XQaSGCZ50T0KgAePXx8a4V95iSUO9VRO0NymqEopQ/exec';

async function api(action,payload={}){
  const url=syncConfig?.url||DEFAULT_API_URL;
  const body={action,deviceId:deviceId(),deviceName:syncConfig?.deviceName||deviceNameGuess(),...payload};
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)});
  return r.json();
}
function deviceNameGuess(){
  const ua=navigator.userAgent;
  if(/iPhone/i.test(ua)) return 'iPhone';
  if(/iPad/i.test(ua)) return 'iPad';
  if(/Android/i.test(ua)) return 'Android device';
  return 'Laptop';
}
function normalizeSheetId(v){
  v=String(v||'').trim();
  const m=v.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return m?m[1]:v;
}
async function discoverConnection(){
  try{
    const r=await fetch(DEFAULT_API_URL,{
      method:'POST',
      headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({action:'discover',deviceId:deviceId(),deviceName:deviceNameGuess()})
    }).then(x=>x.json());
    if(r.ok && r.connection){
      syncConfig={url:DEFAULT_API_URL,...r.connection,deviceId:deviceId(),deviceName:r.device?.deviceName||deviceNameGuess(),devices:r.devices||[]};
      localStorage.setItem(SYNC_KEY,JSON.stringify(syncConfig));
      await mergeLocalWithCloud(r.transactions||[], false);
      return true;
    }
  }catch(e){ console.warn('Shared connection discovery failed',e); }
  return false;
}
async function connectWizard(){
  openModal(`<h2>Connect Google Sheets</h2>
  <p class="subtle">Connect this Expense Planner to one Google Sheet. After the first device connects, other devices using this app will discover the same connection automatically.</p>
  <div class="field"><label>Google Sheet ID or URL</label><input id="sheetId" placeholder="Paste Sheet ID or Google Sheets URL"></div>
  <div class="field"><label>Device name</label><input id="deviceName" value="${esc(deviceNameGuess())}"></div>
  <button class="submit" onclick="startConnection()">Connect & Merge</button>`);
}
async function startConnection(){
  const sheetId=normalizeSheetId(document.getElementById('sheetId').value);
  const name=document.getElementById('deviceName').value.trim()||deviceNameGuess();
  if(!sheetId) return alert('Enter the Google Sheet ID or URL.');
  try{
    const r=await fetch(DEFAULT_API_URL,{
      method:'POST',
      headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({action:'connect',sheetId,deviceId:deviceId(),deviceName:name})
    }).then(x=>x.json());
    if(!r.ok) throw Error(r.error||'Connection failed');
    syncConfig={url:DEFAULT_API_URL,...r.connection,deviceId:deviceId(),deviceName:name,devices:r.devices||[]};
    localStorage.setItem(SYNC_KEY,JSON.stringify(syncConfig));
    await mergeLocalWithCloud(r.transactions||[], true);
    closeModal(); updateBadge(); await render();
    toast('Google Sheets connected. Other devices can now discover it.');
  }catch(e){
    console.error(e);
    alert('Connection failed: '+(e.message||e));
  }
}
async function mergeLocalWithCloud(cloud, pushAfterMerge=true){
  const local=await allTx();
  const m=new Map();
  [...cloud,...local].forEach(x=>{
    const old=m.get(x.id);
    if(!old || Number(x.updated||x.created||0)>Number(old.updated||old.created||0)) m.set(x.id,x);
  });
  for(const x of m.values()) await putTx({...x});
  if(pushAfterMerge && syncConfig){
    const r=await api('upsertMany',{transactions:[...m.values()]});
    if(!r.ok) throw Error(r.error||'Upload failed');
    syncConfig.lastSync=Date.now();
    syncConfig.devices=r.devices||syncConfig.devices||[];
    localStorage.setItem(SYNC_KEY,JSON.stringify(syncConfig));
  }
}
async function syncNow(manual){
  if(!syncConfig){
    const found=await discoverConnection();
    if(!found) return connectWizard();
  }
  const b=document.getElementById('syncBadge');
  b.classList.add('syncing'); b.querySelector('span').textContent='Syncing…';
  try{
    const r=await api('getAll');
    if(!r.ok) throw Error(r.error||'Sync failed');
    await mergeLocalWithCloud(r.transactions||[], true);
    syncConfig.devices=r.devices||syncConfig.devices||[];
    syncConfig.lastSync=Date.now();
    localStorage.setItem(SYNC_KEY,JSON.stringify(syncConfig));
    toast(manual?'Sync complete':'Saved & synced');
  }catch(e){
    console.error(e); toast('Sync failed — local data is safe');
  }finally{
    b.classList.remove('syncing'); updateBadge(); render();
  }
}
async function removeConnection(){
  if(!syncConfig) return;
  if(confirm('Remove Google connection from this device? Cloud data and other devices stay connected.')){
    try{ await api('removeDevice',{deviceId:deviceId()}); }catch(e){ console.warn(e); }
    syncConfig=null; localStorage.removeItem(SYNC_KEY);
    updateBadge(); render(); toast('This device was disconnected. Cloud data was kept.');
  }
}
async function exportCSV(){let a=await allTx(),rows=[['id','date','type','amount','category','method','note'],...a.map(x=>[x.id,x.date,x.type,x.amount,x.category,x.method,x.note])],csv=rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\\n'),aEl=document.createElement('a');aEl.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));aEl.download='expense-transactions.csv';aEl.click()}
async function clearLocal(){if(confirm('Clear local transactions from this device? Google Sheet will NOT be deleted.')){await clearTx();render();toast('Local data cleared.')}}
async function init(){
  db=await openDB(); meta=await getMeta(); await render(); updateBadge();
  if(syncConfig) syncNow(false);
  else discoverConnection().then(found=>{ if(found){ updateBadge(); render(); syncNow(false); }});
  setInterval(async()=>{
    if(!syncConfig){
      const found=await discoverConnection();
      if(found){updateBadge();render();syncNow(false);}
    } else syncNow(false);
  },120000);
}
init();