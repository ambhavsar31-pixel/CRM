// Usage: node import.js "Commercial Bids (Submissions).xlsx"   -> loads existing Smartsheet export (keeps old Project IDs)
const ExcelJS=require('exceljs'),{db,saveEntry}=require('./db'),DOMAIN=process.env.ALLOWED_DOMAIN||'cushwake.com';
const mail=n=>{n=String(n).trim();return n.includes('@')?n.toLowerCase():n.toLowerCase().replace(/\s+/g,'.')+'@'+DOMAIN};
const split=v=>v?String(v).split(',').map(mail).filter(x=>/^\S+@\S+$/.test(x)):[];
const iso=v=>v instanceof Date?v.toISOString().slice(0,10):null,txt=v=>v&&v.result!==undefined?v.result:v&&v.text?v.text:v;
(async()=>{const wb=new ExcelJS.Workbook();await wb.xlsx.readFile(process.argv[2]);const ws=wb.worksheets[0];
 const H={};ws.getRow(1).eachCell((c,i)=>H[String(c.value).trim()]=i);let n=0;
 ws.eachRow((row,i)=>{if(i===1)return;const g=k=>txt(row.getCell(H[k]).value),pid=g('Project ID');if(!pid||db.prepare('select 1 from entries where pid=?').get(pid))return;
  const num=v=>isNaN(+v)||v===null||v===''?null:+v;
  saveEntry(pid,{d:{probability:g('Probability'),client_name:g('Client Name'),project_address:g('Project Address'),city:g('Project Location (City)'),billing_city:g('Billing City'),pitch_status:g('Pitch Status'),project_type:g('Type of Project'),contract_type:g('Type of Contract'),option_provided:g('Option Provided'),date:iso(g('Date')),revision:g('Revision'),area_considered:g('Area Considered'),area_sqft:num(g('Area (in SqF)')),gr:num(g('GR (Excl. Taxes)')),remarks:g('Remarks'),latest_comment:g('Latest Comment')},
   ci:split(g('C&I Estimator')),mep:split(g('MEP Estimator')),revs:[]},String(g('Created By')||'import').toLowerCase(),true);n++});
 console.log('Imported',n,'entries');})();
