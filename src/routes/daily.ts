import { Router, Request, Response } from "express";
import { supabase } from "../db/supabase.js";
import { runDailyGeneration } from "../services/dailyGenerator.js";

const router = Router();

/**
 * GET /v1/daily
 * Returns the latest daily quote card (most recent by date).
 */
router.get("/daily", async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabase
      .from("daily_cards")
      .select("date, quote_text, author, image_url")
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    if (!data) {
      res.status(404).json({ error: "No daily card found" });
      return;
    }

    res.json({
      date: data.date,
      quoteText: data.quote_text,
      author: data.author,
      imageUrl: data.image_url,
    });
  } catch (e) {
    res.status(500).json({ error: (e as Error).message });
  }
});

/**
 * POST /v1/generate-daily
 * Manually trigger daily generation (skips if today's card already exists).
 */
router.post("/generate-daily", async (_req: Request, res: Response) => {
  try {
    const result = await runDailyGeneration();
    res.json(result);
  } catch (e) {
    const message = (e as Error).message;
    if (message.includes("already exists")) {
      res.status(409).json({ error: message });
      return;
    }
    res.status(500).json({ error: message });
  }
});

export default router;
