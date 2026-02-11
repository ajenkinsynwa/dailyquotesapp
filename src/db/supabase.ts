import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { config } from "../config.js";

export type DailyCardRow = {
  id: string;
  date: string;
  quote_text: string;
  author: string;
  category: string;
  image_url: string;
  created_at: string;
};

export const supabase: SupabaseClient = createClient(
  config.SUPABASE_URL,
  config.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

export const STORAGE_BUCKET = "daily-quotes";
