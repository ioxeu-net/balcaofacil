(function(){
const {$,$$}=RR;
const MODS={servico:['inicio','recibo','mais'],loja:['inicio','estoque','fiado','fornec','mais'],ambos:['inicio','recibo','estoque','fiado','fornec','mais']};
const DESC={servico:'Presto serviços',loja:'Loja ou comércio',ambos:'Serviços e comércio'},SIT={mei:'MEI',autonomo:'Autônomo',empresa:'Empresa'};
let ativ='',sit='';
const get=()=>RR.db.perfil||{atividade:'ambos',situacao:'mei',notas:true};
const visivel=m=>{const p=get();if(m==='notas')return !!p.notas;return (MODS[p.atividade]||MODS.ambos).includes(m)};
function aplicar(){
  $$('.tabs button').forEach(b=>b.hidden=!visivel(b.dataset.view));
  $$('[data-mod]').forEach(e=>e.hidden=!visivel(e.dataset.mod));
  const p=get();$('#pfNotas').checked=!!p.notas;
  $('#pfResumo').textContent=`${DESC[p.atividade]} · ${SIT[p.situacao]}`;
  const cur=(location.hash||'#inicio').slice(1);if(!visivel(cur)&&RR.ir)RR.ir('inicio');
}
function marca(){
  $$('#pfAtiv button').forEach(b=>b.classList.toggle('sel',b.dataset.v===ativ));
  $$('#pfSit button').forEach(b=>b.classList.toggle('sel',b.dataset.v===sit));
}
function abrir(){const p=RR.db.perfil;ativ=p?p.atividade:'';sit=p?p.situacao:'';marca();$('#pfCancel').hidden=!p;$('#dlgPerfil').showModal()}
function confirmar(){
  if(!ativ||!sit)return RR.toast('Escolha uma opção em cada pergunta.');
  RR.db.perfil={atividade:ativ,situacao:sit,notas:sit!=='autonomo'};RR.save();$('#dlgPerfil').close();RR.render();
}
RR.perfil={get,visivel,aplicar,abrir};
RR.info=k=>{
  const c=((RR.cfg||{}).INFO||{})[k];if(!c)return;
  $('#inTitulo').textContent=c.titulo;const b=$('#inCorpo');b.textContent='';
  c.paragrafos.forEach(t=>{const p=document.createElement('p');p.textContent=t;b.appendChild(p)});
  $('#inData').textContent=c.revisado?'Texto revisado em '+RR.dataBR(c.revisado)+'.':'';
  $('#dlgInfo').showModal();
};
document.addEventListener('rr:render',aplicar);
document.addEventListener('DOMContentLoaded',()=>{
  $('#pfAtiv').addEventListener('click',e=>{const b=e.target.closest('button');if(b){ativ=b.dataset.v;marca()}});
  $('#pfSit').addEventListener('click',e=>{const b=e.target.closest('button');if(b){sit=b.dataset.v;marca()}});
  $('#pfOk').onclick=confirmar;$('#pfCancel').onclick=()=>$('#dlgPerfil').close();
  $('#dlgPerfil').addEventListener('cancel',e=>{if(!RR.db.perfil)e.preventDefault()});
  $('#inFechar').onclick=()=>$('#dlgInfo').close();
  $('#pfNotas').addEventListener('change',e=>{const p=Object.assign({},get(),{notas:e.target.checked});RR.db.perfil=p;RR.save();RR.render()});
  aplicar();if(!RR.db.perfil)abrir();
});
})();
