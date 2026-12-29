import "server-only";
import { Pool } from "pg";

let pool: Pool | undefined;
/** Separate validator login: configure only on the server after approval. */
export function googleWalletValidatorPool(): Pool {
 if (process.env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED !== "true") throw new Error("Wallet unavailable");
 const url=process.env.OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL;
 if (!url) throw new Error("Wallet unavailable");
 if (!pool) pool=new Pool({connectionString:url,ssl:{rejectUnauthorized:true},max:3,connectionTimeoutMillis:5000,statement_timeout:5000,idle_in_transaction_session_timeout:10000,idleTimeoutMillis:10000});
 return pool;
}
