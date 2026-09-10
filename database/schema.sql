-- Estrutura INSS. Apenas aditiva; preserva contas existentes.

CREATE TABLE IF NOT EXISTS inss_categorias (
  id BIGSERIAL PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS inss_assuntos (
  id BIGSERIAL PRIMARY KEY,
  categoria_id BIGINT NOT NULL REFERENCES inss_categorias(id) ON DELETE CASCADE,
  nome TEXT NOT NULL UNIQUE,
  pdf_path TEXT,
  start_page INTEGER,
  end_page INTEGER
);

CREATE TABLE IF NOT EXISTS inss_questoes (
  id BIGSERIAL PRIMARY KEY,
  assunto_id BIGINT NOT NULL REFERENCES inss_assuntos(id) ON DELETE CASCADE,
  enunciado TEXT NOT NULL,
  alternativas TEXT NOT NULL,
  resposta_correta TEXT NOT NULL,
  explicacoes TEXT NOT NULL DEFAULT '{}',
  cargo_codigo INTEGER,
  escolaridade TEXT,
  perfil_cobranca TEXT,
  status_adequacao TEXT DEFAULT 'pendente',
  item_edital TEXT,
  motivo_adequacao TEXT,
  revisado_em TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS usuarios (
  id BIGSERIAL PRIMARY KEY,
  login TEXT NOT NULL UNIQUE,
  senha TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS inss_respostas (
  id BIGSERIAL PRIMARY KEY,
  questao_id BIGINT NOT NULL REFERENCES inss_questoes(id) ON DELETE CASCADE,
  resposta_dada TEXT NOT NULL,
  correta BOOLEAN NOT NULL,
  usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS inss_progresso_usuarios (
  usuario_id BIGINT PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  dados JSONB NOT NULL DEFAULT '{}'::jsonb,
  revisao BIGINT NOT NULL DEFAULT 0,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inss_assuntos_categoria ON inss_assuntos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_inss_questoes_assunto ON inss_questoes(assunto_id);
CREATE INDEX IF NOT EXISTS idx_inss_respostas_usuario_questao ON inss_respostas(usuario_id, questao_id);
CREATE INDEX IF NOT EXISTS idx_inss_progresso_usuarios_atualizado ON inss_progresso_usuarios(atualizado_em DESC);
CREATE INDEX IF NOT EXISTS idx_inss_questoes_enunciado_lower ON inss_questoes(LOWER(enunciado));
CREATE INDEX IF NOT EXISTS idx_inss_questoes_status_adequacao ON inss_questoes(status_adequacao);
CREATE INDEX IF NOT EXISTS idx_inss_questoes_cargo_escolaridade ON inss_questoes(cargo_codigo, escolaridade);
CREATE INDEX IF NOT EXISTS idx_inss_questoes_assunto_id_id ON inss_questoes(assunto_id, id);
