import { Db, MongoClient } from "mongodb";

import { config } from "./config";

const client = new MongoClient(config.mongoUri);
let database: Db | undefined;

export async function connectToDatabase(): Promise<Db> {
  if (database) return database;

  await client.connect();
  database = client.db(config.mongoDatabase);

  return database;
}

export function getDatabase(): Db {
  if (!database) {
    throw new Error("MongoDB has not been connected");
  }
  return database;
}

export function getMongoClient(): MongoClient {
  return client;
}

export async function closeDatabase(): Promise<void> {
  await client.close();
  database = undefined;
}
