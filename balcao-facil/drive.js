(function(){
const {$,toast}=RR;
const SCOPE='https://www.googleapis.com/auth/drive.file',PASTA='Balcão Fácil',ARQ='balcao-facil-dados.json';
let token=null,expira=0,timer=null,pendente=false;
const st=()=>{try{return JSON.parse(localStorage.getItem('rr_drive')||'{}')}catch{return {}}};
const setSt=o=>localStorage.setItem('rr_drive',JSON.stringify({...st(),...o}));
const cid=()=>(RR.cfg&&RR.cfg.GOOGLE_CLIENT_ID)||'';
const tokenOk=()=>token&&Date.now()<expira;

function carregaGsi(){return new Promise((ok,err)=>{if(window.google&&google.accounts&&google.accounts.oauth2)return ok();
  const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.onload=ok;s.onerror=()=>err(new Error('Sem internet.'));document.head.appendChild(s)})}
async function autenticar(){
  await carregaGsi();
  return new Promise((ok,err)=>{
    const c=google.accounts.oauth2.initTokenClient({client_id:cid(),scope:SCOPE,
      callback:r=>{if(r.error)return err(new Error(r.error));token=r.access_token;expira=Date.now()+(Number(r.expires_in||3600)-60)*1000;ok()},
      error_callback:e=>err(new Error(e&&e.type||'Autorização cancelada.'))});
    c.requestAccessToken({prompt:''});
  });
}
async function api(url,op={}){
  const r=await fetch(url,{...op,headers:{...(op.headers||{}),Authorization:'Bearer '+token}});
  if(r.status===401){token=null;throw new Error('Conexão expirada. Toque em Sincronizar agora.')}
  if(!r.ok)throw new Error('Erro do Drive ('+r.status+').');return r;
}
const q=s=>encodeURIComponent(s);
async function pasta(){
  const s=st();if(s.pastaId)return s.pastaId;
  let r=await(await api(`https://www.googleapis.com/drive/v3/files?q=${q(`name='${PASTA}' and mimeType='application/vnd.google-apps.folder' and trashed=false`)}&fields=files(id)`)).json();
  let id=r.files&&r.files[0]&&r.files[0].id;
  if(!id){r=await(await api('https://www.googleapis.com/drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:PASTA,mimeType:'application/vnd.google-apps.folder'})})).json();id=r.id}
  setSt({pastaId:id});return id;
}
async function achaArquivo(pid){
  const r=await(await api(`https://www.googleapis.com/drive/v3/files?q=${q(`name='${ARQ}' and '${pid}' in parents and trashed=false`)}&fields=files(id,modifiedTime)`)).json();
  return r.files&&r.files[0]||null;
}
async function enviar(){
  const pid=await pasta();let arq=await achaArquivo(pid);
  const b='rrb'+Date.now(),meta=arq?{}:{name:ARQ,parents:[pid],mimeType:'application/json'};
  const corpo=`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(RR.db)}\r\n--${b}--`;
  const url=arq?`https://www.googleapis.com/upload/drive/v3/files/${arq.id}?uploadType=multipart&fields=id`:'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id';
  await api(url,{method:arq?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body:corpo});
  pendente=false;setSt({ultimo:new Date().toISOString()});status();
}
async function baixar(){
  const pid=await pasta(),arq=await achaArquivo(pid);if(!arq)return null;
  return await(await api(`https://www.googleapis.com/drive/v3/files/${arq.id}?alt=media`)).json();
}
function status(){
  const el=$('#driveStatus'),btns=$('#driveBtns');if(!el)return;const s=st();
  if(!cid()){el.className='hint warn';el.textContent='Recurso ainda não configurado pelo desenvolvedor (veja o LEIA-ME.md). O restante do app funciona normalmente.';btns.innerHTML='';return}
  if(!s.on){el.className='hint';el.textContent='Não conectado.';btns.innerHTML='<button class="primary" data-act="dr-conectar">Conectar ao Google Drive</button>';return}
  const ult=s.ultimo?new Date(s.ultimo).toLocaleString('pt-BR'):'nunca';
  el.className='hint'+(pendente||!tokenOk()?' warn':'');
  el.textContent=(tokenOk()?'Conectado. ':'Conectado, mas é preciso renovar a permissão para enviar. ')+(pendente?'Há alterações aguardando envio. ':'')+'Última cópia no Drive: '+ult+'.';
  btns.innerHTML='<button class="btn-zap" data-act="dr-sync">Sincronizar agora</button><button class="ghost" data-act="dr-restaurar">Restaurar do Drive</button><button class="ghost" data-act="dr-sair">Desconectar</button>';
}
async function conectar(){
  try{
    await autenticar();setSt({on:true});
    const remoto=await baixar();
    if(remoto&&RR.valido(remoto)&&(remoto.updated||'')>(RR.db.updated||'')&&confirm('Existem dados mais novos no seu Drive. Restaurar para este aparelho?\n\nOK = usar os dados do Drive\nCancelar = manter os deste aparelho e enviar ao Drive')){
      RR.substituir(remoto);toast('Dados restaurados do Drive.');setSt({ultimo:new Date().toISOString()});
    }else{await enviar();toast('Conectado! Cópia enviada ao Drive.')}
  }catch(e){toast(e.message||'Não foi possível conectar.')}
  status();
}
async function sync(){
  try{if(!tokenOk())await autenticar();await enviar();toast('Cópia enviada ao Drive.')}catch(e){toast(e.message||'Falha ao sincronizar.')}status();
}
async function restaurar(){
  try{if(!tokenOk())await autenticar();const r=await baixar();
    if(!r||!RR.valido(r))return toast('Nenhuma cópia válida encontrada no Drive.');
    if(!confirm('Substituir os dados deste aparelho pela cópia do Drive?'))return;
    RR.substituir(r);setSt({ultimo:new Date().toISOString()});toast('Dados restaurados.')
  }catch(e){toast(e.message||'Falha ao restaurar.')}status();
}
function sair(){if(token&&window.google&&google.accounts)try{google.accounts.oauth2.revoke(token)}catch(e){}token=null;localStorage.removeItem('rr_drive');pendente=false;status();toast('Desconectado.')}

document.addEventListener('rr:saved',()=>{
  if(!st().on)return;pendente=true;clearTimeout(timer);
  timer=setTimeout(async()=>{if(tokenOk()&&navigator.onLine){try{await enviar()}catch(e){}}status()},4000);status();
});
RR.drive={conectar,sync,restaurar,sair,status};
document.addEventListener('DOMContentLoaded',status);
})();
