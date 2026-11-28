import { createHash, randomBytes } from "crypto";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { ObjectId } from "mongodb";
import { z } from "zod";

import { config } from "../config";
import { EmailConfigurationError, getMailTransport, sendPasswordResetEmail } from "../email";
import { getDatabase, getMongoClient } from "../db";
import {
  createAccessToken,
  getPasswordHashField,
  getStoredPasswordHash,
  hashPassword,
  requireUser,
  verifyPassword,
} from "../security";
import {
  PasswordResetTokenDocument,
  toPublicUser,
  UserDocument,
} from "../models";

const router = Router();
const emailSchema = z.string().trim().email().max(254);
const registerSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(128),
  full_name: z.string().trim().min(1).max(120),
  student_id: z.string().trim().max(64).nullable().optional(),
});
const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
const forgotPasswordSchema = z.object({ email: emailSchema });
const resetPasswordSchema = z.object({
  token: z.string().min(32).max(256),
  password: z.string().min(8).max(128),
});
const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
});
const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});
const resetRequestMessage =
  "If an account exists for that email, password reset instructions have been sent.";
const resetTokenLifetimeMs = 30 * 60 * 1000;

router.post("/register", async (request, response, next) => {
  try {
    const input = registerSchema.parse(request.body);
    const email = input.email.toLowerCase();
    const users = getDatabase().collection<UserDocument>("users");
    const existing = await users.findOne({
      email: new RegExp(`^${escapeRegex(email)}$`, "i"),
    });

    if (existing) {
      response.status(400).json({ detail: "Email already registered" });
      return;
    }

    const user: UserDocument = {
      _id: new ObjectId(),
      email,
      full_name: input.full_name,
      student_id: input.student_id ?? null,
      role: "student",
      passwordHash: await hashPassword(input.password),
      created_at: new Date(),
      updated_at: new Date(),
    };
    await users.insertOne(user);
    const createdUser = await users.findOne({ _id: user._id });
    if (!createdUser) {
      throw new Error("Newly registered user could not be loaded");
    }

    response.status(201).json(toPublicUser(createdUser));
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (request, response, next) => {
  try {
    const input = loginSchema.parse(request.body);
    const email = input.email.toLowerCase();
    const user = await getDatabase()
      .collection<UserDocument>("users")
      .findOne({ email: new RegExp(`^${escapeRegex(email)}$`, "i") });
    const passwordHash = user ? getStoredPasswordHash(user) : undefined;

    if (!user || !passwordHash || !(await verifyPassword(input.password, passwordHash))) {
      response.status(401).json({ detail: "Invalid email or password" });
      return;
    }

    response.json({
      access_token: createAccessToken(String(user._id)),
      token_type: "bearer",
      user: toPublicUser(user),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/forgot-password", forgotPasswordLimiter, async (request, response, next) => {
  try {
    const { email: suppliedEmail } = forgotPasswordSchema.parse(request.body);
    let transport: ReturnType<typeof getMailTransport>;
    try {
      transport = getMailTransport();
    } catch (error) {
      if (error instanceof EmailConfigurationError) {
        response.status(503).json({ detail: error.message });
        return;
      }
      throw error;
    }
    try {
      await transport.verify();
    } catch (error) {
      console.error("Password reset email service is unavailable", error);
      response.status(503).json({ detail: "Password reset email is temporarily unavailable" });
      return;
    }

    const email = suppliedEmail.toLowerCase();
    const database = getDatabase();
    const user = await database
      .collection<UserDocument>("users")
      .findOne({ email: new RegExp(`^${escapeRegex(email)}$`, "i") });

    if (user) {
      const rawToken = randomBytes(32).toString("base64url");
      const tokenHash = hashResetToken(rawToken);
      const now = new Date();
      const tokens = database.collection<PasswordResetTokenDocument>("password_reset_tokens");
      await tokens.updateMany(
        {
          user_id: user._id,
          used_at: { $exists: false },
          revoked_at: { $exists: false },
        },
        { $set: { revoked_at: now } },
      );
      await tokens.insertOne({
        _id: new ObjectId(),
        user_id: user._id,
        token_hash: tokenHash,
        created_at: now,
        expires_at: new Date(now.getTime() + resetTokenLifetimeMs),
      });

      const resetUrl = new URL("/reset-password", config.frontendBaseUrl);
      resetUrl.searchParams.set("token", rawToken);
      try {
        await sendPasswordResetEmail(email, resetUrl.toString(), transport);
      } catch (error) {
        await tokens.updateOne(
          { token_hash: tokenHash },
          { $set: { revoked_at: new Date() } },
        );
        throw error;
      }
    }

    response.status(202).json({ message: resetRequestMessage });
  } catch (error) {
    next(error);
  }
});

router.post("/reset-password", resetPasswordLimiter, async (request, response, next) => {
  const session = getMongoClient().startSession();
  try {
    const { token, password } = resetPasswordSchema.parse(request.body);
    const tokenHash = hashResetToken(token);
    const newPasswordHash = await hashPassword(password);
    const now = new Date();
    const database = getDatabase();
    const tokens = database.collection<PasswordResetTokenDocument>("password_reset_tokens");
    const users = database.collection<UserDocument>("users");

    await session.withTransaction(async () => {
      const resetToken = await tokens.findOne(
        {
          token_hash: tokenHash,
          expires_at: { $gt: now },
          used_at: { $exists: false },
          revoked_at: { $exists: false },
        },
        { session },
      );
      if (!resetToken) {
        throw new InvalidResetTokenError();
      }

      const consumed = await tokens.updateOne(
        {
          _id: resetToken._id,
          used_at: { $exists: false },
          revoked_at: { $exists: false },
          expires_at: { $gt: now },
        },
        { $set: { used_at: now } },
        { session },
      );
      if (consumed.modifiedCount !== 1) {
        throw new InvalidResetTokenError();
      }

      const user = await users.findOne({ _id: resetToken.user_id }, { session });
      if (!user) {
        throw new InvalidResetTokenError();
      }
      const passwordField = getPasswordHashField(user);
      const updatedUser = await users.updateOne(
        { _id: user._id },
        { $set: { [passwordField]: newPasswordHash, updated_at: now } },
        { session },
      );
      if (updatedUser.matchedCount !== 1) {
        throw new InvalidResetTokenError();
      }
      await tokens.updateMany(
        {
          user_id: user._id,
          used_at: { $exists: false },
          revoked_at: { $exists: false },
        },
        { $set: { revoked_at: now } },
        { session },
      );
    });

    response.json({ message: "Password updated. You can now sign in with your new password." });
  } catch (error) {
    if (error instanceof InvalidResetTokenError) {
      response.status(400).json({ detail: error.message });
      return;
    }
    next(error);
  } finally {
    await session.endSession();
  }
});

router.get("/me", requireUser, (request, response) => {
  if (!request.authenticatedUser) {
    response.status(401).json({ detail: "Could not validate credentials" });
    return;
  }
  response.json(toPublicUser(request.authenticatedUser));
});

class InvalidResetTokenError extends Error {
  constructor() {
    super("This password reset link is invalid or has expired.");
    this.name = "InvalidResetTokenError";
  }
}

function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default router;
