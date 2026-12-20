(function(){
const RR=window.RR={cfg:window.RR_CONFIG||{}};
const $=RR.$=(s,r=document)=>r.querySelector(s);
RR.$$=(s,r=document)=>[...r.querySelectorAll(s)];
RR.esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
RR.brl=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
RR.hoje=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
RR.dataBR=v=>v?new Date(v+'T00:00:00').toLocaleDateString('pt-BR'):'--';
RR.dias=iso=>{const h=new Date();h.setHours(0,0,0,0);return Math.round((new Date(iso+'T00:00:00')-h)/864e5)};
RR.num=v=>{let s=String(v??'').replace(/[^\d,.-]/g,'');if(!s)return 0;
  if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
  else if((s.match(/\./g)||[]).length>1)s=s.replace(/\./g,'');
  const n=Number(s);return isFinite(n)?n:0};
let tt;RR.toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3200)};
RR.render=()=>document.dispatchEvent(new Event('rr:render'));

const KEY='rr_db_v2';
const vazio=()=>({v:2,updated:'',emitente:{nome:'',doc:''},seq:0,estoque:[],catalogo:{},fiados:[],recibos:[],clientes:[],fornecedores:[],pagar:[],notas:[],perfil:null,contador:{nome:'',tel:''},backupAt:''});
const lerJ=(k,p)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??p}catch{return p}};
function normaliza(o){
  const d=Object.assign(vazio(),o||{});
  ['estoque','fiados','recibos','clientes','fornecedores','pagar','notas'].forEach(k=>{if(!Array.isArray(d[k]))d[k]=[]});
  if(!d.catalogo||typeof d.catalogo!=='object'||Array.isArray(d.catalogo))d.catalogo={};
  for(const k of Object.keys(d.catalogo)){const c=d.catalogo[k];if(typeof c==='string')d.catalogo[k]={nome:c,preco:0,codigo:k}}
  d.fiados.forEach(f=>{if(!Array.isArray(f.pagamentos)){f.pagamentos=Number(f.pago)>0?[{data:f.dataCompra||RR.hoje(),valor:Number(f.pago),forma:'—'}]:[];delete f.pago}});
  if(!d.emitente||typeof d.emitente!=='object')d.emitente={nome:'',doc:''};
  if(!d.contador||typeof d.contador!=='object')d.contador={nome:'',tel:''};
  return d;
}
function migra(){
  const atual=lerJ(KEY,null);if(atual)return normaliza(atual);
  const d=vazio();
  d.estoque=lerJ('estoque_validade_db',[]);d.catalogo=lerJ('catalogo_produtos_db',{});d.fiados=lerJ('vendas_fiadas_db',[]);
  d.emitente={nome:localStorage.getItem('recibo_emitente_padrao')||'',doc:localStorage.getItem('recibo_doc_emitente')||''};
  d.seq=parseInt(localStorage.getItem('recibo_numero'),10)||0;d.backupAt=localStorage.getItem('backup_aviso_db')||'';
  d.recibos=lerJ('recibo_historico',[]).filter(x=>x&&x.texto).map((x,i)=>({id:Date.now()-i,num:x.num||'',cliente:x.cliente||'',valor:x.valor||0,descricao:x.descricao||'',data:'',texto:x.texto,tel:x.tel||''}));
  return normaliza(d);
}
RR.db=migra();
RR.save=()=>{RR.db.updated=new Date().toISOString();
  try{localStorage.setItem(KEY,JSON.stringify(RR.db))}catch(e){RR.toast('Sem espaço para salvar! Faça uma cópia e limpe dados antigos.')}
  document.dispatchEvent(new Event('rr:saved'))};
RR.valido=o=>!!o&&typeof o==='object'&&((o.v===2)||(o.versao===1&&o.estoque&&o.fiados))&&(!o.estoque||Array.isArray(o.estoque))&&(!o.fiados||Array.isArray(o.fiados));
RR.substituir=o=>{RR.db=normaliza(o);RR.save();RR.render()};
RR.proxNum=()=>{RR.db.seq=(RR.db.seq||0)+1;return String(RR.db.seq).padStart(4,'0')};
RR.upCliente=({nome,tel,doc})=>{nome=(nome||'').trim();if(!nome)return;
  let c=RR.db.clientes.find(x=>x.nome.toLowerCase()===nome.toLowerCase());
  if(!c){c={nome,tel:'',doc:''};RR.db.clientes.push(c)}
  if(tel)c.tel=tel;if(doc)c.doc=doc};
