Mission Control — Automated Task Pipeline

Overview
--------
This pipeline creates a task in the local Mission Control DB, dispatches it to OpenClaw, waits for execution, runs verification checks, and marks the task done if checks pass.

Files added
-----------
- scripts/openclaw-dispatch.js  — simple WebSocket helper to send payloads to OpenClaw gateway (uses OPENCLAW_GATEWAY_URL and OPENCLAW_GATEWAY_TOKEN from env)
- scripts/create-and-run-task.js — CLI to create a task, assign to Developer, dispatch to OpenClaw, run verification, update DB
- scripts/verify-task.js — verification helper (build, test, HTTP checks)

Usage
-----
1. Ensure environment variables are set (or .env.local contains OPENCLAW_GATEWAY_URL and OPENCLAW_GATEWAY_TOKEN)
2. Create and run a demo task:
   node scripts/create-and-run-task.js "Title" "Description"

Notes & Safety
--------------
- By default the agent will not push to production. The OpenClaw agent payload is advisory; the agent should create artifacts/PRs for human review.
- Any action that may affect production should require manual approval before execution.

Customization
-------------
- Adjust success checks in scripts/create-and-run-task.js (preset: build, test, http)
- Modify timeout/retry behavior as needed

Next steps
----------
- Wire OpenClaw message format to match your gateway's expected payloads. The current payload is a placeholder; adapt sendRequest payload accordingly.
- Add webhook endpoint or scheduled runner for remote triggers
