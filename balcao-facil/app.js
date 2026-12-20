(function(){
const {$,$$,esc,brl}=RR;
function ir(v){
  if(!$('#v-'+v)||(RR.perfil&&!RR.perfil.visivel(v)))v='inicio';
  $$('.view').forEach(s=>s.hidden=s.id!=='v-'+v);
  $$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.view===v));
  if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);window.scrollTo(0,0);
}
RR.ir=ir;
RR.backup=()=>backup();
function backup(){
  const blob=new Blob([JSON.stringify(RR.db,null,2)],{type:'application/json'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=`copia-balcao-facil-${RR.hoje()}.json`;document.body.appendChild(a);a.click();a.remove();
  RR.db.backupAt=new Date().toISOString();RR.save();RR.render();RR.toast('Cópia criada. Guarde o arquivo em local seguro.');
}
function lerBackup(e){
  const f=e.target.files[0];if(!f)return;const r=new FileReader();
  r.onload=()=>{try{const o=JSON.parse(r.result);if(!RR.valido(o))throw Error();
    if(!confirm('Usar esta cópia? Os dados atuais serão substituídos.'))return;RR.substituir(o);RR.toast('Cópia restaurada.')}
    catch{RR.toast('Este arquivo não é uma cópia válida.')}};
  r.readAsText(f);e.target.value='';
}
function inicio(){
  const P=RR.perfil,venc=RR.estoque.vencendo(7),atr=RR.db.fiados.filter(f=>RR.fiado.falta(f)>0&&f.vencimento<RR.hoje());
  const receber=RR.db.fiados.reduce((s,f)=>s+RR.fiado.falta(f),0),mesAtual=RR.hoje().slice(0,7);
  const recMes=RR.db.recibos.filter(r=>String(r.data||'').startsWith(mesAtual));
  const np=RR.notas.pendentesTodas(),t=[];
  if(P.visivel('estoque'))t.push(['vencendo',venc.length]);
  if(P.visivel('fiado')){t.push(['atrasadas',atr.length]);t.push(['a receber',brl(receber)])}
  if(P.visivel('fornec'))t.push(['a pagar',brl(RR.fornec.totalAPagar())]);
  if(P.visivel('recibo')){t.push(['recibos no mês',recMes.length]);t.push(['recebido no mês',brl(recMes.reduce((s,r)=>s+r.valor,0))])}
  if(P.visivel('notas'))t.push(['notas a enviar',np.length]);
  $('#stats').innerHTML=t.map(([l,v])=>`<div class="stat"><b>${esc(v)}</b><span>${l}</span></div>`).join('');
  $('#inVenc').innerHTML=venc.length?venc.slice(0,5).map(p=>{const s=RR.estoque.status(RR.dias(p.dataValidade));return `<div class="item ${s.c}"><div><b>${esc(p.qtd)}x ${esc(p.nome)}</b><br><small>${RR.dataBR(p.dataValidade)} · <span class="tag ${s.c}">${s.t}</span></small></div></div>`}).join(''):'<p class="muted">Nada vencendo nos próximos 7 dias 🎉</p>';
  $('#inAtras').innerHTML=atr.length?atr.slice(0,5).map(f=>`<div class="item red"><div><b>${esc(f.cliente)}</b><br><small>Falta ${brl(RR.fiado.falta(f))} · combinado ${RR.dataBR(f.vencimento)}</small></div></div>`).join(''):'<p class="muted">Nenhuma conta atrasada 🎉</p>';
  $('#inNotas').innerHTML=np.length?`<div class="item amber"><div><b>${np.length} nota(s) aguardando envio ao contador</b><br><small>Total ${brl(np.reduce((s,n)=>s+n.valor,0))}</small><div class="acts"><button data-view="notas">Abrir notas</button></div></div></div>`:'<p class="muted">Tudo enviado ao contador 🎉</p>';
  const pg=RR.fornec.proximas(7);
  $('#inPagar').innerHTML=pg.length?pg.slice(0,5).map(c=>`<div class="item ${c.vencimento<RR.hoje()?'red':'amber'}"><div><b>${esc(RR.fornec.nomeDe(c))}</b><br><small>${esc(c.descricao)} · ${brl(c.valor)} · vence ${RR.dataBR(c.vencimento)}</small></div></div>`).join(''):'<p class="muted">Nada a pagar nos próximos 7 dias 🎉</p>';
  const av=$('#avisoBackup'),bk=RR.db.backupAt,idade=bk?(Date.now()-new Date(bk))/864e5:999;
  const temDados=RR.db.recibos.length||RR.db.estoque.length||RR.db.fiados.length||RR.db.fornecedores.length||RR.db.notas.length;
  av.hidden=!(temDados&&idade>7);
  if(!av.hidden)av.innerHTML=`<b>Faça uma cópia de segurança.</b> ${bk?'Sua última cópia tem mais de 7 dias.':'Seus dados estão só neste aparelho.'}<br><button data-act="bk-fazer">Guardar cópia agora</button>`;
  $('#bkStatus').textContent=bk?'Última cópia em arquivo: '+new Date(bk).toLocaleString('pt-BR'):'Nenhuma cópia em arquivo ainda.';
}
const ACOES={
  'rel-val':()=>RR.estoque.relatorio(7),'rel-fiado':()=>RR.fiado.relatorio(),
  'rc-gerar':()=>RR.recibo.gerar(),'rc-pix':()=>RR.scan(RR.recibo.lerPix),'rc-abrir':b=>RR.recibo.abrir(b.dataset.id),
  'es-salvar':()=>RR.estoque.salvar(),'es-scan':()=>RR.estoque.scan(),'es-imprimir':()=>RR.estoque.imprimir(),
  'es-baixa':b=>RR.estoque.baixa(b.dataset.id),'es-del':b=>RR.estoque.apagar(b.dataset.id),
  'fd-add':()=>RR.fiado.addItem(),'fd-scan':()=>RR.fiado.scan(),'fd-salvar':()=>RR.fiado.salvar(),'fd-rm':b=>RR.fiado.rm(b.dataset.id),
  'fd-pagar':b=>RR.fiado.abrirPag(b.dataset.id),'fd-cobrar':b=>RR.fiado.cobrar(b.dataset.id),'fd-resumo':b=>RR.fiado.resumo(b.dataset.id),'fd-del':b=>RR.fiado.apagar(b.dataset.id),
  'hc-ver':()=>RR.fiado.historico(),
  'lc-sair':()=>RR.lic.sair(),'pf-abrir':()=>RR.perfil.abrir(),'info-mei':()=>RR.info('mei'),'info-emitir':()=>RR.info('emitir'),
  'nt-salvar':()=>RR.notas.salvar(),'nt-contador':()=>RR.notas.salvarContador(),'nt-enviar':()=>RR.notas.enviar(),'nt-marcar':()=>RR.notas.marcar(),'nt-share':()=>RR.notas.escolherArquivos(),'nt-env':b=>RR.notas.alternar(b.dataset.id),'nt-del':b=>RR.notas.apagar(b.dataset.id),
  'fn-salvar':()=>RR.fornec.salvarForn(),'fn-pedido':b=>RR.fornec.abrirPedido(b.dataset.id),'fn-del':b=>RR.fornec.apagarForn(b.dataset.id),
  'cp-salvar':()=>RR.fornec.salvarConta(),'cp-pagar':b=>RR.fornec.pagarConta(b.dataset.id),'cp-del':b=>RR.fornec.apagarConta(b.dataset.id),
  'bk-fazer':backup,'bk-restaurar':()=>$('#bkArquivo').click(),
  'dr-conectar':()=>RR.drive.conectar(),'dr-sync':()=>RR.drive.sync(),'dr-restaurar':()=>RR.drive.restaurar(),'dr-sair':()=>RR.drive.sair()
};
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-view],[data-act],[data-filtro],[data-filtro-cp],[data-filtro-nt]');if(!t)return;
  if(t.dataset.filtroNt){$$('[data-filtro-nt]').forEach(b=>b.classList.toggle('on',b===t));return RR.notas.setFiltro(t.dataset.filtroNt)}
  if(t.dataset.filtroCp){$$('[data-filtro-cp]').forEach(b=>b.classList.toggle('on',b===t));return RR.fornec.setFiltro(t.dataset.filtroCp)}
  if(t.dataset.view)return ir(t.dataset.view);
  if(t.dataset.filtro){$$('[data-filtro]').forEach(b=>b.classList.toggle('on',b===t));return RR.fiado.setFiltro(t.dataset.filtro)}
  const f=ACOES[t.dataset.act];if(f)f(t);
});
document.addEventListener('rr:render',inicio);
document.addEventListener('DOMContentLoaded',()=>{
  $('#bkArquivo').addEventListener('change',lerBackup);
  ir((location.hash||'#inicio').slice(1));inicio();
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
});
window.addEventListener('hashchange',()=>ir((location.hash||'#inicio').slice(1)));
})();
