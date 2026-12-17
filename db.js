const Database=require('better-sqlite3'),crypto=require('crypto');
const db=new Database(process.env.DB_FILE||'crm.db');
db.exec(`create table if not exists users(email text primary key,name text,pass text,role text,api_key text);
create table if not exists entries(pid text primary key,d text,created_by text,created_on text,modified_by text,modified_on text);
create table if not exists members(pid text,email text,kind text,primary key(pid,email,kind));
create table if not exists revs(id integer primary key autoincrement,pid text,rev text,date text,gr real,note text);
create table if not exists seq(y text primary key,n integer);`);
// Project ID algorithm: P + YY + 5-digit yearly sequence + weighted check character (e.g. P2600001K)
const A='0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const chk=s=>{let t=0;[...s].forEach((c,i)=>t+=c.charCodeAt(0)*(i+3));return A[t%A.length]};
const newPid=()=>db.transaction(()=>{const y=String(new Date().getFullYear()).slice(2);
 const n=((db.prepare('select n from seq where y=?').get(y)||{n:0}).n)+1;
 db.prepare('insert or replace into seq values(?,?)').run(y,n);const b='P'+y+String(n).padStart(5,'0');return b+chk(b)})();
const FIELDS=['probability','client_name','project_address','city','billing_city','pitch_status','project_type','contract_type','option_provided','date','year','revision','area_considered','area_sqft','gr','cost_sqft','remarks','latest_comment','closed_rev','closed_on'];
function saveEntry(pid,b,user,isNew){
 const d={};FIELDS.forEach(k=>{if(b.d&&b.d[k]!==undefined&&b.d[k]!=='')d[k]=b.d[k]});
 ['area_sqft','gr'].forEach(k=>{if(d[k]!=null)d[k]=+d[k]||null});
 d.year=d.date?+d.date.slice(0,4):null;d.cost_sqft=d.gr&&d.area_sqft?d.gr/d.area_sqft:null;
 if(/^(Won|Lost)/.test(d.pitch_status||'')){d.closed_rev=d.revision||'R0';d.closed_on=(b.d&&b.d.closed_on)||new Date().toISOString().slice(0,10)}else{delete d.closed_rev;delete d.closed_on}
 const now=new Date().toISOString(),em=a=>[...new Set((a||[]).map(x=>String(x).trim().toLowerCase()).filter(x=>/^\S+@\S+$/.test(x)))];
 const revs=(b.revs||[]).filter(r=>r.rev);if(d.revision&&!revs.some(r=>r.rev===d.revision))revs.push({rev:d.revision,date:d.date,gr:d.gr});
 db.transaction(()=>{
  if(isNew)db.prepare('insert into entries values(?,?,?,?,?,?)').run(pid,JSON.stringify(d),user,now,user,now);
  else db.prepare('update entries set d=?,modified_by=?,modified_on=? where pid=?').run(JSON.stringify(d),user,now,pid);
  db.prepare('delete from members where pid=?').run(pid);
  em(b.ci).forEach(e=>db.prepare('insert or ignore into members values(?,?,?)').run(pid,e,'CI'));
  em(b.mep).forEach(e=>db.prepare('insert or ignore into members values(?,?,?)').run(pid,e,'MEP'));
  db.prepare('delete from revs where pid=?').run(pid);
  revs.forEach(r=>db.prepare('insert into revs(pid,rev,date,gr,note) values(?,?,?,?,?)').run(pid,r.rev,r.date||null,+r.gr||null,r.note||null));
 })();}
function load(u){
 const by=(a,k)=>a.reduce((o,x)=>((o[x[k]]=o[x[k]]||[]).push(x),o),{});
 const m=by(db.prepare('select * from members').all(),'pid'),r=by(db.prepare('select * from revs order by id').all(),'pid');
 let out=db.prepare('select * from entries').all().map(e=>{const mm=m[e.pid]||[];return{...JSON.parse(e.d),pid:e.pid,created_by:e.created_by,created_on:e.created_on,modified_by:e.modified_by,modified_on:e.modified_on,
  ci:mm.filter(x=>x.kind==='CI').map(x=>x.email),mep:mm.filter(x=>x.kind==='MEP').map(x=>x.email),revs:(r[e.pid]||[]).map(({rev,date,gr,note})=>({rev,date,gr,note}))}});
 if(u.role!=='admin')out=out.filter(e=>e.created_by===u.email||e.ci.includes(u.email)||e.mep.includes(u.email));
 return out.sort((a,b)=>(b.date||'').localeCompare(a.date||''))}
module.exports={db,newPid,saveEntry,load,crypto};
