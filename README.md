Mission Control

Quick start

1) Install
- cd C:\Users\PETESRW\clawd\mission-control
- npm install --no-audit --no-fund
- npx playwright install

2) Migrate & Seed
- npm run db:migrate
- npm run db:seed

3) Dev
- npm run dev (http://localhost:3000)

Agent auto-assign
- scripts/agent-mc-bot.js polls the DB every 15s and assigns unassigned tasks to agent 'mc-bot'
- Run with pm2: npx pm2 start scripts/agent-mc-bot.js --name mc-bot

See USAGE_FULL.md for a complete guide (Thai).