-- Índices para consultas que recorrían tablas enteras. En producción se crearon antes con CREATE INDEX CONCURRENTLY;
-- acá quedan con IF NOT EXISTS para instalaciones nuevas.
CREATE INDEX IF NOT EXISTS entity_pkg_rank ON entity (ecosystem, popularity_rank) WHERE type = 'package' AND tracked;
CREATE INDEX IF NOT EXISTS change_event_kind_seq ON change_event (kind, seq DESC);
CREATE INDEX IF NOT EXISTS fact_gone ON fact (entity_id) WHERE predicate = 'exists' AND recorded_to IS NULL AND value = 'false'::jsonb;
