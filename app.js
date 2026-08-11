
const DB_NAME='ExpensePlannerV5DB',DB_VERSION=2,TX_STORE='transactions',META_STORE='meta',
GYM_STORE='gym',CARDIO_STORE='cardio',BODY_STORE='body',FOOD_STORE='food',HEALTH_STORE='health',
SYNC_KEY='expensePlannerV4Sync',DEVICE_KEY='expensePlannerV4Device',DISABLED_KEY='expensePlannerSyncDisabled';
const DEFAULT_API_URL='https://script.google.com/macros/s/AKfycby00swQ-oSPEPW4aWnyL-jf_suo_XQaSGCZ50T0KgAePXx8a4V95iSUO9VRO0NymqEopQ/exec';
let db,syncConfig=JSON.parse(localStorage.getItem(SYNC_KEY)||'null'),syncState='offline',syncDevices=[],currentView='dashboard',meta;
const defaults=[['Housing',5000,'🏠'],['Food',6000,'🍱'],['Transport',3000,'🚗'],['Shopping',2000,'🛍️'],['Bills & EMI',7000,'💳'],['Entertainment',2000,'🎬'],['Other',2000,'📦']];
const foodDB=[
 ['Rice, cooked',130,2.7,28.2,0.3],['Oats, dry',389,16.9,66.3,6.9],['Paneer',265,18.3,6.1,20.8],
 ['Curd',61,3.5,4.7,3.3],['Soya chunks, dry',345,52,33,0.5],['Chickpeas, cooked',164,8.9,27.4,2.6],
 ['Rajma, cooked',127,8.7,22.8,0.5],['Cucumber',15,0.7,3.6,0.1],['Carrot',41,0.9,9.6,0.2],
 ['Banana',89,1.1,22.8,0.3],['Peanuts',567,25.8,16.1,49.2],['Milk',61,3.2,4.8,3.3]
];
const exercises=['Bench Press','Incline Bench Press','Chest Press','Butterfly','Shoulder Press','Lateral Raise','Arnold Press','Lat Pulldown','Seated Row','Biceps Curl','Hammer Curl','Triceps Pushdown','Squat','Leg Press','Leg Extension','Leg Curl','Calf Raise','Deadlift','Other'];
const cardio=['Treadmill Walk','Treadmill Run','Cycling','Elliptical','Stair Climber','Walking','Other'];
const core=['Crunches','Leg Raises','Plank','Russian Twists','Ab Machine','Other'];
const healthOptions=['Headache','Back pain','Shoulder pain','Knee pain','Stomach / Gastric','Fatigue','Low energy','Sleep issue','Other'];
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:0});
const today=()=>new Date().toISOString().slice(0,10);
const monthLabel=d=>new Date((d||today())+'T00:00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const uid=()=>crypto.randomUUID?crypto.randomUUID():'ID-'+Date.now()+'-'+Math.random().toString(16).slice(2);
function openDB(){return new Promise((ok,no)=>{let r=indexedDB.open(DB_NAME,DB_VERSION);r.onupgradeneeded=()=>{let d=r.result;[TX_STORE,META_STORE,GYM_STORE,CARDIO_STORE,BODY_STORE,FOOD_STORE,HEALTH_STORE].forEach(s=>{if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:s===META_STORE?'key':'id'})})};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function all(store){return new Promise((ok,no)=>{let r=db.transaction(store).objectStore(store).getAll();r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
function put(store,x){return new Promise((ok,no)=>{let r=db.transaction(store,'readwrite').objectStore(store).put(x);r.onsuccess=ok;r.onerror=()=>no(r.error)})}
function remove(store,id){return new Promise((ok,no)=>{let r=db.transaction(store,'readwrite').objectStore(store).delete(id);r.onsuccess=ok;r.onerror=()=>no(r.error)})}
function allTx(){return all(TX_STORE)} function putTx(x){return put(TX_STORE,x)}
function getMeta(){return new Promise((ok,no)=>{let r=db.transaction(META_STORE).objectStore(META_STORE).get('meta');r.onsuccess=()=>ok(r.result?.value||{income:0,budget:0,categories:defaults.map(x=>({name:x[0],budget:x[1],icon:x[2]}))});r.onerror=()=>no(r.error)})}
function putMeta(){return put(META_STORE,{key:'meta',value:meta})}
function deviceId(){let x=localStorage.getItem(DEVICE_KEY);if(!x){x='DEV-'+uid();localStorage.setItem(DEVICE_KEY,x)}return x}
function totals(a){let spent=a.filter(x=>x.type==='expense').reduce((s,x)=>s+Number(x.amount),0),budget=Number(meta.budget||meta.categories.reduce((s,x)=>s+x.budget,0));return{spent,budget,available:Number(meta.income||0)-spent}}
function iconFor(c){return meta.categories.find(x=>x.name===c)?.icon||'₹'}
function txHtml(x){return `<div class="rowItem"><div class="rowIcon">${x.type==='income'?'💰':iconFor(x.category)}</div><div class="rowMain"><b>${esc(x.note||x.category||'Income')}</b><small>${esc(x.date)} · ${esc(x.category||'Income')}${x.method?' · '+esc(x.method):''}</small></div><div class="rowAmount ${x.type==='income'?'income':'expense'}">${x.type==='income'?'+':'−'}${money(x.amount)}</div></div>`}

async function render(){
 let a=await allTx();
 const fn={dashboard:home,finance:finance,gym:gym,cardio:cardioView,body:bodyView,food:foodView,health:healthView,settings:settings}[currentView]||home;
 document.getElementById('main').innerHTML=await fn(a);
 const titles={dashboard:'Home',finance:'Finance',gym:'Gym workouts',cardio:'Cardio & Core',body:'Body measurements',food:'Food & Calories',health:'Health log',settings:'Sync & Settings'};
 document.getElementById('pageTitle').textContent=titles[currentView];
 document.getElementById('eyebrow').textContent=currentView==='dashboard'?'TODAY':currentView.toUpperCase();
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===currentView));
}
function datePicker(id,value=today(),on=''){return `<div class="dateBar"><button onclick="shiftDate('${id}',-1)">‹</button><input id="${id}" type="date" value="${value}" ${on?`onchange="${on}"`:''}><button onclick="shiftDate('${id}',1)">›</button></div>`}
function shiftDate(id,delta){let e=document.getElementById(id);let d=new Date(e.value+'T00:00:00');d.setDate(d.getDate()+delta);e.value=d.toISOString().slice(0,10);if(window[`refresh_${id}`])window[`refresh_${id}`]()}
function quickCard(icon,title,sub,view){return `<button class="moduleCard" onclick="showView('${view}')"><span>${icon}</span><div><b>${title}</b><small>${sub}</small></div><strong>›</strong></button>`}

async function home(a){
 const t=totals(a),food=await all(FOOD_STORE),g=await all(GYM_STORE),b=await all(BODY_STORE);
 const todayFood=food.filter(x=>x.date===today()), kcal=todayFood.reduce((s,x)=>s+Number(x.calories||0),0),protein=todayFood.reduce((s,x)=>s+Number(x.protein||0),0);
 const latestBody=b.sort((x,y)=>y.date.localeCompare(x.date))[0];
 return `<section class="welcome"><div><span class="eyebrow">PERSONAL DASHBOARD</span><h2>Good ${new Date().getHours()<12?'morning':new Date().getHours()<18?'afternoon':'evening'} 👋</h2><p>One place for your money, body, food and training.</p></div><div class="avatar">✦</div></section>
 <div class="dateBar compact">${datePicker('homeDate',today())}</div>
 <section class="overviewGrid">
  <div class="statCard dark"><small>Money left</small><b>${money(t.available)}</b><span>${money(t.spent)} spent</span></div>
  <div class="statCard"><small>Today's calories</small><b>${Math.round(kcal)} kcal</b><span>${Math.round(protein)} g protein</span></div>
  <div class="statCard"><small>Latest weight</small><b>${latestBody?Number(latestBody.weight).toFixed(1):'—'} kg</b><span>${latestBody?latestBody.date:'Add measurement'}</span></div>
  <div class="statCard"><small>Workouts logged</small><b>${g.filter(x=>x.date===today()).length}</b><span>today</span></div>
 </section>
 <div class="sectionTitle"><div><span class="eyebrow">QUICK ADD</span><h3>Log something</h3></div></div>
 <div class="quickGrid">
  <button onclick="openExpense()" class="quickAdd money"><span>₹</span><b>Expense</b><small>Track spending</small></button>
  <button onclick="openGymModal()" class="quickAdd gym"><span>🏋️</span><b>Workout</b><small>Log exercise</small></button>
  <button onclick="openFoodModal()" class="quickAdd food"><span>🍽️</span><b>Food</b><small>Calories & grams</small></button>
  <button onclick="openBodyModal()" class="quickAdd body"><span>📏</span><b>Body</b><small>Measurements</small></button>
 </div>
 <div class="sectionTitle"><div><span class="eyebrow">YOUR ROUTINE</span><h3>Modules</h3></div></div>
 <div class="moduleGrid">
 ${quickCard('₹','Finance','Expenses, income & budget','finance')}
 ${quickCard('🏋️','Gym','Workouts, sets & reps','gym')}
 ${quickCard('🏃','Cardio & Core','Time, distance & reps','cardio')}
 ${quickCard('📏','Body','Monthly measurements','body')}
 ${quickCard('🍽️','Food','Meals, grams & calories','food')}
 ${quickCard('❤️','Health','Issues, severity & notes','health')}
 </div>
 <div class="sectionTitle"><div><span class="eyebrow">RECENT</span><h3>Transactions</h3></div><button onclick="showView('finance')">See all</button></div>
 <div class="listCard">${a.slice().sort((x,y)=>y.created-x.created).slice(0,4).map(txHtml).join('')||'<div class="empty">No transactions yet.</div>'}</div>`;
}
async function finance(a){
 const t=totals(a),p=t.budget?Math.min(100,t.spent/t.budget*100):0;
 return `<div class="pageIntro"><span class="eyebrow">MONEY</span><h2>Finance</h2><p>Plan, track and understand your spending.</p></div>
 <div class="heroFinance"><small>Available this month</small><strong>${money(t.available)}</strong><div><span>Income ${money(meta.income)}</span><span>Spent ${money(t.spent)}</span></div></div>
 <div class="summaryGrid"><div class="statCard"><small>Budget</small><b>${money(t.budget)}</b><span>${Math.round(p)}% used</span></div><div class="statCard"><small>Today's spend</small><b>${money(a.filter(x=>x.type==='expense'&&x.date===today()).reduce((s,x)=>s+x.amount,0))}</b><span>${syncConfig?'Synced':'Local'}</span></div></div>
 <div class="actionRow"><button class="primary" onclick="openExpense()">＋ Expense</button><button onclick="openIncome()">＋ Income</button><button onclick="editPlan()">Budget</button></div>
 <div class="sectionTitle"><h3>Recent expenses</h3></div><div class="listCard">${a.slice().sort((x,y)=>y.created-x.created).map(txHtml).join('')||'<div class="empty">No transactions yet.</div>'}</div>`;
}
async function gym(){
 const d=document.getElementById('gymDate')?.value||today(), rows=(await all(GYM_STORE)).filter(x=>x.date===d).sort((a,b)=>b.created-a.created);
 return `<div class="pageIntro"><span class="eyebrow">TRAINING</span><h2>Gym workouts</h2><p>Record every exercise, set, rep and weight.</p></div>${datePicker('gymDate',d)}
 <div class="actionRow"><button class="primary" onclick="openGymModal()">＋ Add workout</button><button onclick="showView('cardio')">Cardio & Core</button></div>
 <div class="listCard">${rows.map(x=>`<div class="rowItem"><div class="rowIcon">🏋️</div><div class="rowMain"><b>${esc(x.exercise)}</b><small>${esc(x.muscle||'')} · ${x.sets} sets × ${x.reps} reps${x.weight?` · ${x.weight} kg`:''}</small></div><button class="deleteBtn" onclick="deleteHealth('${GYM_STORE}','${x.id}')">×</button></div>`).join('')||'<div class="empty">No workout logged for this date.</div>'}</div>`;
}
async function cardioView(){
 const d=document.getElementById('cardioDate')?.value||today(), rows=(await all(CARDIO_STORE)).filter(x=>x.date===d).sort((a,b)=>b.created-a.created);
 return `<div class="pageIntro"><span class="eyebrow">CONDITIONING</span><h2>Cardio & Core</h2><p>Track cardio time plus core sets and reps.</p></div>${datePicker('cardioDate',d)}
 <div class="togglePills"><button class="active">Cardio</button><button>Core</button></div>
 <div class="actionRow"><button class="primary" onclick="openCardioModal()">＋ Add session</button></div>
 <div class="listCard">${rows.map(x=>`<div class="rowItem"><div class="rowIcon">${x.kind==='core'?'🧱':'🏃'}</div><div class="rowMain"><b>${esc(x.exercise)}</b><small>${x.kind==='core'?`${x.sets} sets × ${x.reps} reps${x.duration?` · ${x.duration} sec`:''}`:`${x.duration||0} min${x.distance?` · ${x.distance} km`:''}`}</small></div><button class="deleteBtn" onclick="deleteHealth('${CARDIO_STORE}','${x.id}')">×</button></div>`).join('')||'<div class="empty">No cardio/core log for this date.</div>'}</div>`;
}
async function bodyView(){
 const rows=(await all(BODY_STORE)).sort((a,b)=>b.date.localeCompare(a.date));
 return `<div class="pageIntro"><span class="eyebrow">PROGRESS</span><h2>Body measurements</h2><p>Monthly records so you can see your physical progress.</p></div>
 <div class="actionRow"><button class="primary" onclick="openBodyModal()">＋ Add measurement</button></div>
 ${rows.length?`<div class="measurementTable">${rows.map(x=>`<div class="measureCard"><div><b>${monthLabel(x.date)}</b><small>${x.date}</small></div><strong>${Number(x.weight||0).toFixed(1)} kg</strong><div class="measureGrid">${[['Chest',x.chest],['Shoulder',x.shoulder],['Back',x.back],['Waist',x.waist],['Thigh',x.thigh],['Arm',x.arm]].map(([n,v])=>`<span><small>${n}</small><b>${v||'—'} cm</b></span>`).join('')}</div><button class="deleteBtn" onclick="deleteHealth('${BODY_STORE}','${x.id}')">Delete</button></div>`).join('')}</div>`:'<div class="emptyCard">No measurements yet.<br>Add your first monthly record.</div>'}`;
}
async function foodView(){
 const d=document.getElementById('foodDate')?.value||today(), rows=(await all(FOOD_STORE)).filter(x=>x.date===d), kcal=rows.reduce((s,x)=>s+x.calories,0),protein=rows.reduce((s,x)=>s+x.protein,0);
 return `<div class="pageIntro"><span class="eyebrow">NUTRITION</span><h2>Food & Calories</h2><p>Log food freely by meal and grams.</p></div>${datePicker('foodDate',d)}
 <div class="nutritionHero"><div><small>Calories</small><b>${Math.round(kcal)} kcal</b></div><div><small>Protein</small><b>${Math.round(protein)} g</b></div><div><small>Entries</small><b>${rows.length}</b></div></div>
 <div class="mealGrid">${['Breakfast','Lunch','Snack','Dinner','Cheat Meal'].map(m=>`<button onclick="openFoodModal('${m}')"><span>${m==='Breakfast'?'🌅':m==='Lunch'?'☀️':m==='Snack'?'🍎':m==='Dinner'?'🌙':'🍕'}</span><b>${m}</b><small>${rows.filter(x=>x.meal===m).length} items</small></button>`).join('')}</div>
 <div class="listCard">${rows.map(x=>`<div class="rowItem"><div class="rowIcon">🍽️</div><div class="rowMain"><b>${esc(x.food)}</b><small>${esc(x.meal)} · ${x.grams} g · ${Math.round(x.calories)} kcal · ${Math.round(x.protein)} g protein</small></div><button class="deleteBtn" onclick="deleteHealth('${FOOD_STORE}','${x.id}')">×</button></div>`).join('')||'<div class="empty">No food logged for this date.</div>'}</div>`;
}
async function healthView(){
 const rows=(await all(HEALTH_STORE)).sort((a,b)=>b.date.localeCompare(a.date));
 return `<div class="pageIntro"><span class="eyebrow">WELLNESS</span><h2>Health log</h2><p>Record issues, severity and notes over time.</p></div>
 <div class="actionRow"><button class="primary" onclick="openHealthModal()">＋ Add health issue</button></div>
 <div class="issueGrid">${healthOptions.map(o=>`<button onclick="openHealthModal('${o}')">${o}</button>`).join('')}</div>
 <div class="listCard">${rows.map(x=>`<div class="issueCard"><div><b>${esc(x.issue)}</b><small>${x.date} · Severity ${x.severity}/10</small></div><p>${esc(x.note||'No notes')}</p><button class="deleteBtn" onclick="deleteHealth('${HEALTH_STORE}','${x.id}')">×</button></div>`).join('')||'<div class="empty">No health issues logged.</div>'}</div>`;
}
async function settings(){
 const last=syncConfig?.lastSync?new Date(syncConfig.lastSync).toLocaleString():'Never';
 const connected=!!syncConfig, online=syncState==='online';
 const title=connected?(online?'Google Sheets connected':'Google Sheets connection saved'):'Google Sheets not connected';
 const sub=connected?(online?`Active on this device · Last sync ${last}`:'Saved on this device · Connection could not be reached right now'):'Connect once to make this sheet available on all your devices.';
 const action=connected?`<button onclick="syncNow(true)">${online?'Sync now':'Retry connection'}</button>`:`<button onclick="connectWizard()">Connect Google Sheets</button>`;
 const devices=syncDevices.map(d=>{const seen=new Date(d.lastSeen).getTime(),live=online && (Date.now()-seen<5*60*1000);return `<div class="deviceLine"><span class="deviceDot ${live?'live':''}"></span><div class="grow"><b>${esc(d.deviceName||'Device')}</b><small>${live?'Online':'Offline'} · Last seen ${new Date(d.lastSeen).toLocaleString()}</small></div></div>`}).join('');
 return `<div class="pageIntro"><span class="eyebrow">SYSTEM</span><h2>Sync & Settings</h2><p>One shared Google Sheet connection. Once connected, other devices discover it automatically.</p></div>
 <div class="syncHero ${online?'connected':''}"><div><span class="syncDot"></span><b>${title}</b><small>${sub}</small></div>${action}</div>
 <div class="settingCard"><div class="settingRow"><div class="grow"><b>Google Sheets</b><small>${connected?esc(syncConfig.sheetLabel||'Connected'): 'Not connected'}</small></div><span class="status ${online?'connected':''}">${online?'ONLINE':connected?'OFFLINE':'NOT CONNECTED'}</span></div>
 ${connected?`<div class="settingRow"><div class="grow"><b>Shared connection</b><small>${esc(syncConfig.connectionId||'')} · This ID is shared across devices.</small></div></div><div class="settingRow"><div class="grow"><b>Connected devices</b><small>${syncDevices.length||0} device(s) using this sheet</small></div></div>${devices?`<div class="deviceList">${devices}</div>`:''}<div class="settingRow"><div class="grow"><b>Remove this device</b><small>Stops automatic reconnection on this device. Cloud data remains.</small></div><button onclick="removeConnection()">Remove</button></div>`:''}</div>
 <div class="settingCard"><div class="settingRow"><div class="grow"><b>Export finance CSV</b><small>Download transactions.</small></div><button onclick="exportCSV()">Export</button></div></div>`;
}

function openModal(x){document.getElementById('modalContent').innerHTML=x;document.getElementById('modal').classList.remove('hidden')}
function closeModal(){document.getElementById('modal').classList.add('hidden')}
function modalOutside(e){if(e.target.id==='modal')closeModal()}
function openQuickAdd(){openModal(`<h2>Quick add</h2><div class="quickModal"><button onclick="closeModal();openExpense()">₹<b>Expense</b><small>Finance</small></button><button onclick="closeModal();openGymModal()">🏋️<b>Workout</b><small>Gym</small></button><button onclick="closeModal();openFoodModal()">🍽️<b>Food</b><small>Nutrition</small></button><button onclick="closeModal();openBodyModal()">📏<b>Body</b><small>Measurements</small></button><button onclick="closeModal();openHealthModal()">❤️<b>Health</b><small>Issue</small></button></div>`)}

function form(type){let cats=meta.categories.map(c=>`<option value="${esc(c.name)}">${c.icon} ${esc(c.name)}</option>`).join('');return `<h2>Add ${type==='expense'?'Expense':'Income'}</h2><div class="field"><label>Amount</label><input id="amount" type="number" inputmode="decimal" placeholder="₹ 0"></div>${type==='expense'?`<div class="field"><label>Category</label><select id="category">${cats}</select></div>`:''}<div class="field"><label>Date</label><input id="date" type="date" value="${today()}"></div>${type==='expense'?`<div class="field"><label>Payment method</label><select id="method"><option>UPI</option><option>Cash</option><option>Debit Card</option><option>Credit Card</option><option>Bank Transfer</option></select></div>`:''}<div class="field"><label>Note</label><input id="note" placeholder="${type==='expense'?'e.g. Groceries':'e.g. Salary'}"></div><button class="submit" onclick="addTx('${type}')">Save ${type}</button>`}
function openExpense(){openModal(form('expense'))}function openIncome(){openModal(form('income'))}
async function addTx(type){let amount=Number(document.getElementById('amount').value);if(!amount)return alert('Enter a valid amount.');let x={id:uid(),created:Date.now(),updated:Date.now(),deleted:false,type,amount,category:type==='expense'?document.getElementById('category').value:'Income',date:document.getElementById('date').value,method:document.getElementById('method')?.value||'',note:document.getElementById('note').value.trim()};await putTx(x);if(type==='income')meta.income+=amount;await putMeta();closeModal();render();if(syncConfig)syncNow(false)}

function openGymModal(){
 openModal(`<h2>Log workout</h2><div class="field"><label>Date</label><input id="gDate" type="date" value="${today()}"></div><div class="field"><label>Muscle / workout</label><select id="gMuscle"><option>Chest</option><option>Back</option><option>Shoulders</option><option>Arms</option><option>Legs</option><option>Full body</option></select></div><div class="field"><label>Exercise</label><select id="gExercise">${exercises.map(x=>`<option>${x}</option>`).join('')}</select></div><div class="twoFields"><div class="field"><label>Weight (kg)</label><input id="gWeight" type="number" step="0.5"></div><div class="field"><label>Sets</label><input id="gSets" type="number" value="3"></div></div><div class="field"><label>Reps</label><input id="gReps" type="number" value="10"></div><button class="submit" onclick="saveGym()">Save workout</button>`)
}
async function saveGym(){await put(GYM_STORE,{id:uid(),created:Date.now(),updated:Date.now(),date:document.getElementById('gDate').value,muscle:document.getElementById('gMuscle').value,exercise:document.getElementById('gExercise').value,weight:Number(document.getElementById('gWeight').value||0),sets:Number(document.getElementById('gSets').value||0),reps:Number(document.getElementById('gReps').value||0)});closeModal();render();}

function openCardioModal(){openModal(`<h2>Log cardio / core</h2><div class="field"><label>Date</label><input id="cDate" type="date" value="${today()}"></div><div class="field"><label>Type</label><select id="cKind"><option value="cardio">Cardio</option><option value="core">Core</option></select></div><div class="field"><label>Exercise</label><select id="cExercise">${cardio.map(x=>`<option>${x}</option>`).join('')}</select></div><div class="twoFields"><div class="field"><label>Minutes</label><input id="cDuration" type="number"></div><div class="field"><label>Distance km</label><input id="cDistance" type="number" step="0.1"></div></div><div class="twoFields"><div class="field"><label>Sets</label><input id="cSets" type="number"></div><div class="field"><label>Reps</label><input id="cReps" type="number"></div></div><button class="submit" onclick="saveCardio()">Save session</button>`)}
async function saveCardio(){await put(CARDIO_STORE,{id:uid(),created:Date.now(),updated:Date.now(),date:document.getElementById('cDate').value,kind:document.getElementById('cKind').value,exercise:document.getElementById('cExercise').value,duration:Number(document.getElementById('cDuration').value||0),distance:Number(document.getElementById('cDistance').value||0),sets:Number(document.getElementById('cSets').value||0),reps:Number(document.getElementById('cReps').value||0)});closeModal();render()}

function openBodyModal(){openModal(`<h2>Monthly measurement</h2><div class="field"><label>Date</label><input id="bDate" type="date" value="${today()}"></div><div class="twoFields"><div class="field"><label>Weight kg</label><input id="bWeight" type="number" step="0.1"></div><div class="field"><label>Height cm</label><input id="bHeight" type="number"></div></div><div class="measureInputs">${['chest','shoulder','back','waist','hips','legs','thigh','arm','calf'].map(x=>`<div class="field"><label>${x[0].toUpperCase()+x.slice(1)} cm</label><input id="b_${x}" type="number" step="0.1"></div>`).join('')}</div><button class="submit" onclick="saveBody()">Save measurement</button>`)}
async function saveBody(){let x={id:uid(),created:Date.now(),updated:Date.now(),date:document.getElementById('bDate').value,weight:Number(document.getElementById('bWeight').value||0),height:Number(document.getElementById('bHeight').value||0)};['chest','shoulder','back','waist','hips','legs','thigh','arm','calf'].forEach(k=>x[k]=Number(document.getElementById('b_'+k).value||0));await put(BODY_STORE,x);closeModal();render()}

function openFoodModal(meal='Breakfast'){
 const opts=foodDB.map(x=>`<option value="${esc(x[0])}">${esc(x[0])}</option>`).join('');
 openModal(`<h2>Log food</h2><div class="field"><label>Date</label><input id="fDate" type="date" value="${today()}"></div><div class="field"><label>Meal</label><select id="fMeal">${['Breakfast','Lunch','Snack','Dinner','Cheat Meal'].map(x=>`<option ${x===meal?'selected':''}>${x}</option>`).join('')}</select></div><div class="field"><label>Food</label><select id="fFood">${opts}<option value="__custom">Custom food</option></select></div><div class="field"><label>Quantity (grams)</label><input id="fGrams" type="number" value="100"></div><div id="customFood"></div><button class="submit" onclick="saveFood()">Calculate & Save</button>`)
 document.getElementById('fFood').onchange=()=>document.getElementById('customFood').innerHTML=document.getElementById('fFood').value==='__custom'?`<div class="twoFields"><div class="field"><label>Food name</label><input id="cfName"></div><div class="field"><label>kcal / 100g</label><input id="cfKcal" type="number"></div></div><div class="twoFields"><div class="field"><label>Protein / 100g</label><input id="cfProtein" type="number"></div><div class="field"><label>Carbs / 100g</label><input id="cfCarbs" type="number"></div></div>`:'';
}
async function saveFood(){
 let name=document.getElementById('fFood').value, grams=Number(document.getElementById('fGrams').value||0),row=foodDB.find(x=>x[0]===name);
 let kcal100,protein100,carbs100,fat100;
 if(name==='__custom'){name=document.getElementById('cfName').value.trim()||'Custom food';kcal100=Number(document.getElementById('cfKcal').value||0);protein100=Number(document.getElementById('cfProtein').value||0);carbs100=Number(document.getElementById('cfCarbs').value||0);fat100=0}else{kcal100=row[1];protein100=row[2];carbs100=row[3];fat100=row[4]}
 await put(FOOD_STORE,{id:uid(),created:Date.now(),updated:Date.now(),date:document.getElementById('fDate').value,meal:document.getElementById('fMeal').value,food:name,grams,calories:kcal100*grams/100,protein:protein100*grams/100,carbs:carbs100*grams/100,fat:fat100*grams/100});
 closeModal();render();
}
function openHealthModal(issue=''){
 openModal(`<h2>Health issue</h2><div class="field"><label>Date</label><input id="hDate" type="date" value="${today()}"></div><div class="field"><label>Issue</label><select id="hIssue">${healthOptions.map(x=>`<option ${x===issue?'selected':''}>${x}</option>`).join('')}</select></div><div class="field"><label>Severity: <span id="sevVal">5</span>/10</label><input id="hSeverity" type="range" min="1" max="10" value="5" oninput="sevVal.textContent=this.value"></div><div class="field"><label>Notes</label><textarea id="hNote" rows="4" placeholder="What happened?"></textarea></div><button class="submit" onclick="saveHealth()">Save issue</button>`)
}
async function saveHealth(){await put(HEALTH_STORE,{id:uid(),created:Date.now(),updated:Date.now(),date:document.getElementById('hDate').value,issue:document.getElementById('hIssue').value,severity:Number(document.getElementById('hSeverity').value),note:document.getElementById('hNote').value.trim()});closeModal();render()}
async function deleteHealth(store,id){if(confirm('Delete this record?')){await remove(store,id);render()}}
function editPlan(){openModal(`<h2>Monthly budget</h2><div class="field"><label>Income</label><input id="planIncome" type="number" value="${meta.income}"></div><div class="field"><label>Total budget</label><input id="planBudget" type="number" value="${meta.budget}"></div><button class="submit" onclick="savePlan()">Save</button>`)}
async function savePlan(){meta.income=Number(document.getElementById('planIncome').value)||0;meta.budget=Number(document.getElementById('planBudget').value)||0;await putMeta();closeModal();render();if(syncConfig)syncNow(false)}
function openDrawer(){document.getElementById('drawer').classList.add('open');document.getElementById('backdrop').classList.remove('hidden')}
function closeDrawer(){document.getElementById('drawer').classList.remove('open');document.getElementById('backdrop').classList.add('hidden')}
function showView(v){currentView=v;render();window.scrollTo({top:0,behavior:'smooth'})}
function toast(s){let t=document.getElementById('toast');t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2400)}
function updateBadge(){let b=document.getElementById('syncBadge');if(!b)return;b.classList.toggle('online',syncState==='online');b.querySelector('span').textContent=syncState==='online'?'Online':syncConfig?'Offline':'Offline'}
async function api(action,payload={}){let cfg=syncConfig;if(!cfg?.url)throw Error('Not connected');let r=await fetch(cfg.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,connectionId:cfg.connectionId||'',deviceId:deviceId(),deviceName:cfg.deviceName||detectDeviceName(),...payload})});return r.json()}
function detectDeviceName(){return /iPhone|iPad|Android/i.test(navigator.userAgent)?'iPhone':'Laptop'}
function saveConnection(r,url,name){const c=r.connection||{};syncConfig={url:url||DEFAULT_API_URL,connectionId:c.connectionId||'',deviceName:name||detectDeviceName(),sheetLabel:c.sheetLabel||'Life Planner',sheetId:c.sheetId||'',lastSync:Date.now()};localStorage.setItem(SYNC_KEY,JSON.stringify(syncConfig));localStorage.removeItem(DISABLED_KEY);syncDevices=r.devices||[];syncState='online';}
async function discoverConnection(){if(localStorage.getItem(DISABLED_KEY)==='1')return false;const url=syncConfig?.url||DEFAULT_API_URL;try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'discover',deviceId:deviceId(),deviceName:syncConfig?.deviceName||detectDeviceName()})}).then(x=>x.json());if(!r.ok)throw Error(r.error||'Discovery failed');if(r.connection){saveConnection(r,url,syncConfig?.deviceName||detectDeviceName());return true}syncState='offline';return false}catch(e){syncState=syncConfig?'offline':'offline';console.warn('Google Sheets discovery failed',e);return false}}
async function connectWizard(){
 if(syncConfig){await syncNow(true);return;}
 const url=DEFAULT_API_URL;
 try{const r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'discover',deviceId:deviceId(),deviceName:detectDeviceName()})}).then(x=>x.json());if(r.connection){saveConnection(r,url,detectDeviceName());closeModal();updateBadge();await render();toast('Existing Google Sheet connection found.');return;}
 }catch(e){}
 openModal(`<h2>Connect Google Sheets</h2><p class="subtle">No active sheet connection was found. Enter the Google Sheet ID once. After that, every other device will discover the same connection automatically.</p><div class="field"><label>Google Sheet ID or full URL</label><input id="sheetId" placeholder="1AbC... or https://docs.google.com/spreadsheets/d/.../"></div><div class="field"><label>Device name</label><input id="deviceName" value="${detectDeviceName()}"></div><button class="submit" onclick="startConnection()">Connect & Merge</button>`)}
