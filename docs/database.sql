-- MOTORVERSE initial migration
-- Apply to PostgreSQL with a migration runner before production use.

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(254) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cars (
  id BIGSERIAL PRIMARY KEY,
  brand VARCHAR(100) NOT NULL,
  model VARCHAR(150) NOT NULL,
  model_year SMALLINT NOT NULL,
  category VARCHAR(80) NOT NULL,
  body_type VARCHAR(50) NOT NULL,
  original_price NUMERIC(14,2) NOT NULL,
  original_currency CHAR(3) NOT NULL,
  listing_type VARCHAR(20) NOT NULL CHECK (listing_type IN ('CHAD', 'GLOBAL')),
  availability VARCHAR(30) NOT NULL,
  verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  condition VARCHAR(20),
  mileage_km INTEGER,
  city VARCHAR(100),
  country CHAR(2),
  seller_name VARCHAR(150),
  inventory INTEGER NOT NULL DEFAULT 0,
  demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY,
  order_number VARCHAR(30) UNIQUE NOT NULL,
  customer_id UUID REFERENCES users(id),
  status VARCHAR(30) NOT NULL,
  payment_status VARCHAR(30) NOT NULL,
  transaction_currency CHAR(3) NOT NULL,
  subtotal NUMERIC(14,2) NOT NULL,
  tax NUMERIC(14,2) NOT NULL,
  total NUMERIC(14,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
