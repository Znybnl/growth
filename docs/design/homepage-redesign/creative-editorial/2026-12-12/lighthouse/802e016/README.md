# Lighthouse evidence — candidate `802e016`

This evidence pack records the local Windows comparison referenced by `../LOT-A-REPORT.md`.

- `summary.md` and `summary.json`: medians and ranges for each series, target and profile.
- `measurements.csv` and `measurements.json`: the 39 individual measurement rows.
- `runner-and-protocol.json`: exact source SHAs, tool versions, runner details, cache/build/browser isolation, request blocking, ordering and consent probes.
- `lighthouse-reports-and-traces-802e016.zip`: all 138 raw Lighthouse report/trace files from those runs.

The main series has five first-visit runs per target and profile: three targets × two profiles × five runs = 30 audits. A distinct rejected-consent diagnostic has three mobile runs per target = 9 audits. The diagnostics are not blended into the main first-visit scores. All reports belong to candidate application code SHA `802e0163121e6d2decbd3579ce9a00f030011296`.

The run completed on a local Windows 11 x64 machine with Node 22.23.5, Chrome for Testing 152.0.7977.82 and Lighthouse 13.4.1. It is not a GitHub Actions Ubuntu run. The workflow attempts for this SHA failed before jobs were created, so no remote CI artifact is claimed. High variation in local mobile and desktop runs is documented in the report and limits the strength of the performance conclusion.

Reproduction entry point: `scripts/da14/run-lighthouse-comparison.mjs`, with the Windows CLI/process cleanup support in `scripts/da14/lighthouse-cli.mjs` and `scripts/da14/verify-chrome-startup.mjs`. Each source checkout uses its own empty npm cache and fresh `.next` build; each browser audit uses an isolated profile. No builds, tests or captures overlapped the measurement series.