async function startConnection(){let sheetId=document.getElementById('sheetId').value.trim(),name=document.getElementById('deviceName').value.trim()||detectDeviceName();if(!sheetId)return alert('Enter the Google Sheet ID or full Google Sheet URL.');let url=DEFAULT_API_URL;try{let r=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'connect',sheetId,deviceId:deviceId(),deviceName:name})}).then(x=>x.json());if(!r.ok)throw Error(r.error||'Connection failed');saveConnection(r,url,name);closeModal();updateBadge();await render();toast('Google Sheets connected on this device.')}catch(e){console.error(e);alert('Connection failed: '+e.message)}}
async function syncNow(manual){if(!syncConfig){await discoverConnection();if(!syncConfig)return connectWizard();}let b=document.getElementById('syncBadge');if(b){b.classList.add('syncing');b.querySelector('span').textContent='Syncing…'}try{let r=await api('getAll');if(!r.ok)throw Error(r.error||'Sync failed');syncDevices=r.devices||[];syncConfig.lastSync=Date.now();localStorage.setItem(SYNC_KEY,JSON.stringify(syncConfig));syncState='online';toast(manual?'Sync complete':'Synced')}catch(e){console.error(e);syncState='offline';toast('Google Sheets is offline — local data is safe')}finally{if(b)b.classList.remove('syncing');updateBadge();render()}}
function removeConnection(){if(confirm('Remove this device from the connection? Cloud data remains and this device will stay disconnected until you choose Connect again.')){syncConfig=null;syncDevices=[];syncState='offline';localStorage.removeItem(SYNC_KEY);localStorage.setItem(DISABLED_KEY,'1');updateBadge();render();toast('Device disconnected')}}
async function exportCSV(){let a=await allTx(),rows=[['id','date','type','amount','category','method','note'],...a.map(x=>[x.id,x.date,x.type,x.amount,x.category,x.method,x.note])],csv=rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n'),aEl=document.createElement('a');aEl.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));aEl.download='life-planner-transactions.csv';aEl.click()}
async function init(){db=await openDB();meta=await getMeta();await render();updateBadge();if(syncConfig)syncNow(false);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&syncConfig)syncNow(false)});window.addEventListener('online',()=>syncConfig&&syncNow(false));setInterval(()=>syncConfig&&syncNow(false),120000)}
init();
