-- Daily quote cards table
CREATE TABLE IF NOT EXISTS daily_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date UNIQUE NOT NULL,
  quote_text text NOT NULL,
  author text NOT NULL,
  category text NOT NULL,
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index for fast lookup by date
CREATE INDEX IF NOT EXISTS idx_daily_cards_date ON daily_cards (date DESC);

-- Optional: RLS policies (adjust as needed for your auth model)
-- ALTER TABLE daily_cards ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY "Allow public read on daily_cards" ON daily_cards FOR SELECT USING (true);
