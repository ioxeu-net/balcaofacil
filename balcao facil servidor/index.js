// Balcão Fácil – API de licenças (Cloudflare Worker + D1)
// Segredos (wrangler secret put): MP_ACCESS_TOKEN, MP_WEBHOOK_SECRET, ADMIN_TOKEN

const enc = s => new TextEncoder().encode(s);
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const agora = () => new Date().toISOString();
const ALFA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function novaChave() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  const c = [...b].map(x => ALFA[x % ALFA.length]).join('');
  return `BF-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}`;
}

function cabecalhos(env, req) {
  const lista = String(env.ALLOWED_ORIGIN || '*').split(',').map(s => s.trim()).filter(Boolean);
  const o = req.headers.get('Origin');
  const permitido = lista.includes('*') ? '*' : (lista.includes(o) ? o : lista[0]);
  return {
    'Access-Control-Allow-Origin': permitido,
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Vary': 'Origin'
  };
}
const resp = (env, req, obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cabecalhos(env, req) } });

function iguais(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Valida o cabeçalho x-signature enviado pelo Mercado Pago (HMAC-SHA256)
async function validaAssinatura(req, url, body, secret) {
  if (!secret) return false;
  const sig = req.headers.get('x-signature') || '';
  const rid = req.headers.get('x-request-id') || '';
  const partes = {};
  sig.split(',').forEach(p => { const [k, v] = p.trim().split('='); if (k && v) partes[k] = v; });
  if (!partes.ts || !partes.v1) return false;
  let dataId = url.searchParams.get('data.id') || (body && body.data && body.data.id) || '';
  dataId = String(dataId);
  if (/^[a-z0-9]+$/i.test(dataId)) dataId = dataId.toLowerCase();
  let manifest = '';
  if (dataId) manifest += `id:${dataId};`;
  if (rid) manifest += `request-id:${rid};`;
  manifest += `ts:${partes.ts};`;
  const chave = await crypto.subtle.importKey('raw', enc(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = hex(await crypto.subtle.sign('HMAC', chave, enc(manifest)));
  return iguais(mac, partes.v1);
}

async function mpGet(env, caminho) {
  const r = await fetch('https://api.mercadopago.com' + caminho, { headers: { Authorization: 'Bearer ' + env.MP_ACCESS_TOKEN } });
  if (!r.ok) throw new Error('Mercado Pago respondeu ' + r.status);
  return r.json();
}

// Consulta a assinatura no Mercado Pago e atualiza o banco
async function sincroniza(env, id) {
  const p = await mpGet(env, `/preapproval/${encodeURIComponent(id)}`);
  const status = p.status || '';
  const email = p.payer_email || '';
  const carencia = Number(env.CARENCIA_DIAS || 3);
  let ate = null;
  if (status === 'authorized') {
    const prox = p.next_payment_date ? Date.parse(p.next_payment_date) : NaN;
    const base = isNaN(prox) ? Date.now() + 35 * 864e5 : prox;
    ate = new Date(base + carencia * 864e5).toISOString();
  }
  const ex = await env.DB.prepare('SELECT * FROM assinaturas WHERE preapproval_id = ?').bind(id).first();
  const t = agora();
  if (!ex) {
    const chave = status === 'authorized' ? novaChave() : null;
    await env.DB.prepare('INSERT INTO assinaturas (preapproval_id, email, status, chave, valido_ate, criado_em, atualizado_em) VALUES (?,?,?,?,?,?,?)')
      .bind(id, email, status, chave, ate, t, t).run();
  } else {
    const chave = ex.chave || (status === 'authorized' ? novaChave() : null);
    // pausada ou cancelada: mantém o prazo já pago, sem estender
    await env.DB.prepare('UPDATE assinaturas SET email = ?, status = ?, chave = ?, valido_ate = ?, atualizado_em = ? WHERE preapproval_id = ?')
      .bind(email || ex.email, status, chave, ate || ex.valido_ate, t, id).run();
  }
}

async function webhook(req, env) {
  const url = new URL(req.url);
  const bruto = await req.text();
  let body = {}; try { body = JSON.parse(bruto); } catch (e) {}
  if (!(await validaAssinatura(req, url, body, env.MP_WEBHOOK_SECRET))) return new Response('assinatura invalida', { status: 401 });
  const tipo = body.type || url.searchParams.get('type') || url.searchParams.get('topic') || '';
  const id = (body.data && body.data.id) || url.searchParams.get('data.id') || url.searchParams.get('id') || '';
  try {
    await env.DB.prepare('INSERT INTO eventos (tipo, ref, recebido_em) VALUES (?,?,?)').bind(tipo, String(id), agora()).run();
    if (tipo === 'subscription_preapproval' && id) {
      await sincroniza(env, String(id));
    } else if (tipo === 'subscription_authorized_payment' && id) {
      const ap = await mpGet(env, `/authorized_payments/${encodeURIComponent(id)}`);
      if (ap.preapproval_id) await sincroniza(env, String(ap.preapproval_id));
    }
  } catch (e) {
    return new Response('erro ao processar', { status: 500 }); // o Mercado Pago tenta de novo
  }
  return new Response('ok', { status: 200 });
}

async function licenca(req, env) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const chave = String(b.chave || '').trim().toUpperCase().slice(0, 40);
  const device = String(b.device || '').trim().slice(0, 80);
  if (!chave || !device) return resp(env, req, { ok: false, mensagem: 'Informe a chave de licença.' }, 400);
  const row = await env.DB.prepare('SELECT * FROM assinaturas WHERE chave = ?').bind(chave).first();
  if (!row) return resp(env, req, { ok: false, mensagem: 'Chave não encontrada. Confira se digitou certo.' });
  if (!row.valido_ate || Date.now() > Date.parse(row.valido_ate))
    return resp(env, req, { ok: false, mensagem: 'Assinatura inativa. Renove para continuar usando.' });
  const devs = (await env.DB.prepare('SELECT device FROM dispositivos WHERE chave = ?').bind(chave).all()).results || [];
  const max = Number(env.MAX_DEVICES || 3);
  if (!devs.some(d => d.device === device)) {
    if (devs.length >= max)
      return resp(env, req, { ok: false, mensagem: `Limite de ${max} aparelhos atingido. Em outro aparelho, use Mais → Minha assinatura → Desativar neste aparelho.` });
    await env.DB.prepare('INSERT INTO dispositivos (chave, device, visto_em) VALUES (?,?,?)').bind(chave, device, agora()).run();
  } else {
    await env.DB.prepare('UPDATE dispositivos SET visto_em = ? WHERE chave = ? AND device = ?').bind(agora(), chave, device).run();
  }
  return resp(env, req, { ok: true, valido_ate: row.valido_ate, status: row.status });
}

async function sair(req, env) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  const chave = String(b.chave || '').trim().toUpperCase(), device = String(b.device || '').trim();
  if (chave && device) await env.DB.prepare('DELETE FROM dispositivos WHERE chave = ? AND device = ?').bind(chave, device).run();
  return resp(env, req, { ok: true });
}

// Página de obrigado: devolve a chave a partir do preapproval_id da volta do checkout
async function chave(req, env) {
  const id = new URL(req.url).searchParams.get('preapproval_id') || '';
  if (!id) return resp(env, req, { ok: false }, 400);
  const row = await env.DB.prepare('SELECT chave, status FROM assinaturas WHERE preapproval_id = ?').bind(id).first();
  if (row && row.chave && row.status === 'authorized') return resp(env, req, { ok: true, chave: row.chave });
  return resp(env, req, { ok: false, pendente: true });
}

// Suporte: busca a chave pelo e-mail do assinante (exige ADMIN_TOKEN)
async function admin(req, env) {
  const auth = req.headers.get('Authorization') || '';
  if (!env.ADMIN_TOKEN || !iguais(auth, 'Bearer ' + env.ADMIN_TOKEN)) return new Response('nao autorizado', { status: 401 });
  const email = (new URL(req.url).searchParams.get('email') || '').trim().toLowerCase();
  if (!email) return resp(env, req, { ok: false }, 400);
  const r = await env.DB.prepare('SELECT preapproval_id, email, status, chave, valido_ate FROM assinaturas WHERE lower(email) = ?').bind(email).all();
  return resp(env, req, { ok: true, assinaturas: r.results || [] });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabecalhos(env, req) });
    try {
      if (req.method === 'POST' && url.pathname === '/webhook/mp') return await webhook(req, env);
      if (req.method === 'POST' && url.pathname === '/licenca') return await licenca(req, env);
      if (req.method === 'POST' && url.pathname === '/sair') return await sair(req, env);
      if (req.method === 'GET' && url.pathname === '/chave') return await chave(req, env);
      if (req.method === 'GET' && url.pathname === '/admin/buscar') return await admin(req, env);
      if (url.pathname === '/') return new Response('Balcão Fácil API', { status: 200 });
    } catch (e) {
      return resp(env, req, { ok: false, mensagem: 'Erro no servidor.' }, 500);
    }
    return new Response('nao encontrado', { status: 404 });
  }
};
export const _teste = { validaAssinatura, novaChave };
