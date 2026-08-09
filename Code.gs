const SHEET_NAME = 'Transactions';

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(['id','created','date','type','amount','category','method','note']);
  }
  return ContentService.createTextOutput(JSON.stringify({ok:true})).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(SHEET_NAME);
    if (!sh) { setup(); sh = ss.getSheetByName(SHEET_NAME); }

    if (body.action === 'addTransaction') {
      const t = body.transaction || {};
      sh.appendRow([
        String(t.id || Utilities.getUuid()),
        Number(t.created || Date.now()),
        String(t.date || ''),
        String(t.type || ''),
        Number(t.amount || 0),
        String(t.category || ''),
        String(t.method || ''),
        String(t.note || '')
      ]);
      return json({ok:true});
    }

    if (body.action === 'getAll') {
      const values = sh.getDataRange().getValues();
      const transactions = values.slice(1).filter(r => r[0]).map(r => ({
        id:String(r[0]), created:Number(r[1]), date:String(r[2]),
        type:String(r[3]), amount:Number(r[4]), category:String(r[5]),
        method:String(r[6]), note:String(r[7])
      }));
      const income = transactions.filter(x=>x.type==='income').reduce((a,x)=>a+x.amount,0);
      const budget = Number(PropertiesService.getScriptProperties().getProperty('MONTHLY_BUDGET') || 0);
      return json({ok:true,transactions,income,budget});
    }

    if (body.action === 'setBudget') {
      PropertiesService.getScriptProperties().setProperty('MONTHLY_BUDGET',String(Number(body.budget||0)));
      return json({ok:true});
    }

    return json({ok:false,error:'Unknown action'});
  } catch(err) {
    return json({ok:false,error:String(err)});
  }
}

function doGet() {
  return json({ok:true,service:'Expense Planner API'});
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
