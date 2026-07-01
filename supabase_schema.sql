-- =============================================================================
-- AURALITH SUPABASE SCHEMA & ROW LEVEL SECURITY (RLS)
-- Run this in the Supabase SQL Editor to set up the backend.
-- =============================================================================

-- 1. Create the SOS Signals table
CREATE TABLE IF NOT EXISTS public.sos_signals (
  id TEXT PRIMARY KEY,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  severity TEXT NOT NULL,
  "familySize" INTEGER NOT NULL DEFAULT 1,
  "specialNeeds" TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "contactPhone" TEXT,
  "userName" TEXT
);

-- 2. Enable Row Level Security (RLS)
-- This ensures the data is "uncrackable" from the public API
ALTER TABLE public.sos_signals ENABLE ROW LEVEL SECURITY;

-- 3. Policy: Anyone can INSERT an SOS signal (Anonymous submission)
CREATE POLICY "Enable insert for anyone" ON public.sos_signals
  FOR INSERT
  WITH CHECK (true);

-- 4. Policy: Only authenticated Command Center admins can SELECT (read) signals
-- Assuming you have Supabase Authentication set up for the dashboard
CREATE POLICY "Enable read access for authenticated users only" ON public.sos_signals
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- 5. Policy: Only authenticated Command Center admins can UPDATE signals (e.g., dispatch/resolve)
CREATE POLICY "Enable update for authenticated users only" ON public.sos_signals
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 6. Enable Realtime subscriptions for the Command Center
ALTER PUBLICATION supabase_realtime ADD TABLE public.sos_signals;
