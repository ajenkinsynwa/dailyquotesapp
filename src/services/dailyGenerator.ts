import { supabase, STORAGE_BUCKET } from "../db/supabase.js";
import { generateQuote, generateBackgroundImage } from "./openai.js";
import { renderQuoteCard } from "./imageRenderer.js";

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Check if a card already exists for today. Skip generation if so.
 */
export async function getCardForToday(): Promise<{ exists: boolean; date: string }> {
  const date = todayDateString();
  const { data, error } = await supabase
    .from("daily_cards")
    .select("id")
    .eq("date", date)
    .maybeSingle();

  if (error) throw new Error(`Supabase error checking today's card: ${error.message}`);
  return { exists: !!data, date };
}

/**
 * Run full daily generation: quote → background image → render card → upload → save row.
 */
export async function runDailyGeneration(): Promise<{
  date: string;
  quoteText: string;
  author: string;
  category: string;
  imageUrl: string;
}> {
  const { exists, date } = await getCardForToday();
  if (exists) {
    throw new Error(`A card already exists for ${date}. Skipping generation.`);
  }

  // Step 1: Generate quote
  const quote = await generateQuote();

  // Step 2: Generate background image
  const backgroundBuffer = await generateBackgroundImage();

  // Step 3: Render final quote card
  const cardBuffer = await renderQuoteCard(backgroundBuffer, quote.text, quote.author);

  // Step 4: Upload to Supabase Storage
  const fileName = `${date}.png`;
  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(fileName, cardBuffer, {
      contentType: "image/png",
      upsert: true,
    });

  if (uploadError) throw new Error(`Supabase storage upload failed: ${uploadError.message}`);

  const {
    data: { publicUrl },
  } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(fileName);

  // Step 5: Save record
  const { error: insertError } = await supabase.from("daily_cards").insert({
    date,
    quote_text: quote.text,
    author: quote.author,
    category: quote.category,
    image_url: publicUrl,
  });

  if (insertError) throw new Error(`Supabase insert failed: ${insertError.message}`);

  return {
    date,
    quoteText: quote.text,
    author: quote.author,
    category: quote.category,
    imageUrl: publicUrl,
  };
}
