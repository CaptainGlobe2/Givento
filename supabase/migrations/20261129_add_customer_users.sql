-- ==============================================================================
-- GIVENTO.IN - CUSTOMER USERS TABLE
-- Stores registered / logged-in storefront users (Email mandatory, Phone optional)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.customer_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role TEXT DEFAULT 'customer',
  last_login_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.customer_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can upsert own customer user"
  ON public.customer_users
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update customer user"
  ON public.customer_users
  FOR UPDATE
  USING (true);

CREATE POLICY "Public or admin can view customer users"
  ON public.customer_users
  FOR SELECT
  USING (true);
