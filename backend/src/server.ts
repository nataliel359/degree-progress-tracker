import app from "./app";
import { config, getJwtSecret } from "./config";
import { connectToDatabase } from "./db";

async function startServer(): Promise<void> {
  getJwtSecret();
  await connectToDatabase();
  app.listen(config.port, () => {
    console.log(`API listening on port ${config.port}`);
  });
}

startServer().catch((error: unknown) => {
  console.error("Failed to start API", error);
  process.exitCode = 1;
});
