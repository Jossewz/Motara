import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

declare global {
  var __comparabikeSql: ReturnType<typeof postgres> | undefined;
}

function getSqlClient() {
  if (!connectionString) {
    throw new Error("DATABASE_URL no está configurada en el entorno.");
  }
  if (!globalThis.__comparabikeSql) {
    globalThis.__comparabikeSql = postgres(connectionString, {
      max: 5,
      prepare: false, // Necesario para connection poolers serverless (PgBouncer / Neon)
    });
  }
  return globalThis.__comparabikeSql;
}

export function getDb() {
  return drizzle(getSqlClient(), { schema });
}
