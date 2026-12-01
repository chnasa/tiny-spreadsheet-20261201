// Tiny spreadsheet evaluator (SPEC.md). Plain JS in .ts; errors thrown as codes.
import{mkdirSync,readdirSync,readFileSync,writeFileSync}from'node:fs';
const I=process.env.MAKEFUN_INPUT_DIR??'/input',O=process.env.MAKEFUN_OUTPUT_DIR??'/output';
const TOK=/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?\d+(?::\$?[A-Z]\$?\d+)?)|([A-Za-z]+)|(<>|<=|>=|[-+*/^&=<>%(),]))/y;
const th=i=>{throw['#DIV/0!','#VALUE!','#REF!','#NAME?','#N/A','#NUM!','#CIRC!'][i]};
const F=x=>isFinite(x)?x:th(5);
function parse(src){
const ts=[];let m,i=0;TOK.lastIndex=0;
while(TOK.lastIndex<src.length&&(m=TOK.exec(src)))ts.push(m);
const op=v=>ts[i]?.[5]===v;
const bin=(n,o)=>()=>{let a=n();while(ts[i]&&o.includes(ts[i][5]))a=['b',ts[i++][5],a,n()];return a};
const prim=()=>{
const t=ts[i++];
if(t[1])return['l',+t[1]];
if(t[2])return['l',t[2].slice(1,-1).replaceAll('""','"')];
if(t[3]){const[p,q=p]=t[3].replaceAll('$','').split(':').map(s=>[s.charCodeAt(0)-64,+s.slice(1)]);return['g',[Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1])],p===q];}
if(t[4]){const w=t[4].toUpperCase(),a=[];if(!op('('))return w==='TRUE'?['l',true]:w==='FALSE'?['l',false]:['f','',[]];for(i++;!op(')');op(',')&&i++)a.push(cmp());i++;return['f',w,a];}
const e=cmp();i++;return e;};
const un=()=>(op('-')||op('+')?['n',ts[i++][5],un()]:prim());
const pct=()=>{let a=un();for(;op('%');i++)a=['p',a];return a};
const cmp=[['^'],['*','/'],['+','-'],['&'],['=','<>','<','>','<=','>=']].reduce(bin,pct);
return cmp();}
const EPOCH=Date.UTC(1899,11,30);
function workbook(text){
const cells={},order=[],formulas=[];
for(const line of text.split('\n')){
if(!line)continue;
const[ref,s]=line.split('\t'),c=ref.charCodeAt(0)-64,r=+ref.slice(1),x={ref,c,r};
if(s[0]==='=')x.ast=parse(s.slice(1)),x.f=1,order.push(x),formulas.push(x);
else x.v=s[0]==="'"?s.slice(1):s==='TRUE'?true:s==='FALSE'?false:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
cells[r*32+c]=x;}
for(const f of formulas){
const s=new Set();
const w=n=>{
if(n[0]==='g'){
if(n[2]){const z=cells[n[1][1]*32+n[1][0]];if(z&&z.f)s.add(z);}
else for(const z of formulas)if(z.c>=n[1][0]&&z.c<=n[1][2]&&z.r>=n[1][1]&&z.r<=n[1][3])s.add(z);
return;}
for(const x of n)if(Array.isArray(x))w(x);};
w(f.ast);f.d=[...s];}
const circ=new Set();
for(const f of formulas){
const s=new Set(),t=[...f.d];while(t.length){const v=t.pop();if(v===f){circ.add(f);break}if(!s.has(v)){s.add(v);t.push(...v.d)}}}
const g=(c,r)=>{const x=cells[r*32+c];if(!x)return null;if(!x.f)return x.v;if(circ.has(x))th(6);if(x.v==null)x.v=V(x.ast)??0;return x.v;};
const h=(c,r)=>{try{return g(c,r)}catch(e){if(e[0]==='#')return null;throw e}};
const NR=/^\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
const N=v=>{if(typeof v==='number')return v;if(v===null)return 0;if(typeof v==='boolean')return v?1:0;const m=NR.exec(v);if(!m)th(1);return m[2]==='%'?+m[1]/100:+m[1];};
const T=v=>typeof v==='string'?v:v===null?'':typeof v==='boolean'?v?'TRUE':'FALSE':v===0?'0':String(+v.toPrecision(15));
const B=v=>{if(typeof v==='boolean')return v;if(v===null)return false;if(typeof v==='number')return v!==0;const u=v.toUpperCase();if(u==='TRUE')return true;if(u==='FALSE')return false;th(1);};
const A=n=>Math.trunc(N(V(n)));
const Q=v=>typeof v==='number'?0:typeof v==='string'?1:2;
const O=(a,b)=>{if(a===null)a=typeof b==='number'?0:typeof b==='string'?'':false;if(b===null)b=typeof a==='number'?0:typeof a==='string'?'':false;const ra=Q(a),rb=Q(b);if(ra!==rb)return ra<rb?-1:1;if(ra===1){const x=a.toLowerCase(),y=b.toLowerCase();return x<y?-1:x>y?1:0;}return a<b?-1:a>b?1:0;};
const G=n=>n[0]==='g'?n[1]:null;
const C=(q,f)=>{const o=[];for(let r=q[1];r<=q[3];r++)for(let c=q[0];c<=q[2];c++)o.push(f(c,r));return o;};
const U=a=>{const o=[];for(const n of a){const q=G(n);if(q){for(const v of C(q,g))if(typeof v==='number')o.push(v);}else o.push(N(V(n)));}return o;};
const K=(v,l,t)=>{let f=-1;for(let k=0;k<l.length;k++){const x=l[k];if(x===null||Q(x)!==Q(v))continue;const o=O(x,v);if(!t){if(!o)return k;}else if(t>0?o<=0:o>=0)f=k;else break;}return f;};
const S=x=>x.reduce((s,y)=>s+y,0);
const R=(x,hi)=>x.reduce((m,y)=>hi?y>m?y:m:y<m?y:m,x.length?x[0]:0);
const H=(a,l)=>{const t=T(V(a[0]));const n=a.length===2?A(a[1]):1;return l?t.slice(0,n):n===0?'':t.slice(-n);};
const P=(a,k)=>{const n=Math.floor(N(V(a[0])));const d=new Date(EPOCH+n*864e5);return[d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()][k];};
const J={
SUM:a=>F(S(U(a))),
AVERAGE:a=>{const x=U(a);return x.length?F(S(x)/x.length):th(0);},
MIN:a=>R(U(a),0),
MAX:a=>R(U(a),1),
COUNT:a=>{let n=0;for(const x of a){const q=G(x);if(q){for(const v of C(q,h))if(typeof v==='number')n++;continue;}let v;try{v=V(x)}catch(e){v=null}if(typeof v==='number')n++;else if(typeof v==='boolean'||typeof v==='string'&&NR.test(v))n++;}return n;},
IF:a=>B(V(a[0]))?V(a[1]):a.length===3?V(a[2]):false,
VLOOKUP:a=>{const v=V(a[0]);if(v===null)th(4);const q=G(a[1]);const c=A(a[2]);const p=a.length===4?B(V(a[3])):true;if(c>q[2]-q[0]+1)th(2);const k=K(v,C([q[0],q[1],q[0],q[3]],h),p?1:0);if(k<0)th(4);return g(q[0]+c-1,q[1]+k);},
INDEX:a=>{const q=G(a[0]);let r=A(a[1]),c=1;if(a.length===3)c=A(a[2]);else if(q[1]===q[3]&&q[2]>q[0]){c=r;r=1;}if(r<1||c<1)th(1);if(r>q[3]-q[1]+1||c>q[2]-q[0]+1)th(2);return g(q[0]+c-1,q[1]+r-1);},
MATCH:a=>{const v=V(a[0]);if(v===null)th(4);const q=G(a[1]);let t=1;if(a.length===3)t=A(a[2]);const k=K(v,C(q,h),t);return k<0?th(4):k+1;},
CONCAT:a=>{let s='';for(const n of a){const q=G(n);for(const v of q?C(q,g):[V(n)])s+=T(v);}return s;},
LEFT:a=>H(a,1),
RIGHT:a=>H(a,0),
LEN:a=>T(V(a[0])).length,
DATE:a=>{const p=[];for(const n of a)p.push(A(n));if(p[0]<1900||p[0]>9999)th(5);const s=(Date.UTC(p[0],p[1]-1,p[2])-EPOCH)/864e5;if(s<61||s>2958465)th(5);return s;},
YEAR:a=>P(a,0),
MONTH:a=>P(a,1),
DAY:a=>P(a,2)};
function Z(op,a,b){
if(op==='&')return T(a)+T(b);
if("<=>".includes(op[0])){const o=O(a,b);return op==='='?o===0:op==='<>'?o!==0:op==='<'?o<0:op==='>'?o>0:op==='<='?o<=0:o>=0;}
const x=N(a),y=N(b);
if(op==='+')return F(x+y);if(op==='-')return F(x-y);if(op==='*')return F(x*y);
if(op==='/')return y===0?th(0):F(x/y);
if(x===0&&y===0)th(5);if(x===0&&y<0)th(0);
const p=x**y;return p!==p?th(5):F(p);}
function V(n){
const k=n[0];
if(k==='l')return n[1];
if(k==='g')return n[2]?g(n[1][0],n[1][1]):th(1);
if(k==='n'){const v=V(n[2]);if(n[1]==='+')return v;const x=N(v);return x===0?0:-x;}
if(k==='p')return N(V(n[1]))/100;
if(k==='f'){const f=J[n[1]];return f===undefined?th(3):f(n[2]);}
return Z(n[1],V(n[2]),V(n[3]));}
const y=v=>typeof v==='boolean'?v?'TRUE':'FALSE':typeof v==='string'?JSON.stringify(v):v===null?'0':String(v||0);
return order.map(x=>{let v;try{v=y(g(x.c,x.r));}catch(e){v=e[0]==='#'?e:'#VALUE!';}return x.ref+'\t'+v+'\n';}).join('');}
for(const id of readdirSync(I).sort()){mkdirSync(O+'/'+id,{recursive:true});writeFileSync(O+'/'+id+'/values.txt',workbook(readFileSync(I+'/'+id+'/workbook.txt','utf8')));}
