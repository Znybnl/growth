import { initializeSecondaryWitness } from '../src/lib/crm-history-witness-config.mjs';

// Explicit local provisioning command. Never prints connection strings or keys.
try {
  await initializeSecondaryWitness({env:process.env});
  process.stdout.write('Secondary erasure witness initialized.\n');
} catch {
  process.stderr.write('Secondary erasure witness initialization failed; no secrets are printed.\n');
  process.exitCode = 1;
}
