(function(){
const {$}=RR;
const API=()=>String((RR.cfg||{}).API_URL||'').replace(/\/$/,'');
const get=()=>{try{return JSON.parse(localStorage.getItem('rr_lic')||'null')}catch{return null}};
const set=o=>localStorage.setItem('rr_lic',JSON.stringify(o));
function device(){let d=localStorage.getItem('rr_device');if(!d){d=(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random().toString(36).slice(2));localStorage.setItem('rr_device',d)}return d}
async function chama(rota,chave){
  const r=await fetch(API()+rota,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chave,device:device()})});
  return await r.json();
}
function trava(msg){const dlg=$('#dlgLicenca');$('#lcMsg').textContent=msg||'';if(!dlg.open)dlg.showModal()}
function libera(){const dlg=$('#dlgLicenca');if(dlg.open)dlg.close()}
function render(){
  const card=$('#licCard');if(!card)return;card.hidden=!API();if(!API())return;
  const l=get();$('#licStatus').textContent=l?`Assinatura ativa. Acesso confirmado até ${new Date(l.ate).toLocaleDateString('pt-BR')}.`:'Sem assinatura ativa neste aparelho.';
}
async function ativar(){
  const chave=$('#lcChave').value.trim().toUpperCase();if(!chave)return $('#lcMsg').textContent='Digite a sua chave de licença.';
  $('#lcOk').disabled=true;
  try{const r=await chama('/licenca',chave);
    if(r.ok){set({chave,ate:r.valido_ate,verificadoEm:Date.now()});libera();render();RR.toast('Assinatura ativada!')}
    else $('#lcMsg').textContent=r.mensagem||'Chave inválida.';
  }catch(e){$('#lcMsg').textContent='Sem conexão. Conecte-se à internet para ativar.'}
  $('#lcOk').disabled=false;
}
async function verificar(){
  const l=get();if(!l)return trava('');
  const limite=Number((RR.cfg||{}).OFFLINE_DIAS||7)*864e5;
  try{const r=await chama('/licenca',l.chave);
    if(r.ok){set({...l,ate:r.valido_ate,verificadoEm:Date.now()});libera();render()}
    else{localStorage.removeItem('rr_lic');render();trava(r.mensagem||'Assinatura inativa.')}
  }catch(e){
    if(Date.now()-(l.verificadoEm||0)>limite)trava('Não foi possível confirmar a sua assinatura. Conecte-se à internet para continuar.');
  }
}
async function sair(){
  const l=get();if(!l)return;if(!confirm('Desativar a assinatura neste aparelho? Seus dados continuam guardados.'))return;
  try{await chama('/sair',l.chave)}catch(e){}
  localStorage.removeItem('rr_lic');location.reload();
}
RR.lic={sair,render};
document.addEventListener('DOMContentLoaded',()=>{
  if(!API()){render();return}
  const url=(RR.cfg||{}).CHECKOUT_URL;if(url)$('#lcAssinar').href=url;else $('#lcAssinar').hidden=true;
  $('#lcOk').onclick=ativar;
  $('#lcBackup').onclick=()=>RR.backup&&RR.backup();
  $('#dlgLicenca').addEventListener('cancel',e=>e.preventDefault());
  render();verificar();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)verificar()});
});
})();