RR.clienteDe=nome=>RR.db.clientes.find(x=>x.nome.toLowerCase()===String(nome||'').trim().toLowerCase());
RR.catalogoBusca=t=>{t=String(t||'').trim();if(!t)return null;const c=RR.db.catalogo;if(c[t])return c[t];
  const l=t.toLowerCase();return Object.values(c).find(x=>x.nome&&x.nome.toLowerCase()===l)||null};

RR.normTel=t=>{const d=String(t||'').replace(/\D/g,'');
  if(d.length===10||d.length===11)return '55'+d;
  if((d.length===12||d.length===13)&&d.startsWith('55'))return d;return ''};
RR.zap=(texto,tel)=>{const base=tel?`https://wa.me/${tel}`:'https://wa.me/';window.open(`${base}?text=${encodeURIComponent(texto)}`,'_blank','noopener')};
RR.copiar=texto=>{
  const ok=()=>RR.toast('Copiado! Cole no WhatsApp.');
  const fb=()=>{const t=document.createElement('textarea');t.value=texto;document.body.appendChild(t);t.select();let s=false;try{s=document.execCommand('copy')}catch(e){}t.remove();s?ok():RR.toast('Não foi possível copiar. Selecione o texto manualmente.')};
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(texto).then(ok).catch(fb);else fb();
};
RR.imprimir=texto=>{const w=window.open('','_blank');if(!w)return RR.toast('Permita pop-ups para imprimir.');
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Impressão</title><pre style="font:16px Arial;white-space:pre-wrap;padding:20px">${RR.esc(texto.replace(/\*/g,''))}</pre>`);
  w.document.close();w.focus();setTimeout(()=>w.print(),250)};
RR.preview=({titulo,texto,tel})=>{$('#pvTitulo').textContent=titulo;$('#pvTexto').textContent=texto;RR._pv={texto,tel:RR.normTel(tel||'')};$('#dlgPreview').showModal()};

const U=['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'];
const D=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'];
const C=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
function ate999(n){if(n===0)return '';if(n===100)return 'cem';const c=Math.floor(n/100),r=n%100,p=[];if(c)p.push(C[c]);
  if(r)p.push(r<20?U[r]:D[Math.floor(r/10)]+(r%10?' e '+U[r%10]:''));return p.join(' e ')}
function inteiro(n){if(n===0)return 'zero';
  const g=[[1e9,'bilhão','bilhões'],[1e6,'milhão','milhões'],[1e3,'mil','mil']];let ps=[],resto=n;
  for(const [v,s,p] of g){const q=Math.floor(resto/v);resto%=v;if(q)ps.push(v===1e3&&q===1?'mil':ate999(q)+' '+(q===1?s:p))}
  if(resto)ps.push(ate999(resto));let t=ps[0];
  for(let i=1;i<ps.length;i++){const ult=i===ps.length-1;t+=(ult&&resto>0&&(resto<100||resto%100===0)?' e ':', ')+ps[i]}return t}
RR.extenso=v=>{const cent=Math.round(v*100),r=Math.floor(cent/100),c=cent%100,o=[];
  if(r)o.push(inteiro(r)+((r%1e6===0)?' de reais':(r===1?' real':' reais')));
  if(c)o.push(inteiro(c)+(c===1?' centavo':' centavos'));return o.join(' e ')};

let qr=null;
RR.scan=cb=>{
  if(typeof Html5Qrcode==='undefined')return RR.toast('Leitor indisponível. Conecte à internet uma vez para carregá-lo.');
  const dlg=$('#dlgScan');dlg.showModal();const q=qr=new Html5Qrcode('reader');
  q.start({facingMode:'environment'},{fps:10,qrbox:{width:250,height:160}},txt=>{RR.stopScan().then(()=>cb(txt))},()=>{})
   .catch(()=>{RR.toast('Não foi possível abrir a câmera. Confira a permissão.');RR.stopScan()});
};
RR.stopScan=()=>{const q=qr;qr=null;const dlg=$('#dlgScan');if(dlg.open)dlg.close();
  return q?q.stop().catch(()=>{}).then(()=>{try{q.clear()}catch(e){}}):Promise.resolve()};

document.addEventListener('DOMContentLoaded',()=>{
  $('#pvCopiar').onclick=()=>RR.copiar(RR._pv.texto);
  $('#pvZap').onclick=()=>RR.zap(RR._pv.texto,RR._pv.tel);
  $('#pvImprimir').onclick=()=>RR.imprimir(RR._pv.texto);
  $('#pvFechar').onclick=()=>$('#dlgPreview').close();
  $('#scCancel').onclick=()=>RR.stopScan();
  $('#dlgScan').addEventListener('close',()=>{if(qr)RR.stopScan()});
});
})();
