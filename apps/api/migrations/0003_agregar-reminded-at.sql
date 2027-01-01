-- Up Migration
-- Último recordatorio enviado sobre la cotización. Vacío si nunca se avisó.
ALTER TABLE quotes ADD COLUMN reminded_at timestamptz;

-- Down Migration
ALTER TABLE quotes DROP COLUMN reminded_at;
