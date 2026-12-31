import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const cwd = fileURLToPath(new URL("../", import.meta.url));
const port = 3126;
const origin = `http://127.0.0.1:${port}`;
const next = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  cwd,
  env: { ...process.env, NODE_ENV: "production" },
  stdio: "inherit",
});

try {
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (next.exitCode !== null) throw new Error("The production server exited before the header check.");
    const response = await fetch(`${origin}/connexion`).catch(() => null);
    if (response?.ok) { await response.body?.cancel(); ready = true; break; }
    await response?.body?.cancel();
    await delay(200);
  }
  assert.ok(ready, "Production server must respond");
  for (const [pathname, policy] of [
    ["/caisse/fidelite", "camera=(self)"],
    ["/caisse", "camera=()"],
    ["/connexion", "camera=()"],
    ["/loyalty", "camera=()"],
    ["/api/loyalty/checkout", "camera=()"],
    ["/dev/loyalty-checkout", "camera=()"],
  ]) {
    const response = await fetch(origin + pathname, { redirect: "manual", headers: { "x-okado-camera-fixture": "true" } });
    assert.equal(response.headers.get("permissions-policy"), `${policy}, microphone=(), geolocation=(), payment=()`, pathname);
    assert.equal(response.headers.get("x-frame-options"), "DENY", pathname);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff", pathname);
    if (pathname === "/caisse/fidelite") {
      assert.equal(response.status, 307);
      assert.equal(response.headers.get("location"), "/connexion");
    }
    await response.body?.cancel();
    console.log(`${pathname}: ${policy}`);
  }
} finally {
  next.kill();
}
