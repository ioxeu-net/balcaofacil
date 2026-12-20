const KEY_EMITENTE='recibo_emitente_padrao',KEY_DOC='recibo_doc_emitente',KEY_HISTORICO='recibo_historico',KEY_NUM='recibo_numero';
const $=s=>document.querySelector(s);
const brl=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let textoReciboAtual='',telefoneAtual='';

function lerJSON(k,pad){try{const v=JSON.parse(localStorage.getItem(k));return v??pad}catch(e){return pad}}
function dataLocalISO(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}

window.onload=()=>{
  $('#data').value=dataLocalISO();
  $('#emitente').value=localStorage.getItem(KEY_EMITENTE)||'';
  $('#docEmitente').value=localStorage.getItem(KEY_DOC)||'';
  renderHistorico();
};

const U=['','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','quatorze','quinze','dezesseis','dezessete','dezoito','dezenove'];
const D=['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'];
const C=['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
function ate999(n){
  if(n===0)return '';if(n===100)return 'cem';
  const c=Math.floor(n/100),r=n%100,p=[];
  if(c)p.push(C[c]);
  if(r){p.push(r<20?U[r]:D[Math.floor(r/10)]+(r%10?' e '+U[r%10]:''))}
  return p.join(' e ');
}
function inteiroExtenso(n){
  if(n===0)return 'zero';
  const g=[[1e9,'bilhão','bilhões'],[1e6,'milhão','milhões'],[1e3,'mil','mil']];
  let partes=[],resto=n;
  for(const [v,s,p] of g){
    const q=Math.floor(resto/v);resto%=v;
    if(q){partes.push(v===1e3&&q===1?'mil':ate999(q)+' '+(q===1?s:p))}
  }
  if(resto)partes.push(ate999(resto));
  let t=partes[0];
  for(let i=1;i<partes.length;i++){
    const ultimo=i===partes.length-1;
    t+=(ultimo&&(resto>0&&(resto<100||resto%100===0)||(!resto&&ultimo))?' e ':', ')+partes[i];
  }
  return t;
}
function valorExtenso(v){
  const cent=Math.round(v*100),r=Math.floor(cent/100),c=cent%100,o=[];
  if(r){const t=inteiroExtenso(r);o.push(t+((r%1e6===0)?' de reais':(r===1?' real':' reais')))}
  if(c)o.push(inteiroExtenso(c)+(c===1?' centavo':' centavos'));
  return o.join(' e ');
}

function proximoNumero(){const n=(parseInt(localStorage.getItem(KEY_NUM),10)||0)+1;localStorage.setItem(KEY_NUM,n);return String(n).padStart(4,'0')}

function normalizaTel(t){
  const d=t.replace(/\D/g,'');
  if(d.length===10||d.length===11)return '55'+d;
  if((d.length===12||d.length===13)&&d.startsWith('55'))return d;
  return '';
}

function gerarRecibo(){
  const emitente=$('#emitente').value.trim(),cliente=$('#cliente').value.trim(),descricao=$('#descricao').value.trim();
  const docE=$('#docEmitente').value.trim(),docC=$('#docCliente').value.trim();
  const valor=Number($('#valor').value),dataRaw=$('#data').value,forma=$('#formaPagamento').value;
  const telRaw=$('#telefone').value.trim();
  if(!emitente||!cliente||!descricao||!dataRaw)return alert('Por favor, preencha os campos obrigatórios.');
  if(!(valor>0))return alert('Informe um valor maior que zero.');
  if(valor>=1e9)return alert('Valor muito alto.');
  telefoneAtual=normalizaTel(telRaw);
  if(telRaw&&!telefoneAtual)return alert('Telefone inválido. Use DDD + número, ex.: (11) 91234-5678.');

  localStorage.setItem(KEY_EMITENTE,emitente);localStorage.setItem(KEY_DOC,docE);
  const dataFmt=new Date(dataRaw+'T00:00:00').toLocaleDateString('pt-BR');
  const num=proximoNumero();
  const ext=valorExtenso(valor);

  textoReciboAtual=[
    `📄 *RECIBO Nº ${num}*`,
    '━━━━━━━━━━━━━━━━━━',
    `*Recebi de:* ${cliente}${docC?' (CPF/CNPJ '+docC+')':''}`,
    `*A quantia de:* ${brl(valor)}`,
    `(${ext})`,
    `*Referente a:* ${descricao}`,
    `*Forma de pagamento:* ${forma}`,
    `*Data:* ${dataFmt}`,
    '━━━━━━━━━━━━━━━━━━',
    `*Emitido por:* ${emitente}${docE?' (CPF/CNPJ '+docE+')':''}`,
    '✅ *Pagamento confirmado*'
  ].join('\n');

  $('#previewTexto').textContent=textoReciboAtual;
  $('#areaResultado').hidden=false;
  $('#areaResultado').scrollIntoView({behavior:'smooth',block:'center'});
  salvarNoHistorico({num,cliente,valor,descricao,dataFormatada:dataFmt,texto:textoReciboAtual,tel:telefoneAtual});
}

function copiarTexto(){
  if(!textoReciboAtual)return;
  const ok=()=>alert('Recibo copiado! Agora é só colar no WhatsApp.');
  const fallback=()=>{
    const t=document.createElement('textarea');t.value=textoReciboAtual;document.body.appendChild(t);t.select();
    let sucesso=false;try{sucesso=document.execCommand('copy')}catch(e){}
    t.remove();sucesso?ok():alert('Não foi possível copiar. Selecione o texto e copie manualmente.');
  };
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(textoReciboAtual).then(ok).catch(fallback);
  else fallback();
}

function enviarWhatsApp(){
  if(!textoReciboAtual)return;
  const base=telefoneAtual?`https://wa.me/${telefoneAtual}`:'https://wa.me/';
  window.open(`${base}?text=${encodeURIComponent(textoReciboAtual)}`,'_blank','noopener');
}

function salvarNoHistorico(item){
  const h=lerJSON(KEY_HISTORICO,[]);
  h.unshift(item);
  localStorage.setItem(KEY_HISTORICO,JSON.stringify(h.slice(0,10)));
  renderHistorico();
}

function renderHistorico(){
  const h=lerJSON(KEY_HISTORICO,[]),box=$('#historicoList');
  box.textContent='';
  if(!Array.isArray(h)||!h.length){
    const p=document.createElement('p');p.className='muted';p.textContent='Nenhum recibo salvo ainda.';box.appendChild(p);return;
  }
  h.forEach((it,i)=>{
    const row=document.createElement('div');row.className='item';
    const info=document.createElement('div');
    const b=document.createElement('b');b.textContent=`Nº ${it.num||'—'} · ${it.cliente}`;
    const br=document.createElement('br');
    const s=document.createElement('small');s.className='muted';s.textContent=`${brl(it.valor)} · ${it.descricao} (${it.dataFormatada})`;
    info.append(b,br,s);
    const btn=document.createElement('button');btn.textContent='Reabrir';
    btn.onclick=()=>{
      textoReciboAtual=it.texto||'';telefoneAtual=it.tel||'';
      $('#previewTexto').textContent=textoReciboAtual;$('#areaResultado').hidden=false;
      $('#areaResultado').scrollIntoView({behavior:'smooth',block:'center'});
    };
    row.append(info,btn);box.appendChild(row);
  });
}

function limparHistorico(){
  if(confirm('Deseja apagar o histórico de recibos?')){localStorage.removeItem(KEY_HISTORICO);renderHistorico()}
}
