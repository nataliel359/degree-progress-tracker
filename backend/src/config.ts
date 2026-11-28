import dotenv from "dotenv";

dotenv.config();

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function positiveInteger(value: string | undefined, fallback: number, name: string): number {
  if (value === undefined || value.trim() === "") return fallback;

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
}

const smtpSecureValue = process.env.SMTP_SECURE?.trim().toLowerCase();
if (smtpSecureValue && smtpSecureValue !== "true" && smtpSecureValue !== "false") {
  throw new Error("SMTP_SECURE must be true or false");
}

export const config = {
  mongoUri: requiredEnvironmentVariable("MONGODB_URI"),
  mongoDatabase: process.env.MONGODB_DB?.trim() || "degree_progress",
  jwtSecret: process.env.JWT_SECRET_KEY?.trim() || "",
  jwtAlgorithm: process.env.JWT_ALGORITHM?.trim() || "HS256",
  accessTokenExpireMinutes: positiveInteger(
    process.env.ACCESS_TOKEN_EXPIRE_MINUTES,
    5,
    "ACCESS_TOKEN_EXPIRE_MINUTES",
  ),
  port: positiveInteger(process.env.PORT, 8000, "PORT"),
  frontendOrigins: (process.env.FRONTEND_ORIGINS || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  frontendBaseUrl: process.env.FRONTEND_BASE_URL?.trim() || "http://localhost:5173",
  smtpHost: process.env.SMTP_HOST?.trim() || "",
  smtpPort: positiveInteger(process.env.SMTP_PORT, 587, "SMTP_PORT"),
  smtpSecure: smtpSecureValue === "true",
  smtpUser: process.env.SMTP_USER?.trim() || "",
  smtpPassword: process.env.SMTP_PASSWORD || "",
  smtpFrom: process.env.SMTP_FROM?.trim() || "",
};

if (config.jwtAlgorithm !== "HS256") {
  throw new Error("JWT_ALGORITHM must be HS256");
}

export function getJwtSecret(): string {
  if (!config.jwtSecret) {
    throw new Error("Missing required environment variable: JWT_SECRET_KEY");
  }
  return config.jwtSecret;
}
