import bcrypt from "bcryptjs";
import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { ObjectId } from "mongodb";

import { config, getJwtSecret } from "./config";
import { getDatabase } from "./db";
import { UserDocument } from "./models";

const bcryptHashPattern = /^\$2[aby]\$\d{2}\$/;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!bcryptHashPattern.test(storedHash)) return false;
  return bcrypt.compare(password, storedHash);
}

export function getStoredPasswordHash(user: UserDocument): string | undefined {
  const storedHash = user[getPasswordHashField(user)];
  return typeof storedHash === "string" ? storedHash : undefined;
}

export function getPasswordHashField(
  user: UserDocument,
): "hashed_password" | "hashedPassword" | "password_hash" | "passwordHash" | "password" {
  const fields = [
    "hashed_password",
    "hashedPassword",
    "password_hash",
    "passwordHash",
    "password",
  ] as const;
  return fields.find((field) => typeof user[field] === "string") ?? "passwordHash";
}

export function createAccessToken(userId: string): string {
  return jwt.sign({}, getJwtSecret(), {
    algorithm: "HS256",
    subject: userId,
    expiresIn: config.accessTokenExpireMinutes * 60,
  });
}

export async function requireUser(
  request: Request,
  response: Response,
  next: NextFunction,
): Promise<void> {
  const authorization = request.header("authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    response.status(401).json({ detail: "Not authenticated" });
    return;
  }

  let userId: string | undefined;
  try {
    const payload = jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] });
    if (typeof payload !== "string") {
      userId = (payload as JwtPayload).sub;
    }
  } catch {
    response.status(401).json({ detail: "Could not validate credentials" });
    return;
  }

  if (!userId) {
    response.status(401).json({ detail: "Could not validate credentials" });
    return;
  }

  const possibleIds: Array<ObjectId | string> = [userId];
  if (ObjectId.isValid(userId)) {
    possibleIds.push(new ObjectId(userId));
  }
  const user = await getDatabase()
    .collection<UserDocument>("users")
    .findOne({ _id: { $in: possibleIds } });
  if (!user) {
    response.status(401).json({ detail: "Could not validate credentials" });
    return;
  }

  request.authenticatedUser = user;
  next();
}
