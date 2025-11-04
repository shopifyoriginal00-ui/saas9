-- db/init.sql
CREATE TABLE IF NOT EXISTS tenants (
  id SERIAL PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT,
  config JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  tenant_id INT REFERENCES tenants(id),
  email TEXT,
  password_hash TEXT,
  role TEXT DEFAULT 'user',
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  tenant_id INT REFERENCES tenants(id),
  user_email TEXT,
  provider TEXT,
  provider_order_id TEXT,
  amount NUMERIC(10,2),
  currency TEXT,
  status TEXT DEFAULT 'pending',
  metadata JSONB,
  created_at TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS upi_proofs (
  id SERIAL PRIMARY KEY,
  order_id INT REFERENCES orders(id),
  file_path TEXT,
  verified BOOLEAN DEFAULT false,
  uploaded_at TIMESTAMP DEFAULT now()
);
