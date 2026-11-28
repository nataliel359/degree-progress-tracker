import cors from "cors";
import express, { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

import { config } from "./config";
import authRouter from "./routes/auth";
import progressRouter from "./routes/progress";

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || config.frontendOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin is not allowed by CORS"));
    },
    credentials: true,
  }),
);

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});
app.use("/auth", authRouter);
app.use("/", progressRouter);

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ZodError) {
    response.status(400).json({ detail: error.issues });
    return;
  }

  if (error instanceof Error && error.message === "Origin is not allowed by CORS") {
    response.status(403).json({ detail: error.message });
    return;
  }

  console.error("Unhandled API error", error);
  response.status(500).json({ detail: "Internal server error" });
};

app.use(errorHandler);

export default app;
