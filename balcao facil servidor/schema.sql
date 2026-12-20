CREATE TABLE IF NOT EXISTS assinaturas (
  preapproval_id TEXT PRIMARY KEY,
  email TEXT,
  status TEXT,
  chave TEXT UNIQUE,
  valido_ate TEXT,
  criado_em TEXT,
  atualizado_em TEXT
);
CREATE TABLE IF NOT EXISTS dispositivos (
  chave TEXT NOT NULL,
  device TEXT NOT NULL,
  visto_em TEXT,
  PRIMARY KEY (chave, device)
);
CREATE TABLE IF NOT EXISTS eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT,
  ref TEXT,
  recebido_em TEXT
);
