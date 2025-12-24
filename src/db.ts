import { Db, MongoClient } from "mongodb";

let client: MongoClient | null = null;

let db: Db | null = null;

export async function getDb(): Promise<Db> {
  if (db) return db;

  const uri = process.env.MONGODB_URI!;
  const dbName = process.env.DB_NAME || "admin";

  console.log("Connecting to MongoDB...");
  client = new MongoClient(uri);
  await client.connect();
  db = client.db(dbName);
  console.log(`✓ Connected to MongoDB database: ${dbName}`);

  return db;
}
