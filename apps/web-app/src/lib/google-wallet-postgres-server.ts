import "server-only";
import { X509Certificate } from "node:crypto";
import { Pool } from "pg";

let pool: Pool | undefined;
/** Separate validator login: configure only on the server after approval. */
export function googleWalletValidatorPool(): Pool {
  if (process.env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED !== "true") throw new Error("Wallet unavailable");
  const url = process.env.OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL;
  if (!url) throw new Error("Wallet unavailable");
  if (pool) return pool;

  let connectionUrl: URL;
  let ca: string | undefined;
  try {
    connectionUrl = new URL(url);
    if (!["postgres:", "postgresql:"].includes(connectionUrl.protocol) || !connectionUrl.hostname) throw new Error();
    const pem = process.env.OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_CA_PEM;
    if (pem !== undefined) {
      const certificate = new X509Certificate(pem.trim());
      if (!certificate.ca) throw new Error();
      ca = certificate.toString();
    }
  } catch {
    throw new Error("Wallet unavailable");
  }

  // node-postgres replaces the SSL options when the URL contains TLS parameters.
  for (const parameter of ["ssl", "sslmode", "sslcert", "sslkey", "sslrootcert", "uselibpqcompat"]) {
    connectionUrl.searchParams.delete(parameter);
  }
  pool = new Pool({
    connectionString: connectionUrl.toString(),
    ssl: { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
    max: 3,
    connectionTimeoutMillis: 5000,
    statement_timeout: 5000,
    idle_in_transaction_session_timeout: 10000,
    idleTimeoutMillis: 10000,
  });
  return pool;
}
