const KEY='expensePlannerV1';
const defaultData={income:0,budget:0,transactions:[],categories:[
{name:'Housing',budget:5000},{name:'Food',budget:6000},{name:'Transport',budget:3000},
{name:'Shopping',budget:2000},{name:'Bills & EMI',budget:7000},{name:'Other',budget:2000}
]};
let data=JSON.parse(localStorage.getItem(KEY)||JSON.stringify(defaultData));
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:0});
const save=()=>localStorage.setItem(KEY,JSON.stringify(data));
function totals(){let spent=data.transactions.filter(x=>x.type==='expense').reduce((a,x)=>a+x.amount,0);return {spent,budget:data.budget||data.categories.reduce((a,x)=>a+x.budget,0),available:(data.income||0)-spent}}

const SYNC_KEY='expensePlannerSyncV1';
let syncUrl=localStorage.getItem(SYNC_KEY)||'';

async function api(action,payload={}){
  if(!syncUrl) return null;
  const r=await fetch(syncUrl,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,...payload})});
  return await r.json();
}
async function syncAll(){
  if(!syncUrl) return;
  try{
    const r=await api('getAll');
    if(r && r.ok && Array.isArray(r.transactions)){
      data.transactions=r.transactions;
      data.income=Number(r.income||0);
      data.budget=Number(r.budget||0);
      save(); document.getElementById('monthBtn').onclick=openSync;
render();
    }
  }catch(e){ console.warn('Sync failed',e); }
}
async function pushTransaction(tx){
  if(!syncUrl) return;
  try{ await api('addTransaction',{transaction:tx}); }catch(e){ console.warn('Push failed',e); }
}
function openSync(){
 document.getElementById('modal').classList.remove('hidden');
 document.getElementById('modalContent').innerHTML=`<h2>Cloud sync</h2>
 <p style="color:#6b7280">Paste your deployed Google Apps Script Web App URL here. Your app will keep a local copy and sync transactions to your private Google Sheet.</p>
 <div class="field"><label>Google Apps Script URL</label><input id="syncUrl" value="${syncUrl}" placeholder="https://script.google.com/macros/s/.../exec"></div>
 <button class="submit" onclick="saveSync()">Save & sync</button>
 <button class="submit" style="margin-top:8px;background:#fff;color:#111827;border:1px solid #ddd" onclick="syncAll()">Sync now</button>`;
}
function saveSync(){
 syncUrl=document.getElementById('syncUrl').value.trim();
 if(syncUrl)localStorage.setItem(SYNC_KEY,syncUrl); else localStorage.removeItem(SYNC_KEY);
 closeModal(); syncAll();
}

