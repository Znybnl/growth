import { readFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import pg from 'pg';
import { calculateErasureHead } from '../src/lib/crm-history-erasure-guard.mjs';
import { reconcileRestoredErasureJournal } from '../src/lib/crm-history-erasure-recovery.mjs';
import { createPostgresErasureJournal, historyTokenKeyId } from '../src/lib/crm-history-erasure-postgres.mjs';
import { createPostgresHistoryBridge } from '../src/lib/crm-history-bridge-postgres.mjs';
import { createHistoryFileWitness } from '../src/lib/crm-history-file-witness.mjs';
import { readCrmSourceRecoveryLease } from '../src/lib/crm-source-recovery-reader.mjs';

const commands = new Set(['simulate', 'materialize', 'qualify', 'erase-projection', 'audit', 'reconcile-projections', 'reconcile-journal', 'bootstrap-witness']);

async function main() {
  const [command = 'simulate', inputFile, ...extra] = process.argv.slice(2);
  if (!commands.has(command) || extra.length || (inputFile && !isAbsolute(inputFile))) throw new Error('Invalid operation');
  const input = inputFile ? JSON.parse(await readFile(inputFile, 'utf8')) : {};
  const { P103_DATABASE_URL, P103_WITNESS_DIRECTORY, P103_TOKEN_KEY_HEX, P103_INTEGRITY_KEY_HEX, P103_RECOVERY_READY } = process.env;
  const connection = new URL(P103_DATABASE_URL);
  const local = connection.hostname === '127.0.0.1';
  if (!['postgres:', 'postgresql:'].includes(connection.protocol) || connection.search || connection.hash ||
    !/^[a-f0-9]{64}$/.test(P103_TOKEN_KEY_HEX) || !/^[a-f0-9]{64}$/.test(P103_INTEGRITY_KEY_HEX) ||
    P103_TOKEN_KEY_HEX === P103_INTEGRITY_KEY_HEX || P103_RECOVERY_READY !== 'true') throw new Error('Invalid configuration');
  const tokenKey = Buffer.from(P103_TOKEN_KEY_HEX, 'hex');
  const integrityKey = Buffer.from(P103_INTEGRITY_KEY_HEX, 'hex');
  const tokenKeyId = historyTokenKeyId(tokenKey);
  const witness = createHistoryFileWitness({ directory: P103_WITNESS_DIRECTORY, integrityKey, tokenKeyId });
  const pool = new pg.Pool({ connectionString: connection.href, ssl: local ? false : { rejectUnauthorized: true },
    max: 1, connectionTimeoutMillis: 10000, application_name: 'okado-crm-history-operator', options: '-c role=service_role' });
  try {
    const journal = createPostgresErasureJournal({ query: pool.query.bind(pool) });
    if (command === 'bootstrap-witness') {
      // Never create revision zero against a database with existing events or projections.
      const current = await journal.read();
      const links = await pool.query('select exists(select 1 from public.crm_history_links_1038) as present');
      if (current.revision !== 0 || links.rows[0].present) throw new Error('Bootstrap unavailable');
      await witness.initializeEmpty({ ...calculateErasureHead({ journal: current, integrityKey }), tokenKeyId });
      return { state: 'witness_initialized' };
    }
    if (command === 'reconcile-journal') {
      const protectedHead = await witness.readHead();
      return reconcileRestoredErasureJournal({ primary: journal, archive: witness, protectedHead, integrityKey });
    }
    for (const field of ['actorId', 'workspaceId', 'locationId', 'scopeId']) {
      if (typeof input[field] !== 'string' || !input[field] || input[field].length > 512) throw new Error('Invalid operation context');
    }
    const bridge = createPostgresHistoryBridge({
      pool, witness, integrityKey, tokenKey, locked: false, readSourceLease: readCrmSourceRecoveryLease,
    });
    if (command === 'qualify') return bridge.qualify(input);
    if (command === 'erase-projection') return bridge.eraseProjection(input);
    if (command === 'audit' || command === 'reconcile-projections') {
      return bridge.reconcile({ ...input, removeErased: command === 'reconcile-projections' });
    }
    return bridge.process({ ...input, materialize: command === 'materialize' });
  } finally {
    await pool.end();
  }
}

try {
  const result = await main();
  console.log(JSON.stringify(result));
  if (result.state?.startsWith('hold_')) process.exitCode = 2;
} catch {
  // Driver diagnostics may contain connection settings or SQL parameter values.
  console.error('Opération CRM historique indisponible ou non confirmée.');
  process.exitCode = 1;
}
