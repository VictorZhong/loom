CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE loom_node (
  id              BIGSERIAL PRIMARY KEY,
  name            VARCHAR(200) NOT NULL UNIQUE,
  type            VARCHAR(40)  NOT NULL,
  color           VARCHAR(20)  NOT NULL DEFAULT 'slate',
  owner           VARCHAR(200),
  support_contact VARCHAR(500),
  git_repo        VARCHAR(500),
  description     TEXT,
  created_at      TIMESTAMP NOT NULL DEFAULT now(),
  created_by      VARCHAR(100),
  updated_at      TIMESTAMP NOT NULL DEFAULT now(),
  updated_by      VARCHAR(100)
);

CREATE TABLE loom_path (
  id          BIGSERIAL PRIMARY KEY,
  node_id     BIGINT NOT NULL REFERENCES loom_node(id) ON DELETE CASCADE,
  environment VARCHAR(10) NOT NULL,
  path        VARCHAR(500) NOT NULL,
  method      VARCHAR(10),
  description TEXT,
  created_at  TIMESTAMP NOT NULL DEFAULT now(),
  created_by  VARCHAR(100),
  updated_at  TIMESTAMP NOT NULL DEFAULT now(),
  updated_by  VARCHAR(100),
  CONSTRAINT loom_path_unique UNIQUE (node_id, environment, path, method)
);

CREATE TABLE loom_edge (
  id            BIGSERIAL PRIMARY KEY,
  environment   VARCHAR(10) NOT NULL,
  from_path_id  BIGINT NOT NULL REFERENCES loom_path(id) ON DELETE CASCADE,
  to_path_id    BIGINT NOT NULL REFERENCES loom_path(id) ON DELETE CASCADE,
  config_file   VARCHAR(500),
  tags          JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes         TEXT,
  created_at    TIMESTAMP NOT NULL DEFAULT now(),
  created_by    VARCHAR(100),
  updated_at    TIMESTAMP NOT NULL DEFAULT now(),
  updated_by    VARCHAR(100),
  CONSTRAINT loom_edge_unique UNIQUE (environment, from_path_id, to_path_id)
);

CREATE INDEX idx_loom_path_env_node  ON loom_path(environment, node_id);
CREATE INDEX idx_loom_edge_env_from  ON loom_edge(environment, from_path_id);
CREATE INDEX idx_loom_edge_env_to    ON loom_edge(environment, to_path_id);
CREATE INDEX idx_loom_node_name_trgm ON loom_node USING gin (name gin_trgm_ops);
CREATE INDEX idx_loom_path_path_trgm ON loom_path USING gin (path gin_trgm_ops);
CREATE INDEX idx_loom_edge_tags      ON loom_edge USING gin (tags);