function render(){
 let t=totals(); document.getElementById('income').textContent=money(data.income);document.getElementById('spent').textContent=money(t.spent);
 document.getElementById('available').textContent=money(t.available);document.getElementById('budget').textContent=money(t.budget);
 document.getElementById('budgetText').textContent=money(Math.max(t.budget-t.spent,0))+' remaining';
 document.getElementById('progress').style.width=Math.min(100,t.budget? t.spent/t.budget*100:0)+'%';
 let today=new Date().toISOString().slice(0,10), td=data.transactions.filter(x=>x.type==='expense'&&x.date===today).reduce((a,x)=>a+x.amount,0);
 document.getElementById('today').textContent=money(td);
 document.getElementById('dailyHint').textContent=t.budget?money(Math.max(t.budget-t.spent,0))+' left in budget':'Set a monthly budget';
 document.getElementById('categories').innerHTML=data.categories.map(c=>{let s=data.transactions.filter(x=>x.type==='expense'&&x.category===c.name).reduce((a,x)=>a+x.amount,0);return `<div class="cat"><div class="catTop"><span>${c.name}</span><span>${money(s)} / ${money(c.budget)}</span></div><div class="bar"><i style="width:${Math.min(100,c.budget?s/c.budget*100:0)}%"></i></div></div>`}).join('');
 let recent=data.transactions.slice().sort((a,b)=>b.created-a).slice(0,5);
 document.getElementById('recent').innerHTML=recent.length?recent.map(tx=>`<div class="tx"><div><strong>${tx.category||tx.type}</strong><small>${tx.date} · ${tx.method||'—'}${tx.note?' · '+tx.note:''}</small></div><div class="amount">${tx.type==='income'?'+':'−'}${money(tx.amount)}</div></div>`).join(''):'<div class="empty">No transactions yet.<br>Tap + to add one.</div>';
 document.getElementById('insight').textContent= t.spent===0?'Start logging expenses and the dashboard will learn your spending pattern.':(t.spent>t.budget?'⚠️ You are over your monthly budget.':'✅ You are currently within your monthly budget.');
}
function openExpense(){modal('expense')}
function openIncome(){modal('income')}
function modal(kind){
 document.getElementById('modal').classList.remove('hidden');
 let cats=data.categories.map(c=>`<option>${c.name}</option>`).join('');
 document.getElementById('modalContent').innerHTML=kind==='expense'?`<h2>Add expense</h2>
 <div class="field"><label>Amount</label><input id="amount" type="number" inputmode="decimal" placeholder="₹ 0"></div>
 <div class="field"><label>Category</label><select id="category">${cats}</select></div>
 <div class="field"><label>Date</label><input id="date" type="date" value="${new Date().toISOString().slice(0,10)}"></div>
 <div class="field"><label>Payment method</label><select id="method"><option>UPI</option><option>Cash</option><option>Debit Card</option><option>Credit Card</option><option>Bank Transfer</option></select></div>
 <div class="field"><label>Note</label><input id="note" placeholder="Optional"></div>
 <button class="submit" onclick="addTx('expense')">Save expense</button>`:
 `<h2>Add income</h2><div class="field"><label>Amount</label><input id="amount" type="number" inputmode="decimal" placeholder="₹ 0"></div><div class="field"><label>Source</label><input id="note" placeholder="Salary, freelance, etc."></div><div class="field"><label>Date</label><input id="date" type="date" value="${new Date().toISOString().slice(0,10)}"></div><button class="submit" onclick="addTx('income')">Save income</button>`;
}
function addTx(type){let amount=Number(document.getElementById('amount').value);if(!amount)return alert('Enter an amount');data.transactions.push({id:crypto.randomUUID(),type,amount,category:type==='expense'?document.getElementById('category').value:'Income',date:document.getElementById('date').value,method:document.getElementById('method')?.value||'',note:document.getElementById('note')?.value||'',created:Date.now()});if(type==='income')data.income+=amount;save();pushTransaction(data.transactions[data.transactions.length-1]);closeModal();render()}
function closeModal(){document.getElementById('modal').classList.add('hidden')}
function showTab(tab){if(tab==='dashboard'){render();return}let title=tab==='transactions'?'Transactions':tab==='planner'?'Monthly Planner':'Reports';document.getElementById('modal').classList.remove('hidden');if(tab==='transactions'){let rows=data.transactions.slice().sort((a,b)=>b.created-a).map(x=>`<tr><td>${x.date}</td><td>${x.category}</td><td>${x.type}</td><td>${money(x.amount)}</td></tr>`).join('');document.getElementById('modalContent').innerHTML=`<h2>${title}</h2><table><tr><th>Date</th><th>Category</th><th>Type</th><th>Amount</th></tr>${rows||'<tr><td colspan="4">No data</td></tr>'}</table>`}
else if(tab==='planner'){document.getElementById('modalContent').innerHTML=`<h2>Monthly Planner</h2><div class="field"><label>Monthly income</label><input id="planIncome" type="number" value="${data.income}"></div><div class="field"><label>Total monthly budget</label><input id="planBudget" type="number" value="${totals().budget}"></div><button class="submit" onclick="savePlan()">Save plan</button>`}
else {let t=totals();document.getElementById('modalContent').innerHTML=`<h2>Reports</h2><div class="card"><small>Total income</small><h2>${money(data.income)}</h2><small>Total expenses</small><h2>${money(t.spent)}</h2><small>Net remaining</small><h2>${money(t.available)}</h2></div><div class="card" style="margin-top:12px"><b>Top categories</b>${data.categories.map(c=>{let s=data.transactions.filter(x=>x.category===c.name&&x.type==='expense').reduce((a,x)=>a+x.amount,0);return `<p>${c.name}: <b>${money(s)}</b></p>`}).join('')}</div>`}}
function savePlan(){data.income=Number(document.getElementById('planIncome').value)||0;data.budget=Number(document.getElementById('planBudget').value)||0;save();pushTransaction(data.transactions[data.transactions.length-1]);closeModal();render()}
render();
