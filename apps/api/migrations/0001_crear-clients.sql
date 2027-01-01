-- Up Migration
CREATE TABLE clients (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  email text CHECK (char_length(email) BETWEEN 3 AND 254),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- La base garantiza que no haya correos repetidos, incluso con altas simultáneas.
CREATE UNIQUE INDEX clients_email_unique ON clients (lower(email));

-- Down Migration
DROP TABLE clients;
