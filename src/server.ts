import express from "express";
import cron from "node-cron";
import { config } from "./config.js";
import dailyRoutes from "./routes/daily.js";
import { runDailyGeneration, getCardForToday } from "./services/dailyGenerator.js";

const app = express();
app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

// API v1
app.use("/v1", dailyRoutes);

// Cron: run daily generation at 6:00 AM server time; skip if card exists for today
cron.schedule("0 6 * * *", async () => {
  try {
    const { exists } = await getCardForToday();
    if (exists) {
      console.log("[cron] Card already exists for today, skipping.");
      return;
    }
    const result = await runDailyGeneration();
    console.log("[cron] Daily card generated:", result.date, result.quoteText.slice(0, 40) + "...");
  } catch (e) {
    console.error("[cron] Daily generation failed:", (e as Error).message);
  }
});

app.listen(config.PORT, () => {
  console.log(`Server listening on port ${config.PORT}`);
});
