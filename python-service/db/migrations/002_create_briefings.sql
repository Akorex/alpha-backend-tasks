CREATE TABLE briefings (
  id               SERIAL PRIMARY KEY,
  company_name     VARCHAR(200)  NOT NULL,
  ticker           VARCHAR(20)   NOT NULL,
  sector           VARCHAR(120)  NOT NULL,
  analyst_name     VARCHAR(160)  NOT NULL,
  summary          TEXT          NOT NULL,
  recommendation   TEXT          NOT NULL,
  is_generated     BOOLEAN       NOT NULL DEFAULT FALSE,
  generated_at     TIMESTAMPTZ   NULL,
  rendered_html    TEXT          NULL,
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE TABLE briefing_points (
  id            SERIAL PRIMARY KEY,
  briefing_id   INTEGER NOT NULL REFERENCES briefings(id) ON DELETE CASCADE,
  content       TEXT    NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_briefing_points_briefing_id ON briefing_points(briefing_id);

CREATE TABLE briefing_risks (
  id            SERIAL PRIMARY KEY,
  briefing_id   INTEGER NOT NULL REFERENCES briefings(id) ON DELETE CASCADE,
  content       TEXT    NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_briefing_risks_briefing_id ON briefing_risks(briefing_id);

CREATE TABLE briefing_metrics (
  id            SERIAL PRIMARY KEY,
  briefing_id   INTEGER NOT NULL REFERENCES briefings(id) ON DELETE CASCADE,
  name          VARCHAR(120) NOT NULL,
  value         VARCHAR(120) NOT NULL,
  CONSTRAINT uq_briefing_metrics_briefing_id_name UNIQUE (briefing_id, name)
);

CREATE INDEX idx_briefing_metrics_briefing_id ON briefing_metrics(briefing_id);