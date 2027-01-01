-- Up Migration
CREATE TABLE quotes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  client_id bigint NOT NULL REFERENCES clients (id),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  -- Pesos chilenos, sin decimales.
  amount bigint NOT NULL CHECK (amount BETWEEN 1 AND 999999999999),
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'answered', 'won', 'lost')),
  sent_at timestamptz NOT NULL DEFAULT now(),
  status_changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX quotes_client_id ON quotes (client_id);

-- Down Migration
DROP TABLE quotes;
