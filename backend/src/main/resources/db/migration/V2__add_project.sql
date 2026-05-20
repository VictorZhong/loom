CREATE TABLE loom_project (
  id          BIGSERIAL PRIMARY KEY,
  name        VARCHAR(200) NOT NULL UNIQUE,
  description TEXT,
  created_at  TIMESTAMP NOT NULL DEFAULT now(),
  created_by  VARCHAR(100),
  updated_at  TIMESTAMP NOT NULL DEFAULT now(),
  updated_by  VARCHAR(100)
);

-- Seed a default project so any pre-existing rows have a home.
INSERT INTO loom_project (name, description)
VALUES ('default', 'Default project (auto-created during V2 migration)');

ALTER TABLE loom_node ADD COLUMN project_id BIGINT;

UPDATE loom_node
SET project_id = (SELECT id FROM loom_project WHERE name = 'default')
WHERE project_id IS NULL;

ALTER TABLE loom_node ALTER COLUMN project_id SET NOT NULL;
ALTER TABLE loom_node
  ADD CONSTRAINT loom_node_project_fk
  FOREIGN KEY (project_id) REFERENCES loom_project(id) ON DELETE CASCADE;

-- name is now unique per-project instead of globally.
ALTER TABLE loom_node DROP CONSTRAINT loom_node_name_key;
ALTER TABLE loom_node
  ADD CONSTRAINT loom_node_project_name_unique UNIQUE (project_id, name);

CREATE INDEX idx_loom_node_project ON loom_node(project_id);
