import { chromium } from "@playwright/test";

const args = new Map();
const switchFlags = new Set(["--seed"]);
for (let index = 2; index < process.argv.length; index += 1) {
  if (process.argv[index].startsWith("--")) {
    const flag = process.argv[index];
    if (switchFlags.has(flag)) args.set(flag, true);
    else {
      args.set(flag, process.argv[index + 1]);
      index += 1;
    }
  }
}

const port = Number(args.get("--port"));
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("A valid debugging port is required.");

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
try {
  const context = browser.contexts()[0];
  if (!context) throw new Error("The Lighthouse Chrome profile is not available.");
  const page = context.pages()[0] ?? await context.newPage();

  if (args.has("--seed")) {
    const shareUrl = args.get("--share-url");
    const previewUrl = args.get("--preview-url");
    if (!shareUrl || !previewUrl) throw new Error("Seed requires a share URL and a direct preview URL.");
    await page.goto(shareUrl, { waitUntil: "load", timeout: 60_000 });
    let response = await page.goto(previewUrl, { waitUntil: "load", timeout: 60_000 });
    let state = await page.evaluate(() => ({
      redirects: performance.getEntriesByType("navigation")[0]?.redirectCount ?? -1,
      hasSiteHeader: document.querySelector("header.sticky, [data-site-header], .site-header") !== null,
      title: document.title,
      pathname: location.pathname,
      bodyStart: document.body?.innerText.slice(0, 120) ?? "",
    }));
    if (!response || response.status() !== 200 || state.redirects !== 0 || !state.hasSiteHeader) {
      // The first direct navigation can complete the Vercel share-cookie handoff.
      response = await page.goto(previewUrl, { waitUntil: "load", timeout: 60_000 });
      state = await page.evaluate(() => ({
        redirects: performance.getEntriesByType("navigation")[0]?.redirectCount ?? -1,
        hasSiteHeader: document.querySelector("header.sticky, [data-site-header], .site-header") !== null,
        title: document.title,
        pathname: location.pathname,
        bodyStart: document.body?.innerText.slice(0, 120) ?? "",
      }));
    }
    if (!response || response.status() !== 200 || state.redirects !== 0 || !state.hasSiteHeader) {
      throw new Error(`Deployment access was not established: status=${response?.status()}, redirects=${state.redirects}, app-header=${state.hasSiteHeader}, title=${state.title}, path=${state.pathname}, body=${JSON.stringify(state.bodyStart)}.`);
    }
    console.log("Preview share access established; direct preview navigation has no redirect.");
  }

  const origin = args.get("--clear-origin");
  if (origin) {
    const pageSession = await context.newCDPSession(page);
    try {
      await pageSession.send("Network.clearBrowserCache");
      await pageSession.send("Storage.clearDataForOrigin", {
        origin,
        storageTypes: "local_storage,session_storage,indexeddb,websql,service_workers,cache_storage",
      });
      console.log(`Cleared browser cache and web storage for ${origin}.`);
    } finally {
      await pageSession.detach();
    }
  }
} finally {
  // connectOverCDP disconnects this client; it leaves the profile Chrome alive for Lighthouse.
  await browser.close();
}
