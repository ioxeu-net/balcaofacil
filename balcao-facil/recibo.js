(function(){
const {$,esc,brl}=RR;
RR.textoRecibo=o=>[
  `📄 *RECIBO Nº ${o.num}*`,'━━━━━━━━━━━━━━━━━━',
  `*Recebi de:* ${o.cliente}${o.docC?' (CPF/CNPJ '+o.docC+')':''}`,
  `*A quantia de:* ${brl(o.valor)}`,`(${RR.extenso(o.valor)})`,
  `*Referente a:* ${o.descricao}`,
  ...(o.extra||[]),
  `*Forma de pagamento:* ${o.forma}`,`*Data:* ${RR.dataBR(o.data)}`,'━━━━━━━━━━━━━━━━━━',
  `*Emitido por:* ${o.emitente}${o.docE?' (CPF/CNPJ '+o.docE+')':''}`,
  o.parcial?'⏳ *Pagamento parcial*':'✅ *Pagamento confirmado*'
].join('\n');

function emv(s){const o={};let i=0;while(i+4<=s.length){const id=s.substr(i,2),len=parseInt(s.substr(i+2,2),10);if(isNaN(len))break;o[id]=s.substr(i+4,len);i+=4+len}return o}
function lerPix(txt){
  if(!/^000201/.test(txt))return RR.toast('Este QR Code não é um Pix.');
  const o=emv(txt);if(o['54'])$('#rcValor').value=String(o['54']).replace('.',',');
  $('#rcForma').value='Pix';if(o['59']&&!$('#rcEmit').value)$('#rcEmit').value=o['59'];
  RR.toast(o['54']?'Valor preenchido pelo QR Code.':'QR Pix sem valor fixo. Digite o valor.');
}
function carrega(){
  const e=RR.db.emitente;$('#rcEmit').value=e.nome||'';$('#rcDocE').value=e.doc||'';
  if(!$('#rcData').value)$('#rcData').value=RR.hoje();
}
function gerar(){
  const emit=$('#rcEmit').value.trim(),docE=$('#rcDocE').value.trim(),cli=$('#rcCli').value.trim(),docC=$('#rcDocC').value.trim();
  const desc=$('#rcDesc').value.trim(),valor=RR.num($('#rcValor').value),data=$('#rcData').value,forma=$('#rcForma').value,telRaw=$('#rcTel').value.trim();
  if(!emit||!cli||!desc||!data)return RR.toast('Preencha os campos obrigatórios.');
  if(!(valor>0))return RR.toast('Informe um valor maior que zero.');
  if(valor>=1e9)return RR.toast('Valor muito alto.');
  const tel=RR.normTel(telRaw);if(telRaw&&!tel)return RR.toast('Telefone inválido. Use DDD + número.');
  RR.db.emitente={nome:emit,doc:docE};RR.upCliente({nome:cli,tel:telRaw,doc:docC});
  const num=RR.proxNum(),texto=RR.textoRecibo({num,cliente:cli,docC,valor,descricao:desc,forma,data,emitente:emit,docE});
  RR.db.recibos.unshift({id:Date.now(),num,cliente:cli,valor,descricao:desc,data,texto,tel});RR.db.recibos=RR.db.recibos.slice(0,100);
  RR.save();RR.render();RR.preview({titulo:`Recibo Nº ${num}`,texto,tel});
}
function lista(){
  const c=$('#rcLista'),r=RR.db.recibos.slice(0,15);
  c.innerHTML=r.length?r.map(x=>`<div class="item"><div><b>Nº ${esc(x.num||'—')} · ${esc(x.cliente)}</b><br><small>${brl(x.valor)} · ${esc(x.descricao)}</small><div class="acts"><button data-act="rc-abrir" data-id="${x.id}">Abrir</button></div></div></div>`).join(''):'<p class="muted">Nenhum recibo ainda.</p>';
}
document.addEventListener('rr:render',lista);
document.addEventListener('DOMContentLoaded',()=>{
  carrega();lista();
  $('#rcCli').addEventListener('change',e=>{const c=RR.clienteDe(e.target.value);if(c){if(c.tel&&!$('#rcTel').value)$('#rcTel').value=c.tel;if(c.doc&&!$('#rcDocC').value)$('#rcDocC').value=c.doc}});
});
RR.recibo={gerar,lerPix,carrega,
  abrir:id=>{const x=RR.db.recibos.find(r=>String(r.id)===String(id));if(x)RR.preview({titulo:`Recibo Nº ${x.num||''}`,texto:x.texto,tel:x.tel})}};
})();
