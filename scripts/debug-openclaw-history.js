
const Database = require('better-sqlite3');
const { WebSocket } = require('ws');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// 1. Setup Env & DB
const envPath = path.join(__dirname, '../.env.local');
const envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const env = {};
envContent.split(/\r?\n/).forEach(line => {
  line = line.trim();
  if (!line || line.startsWith('#')) return;
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    const key = match[1].trim();
    let val = match[2].trim();
    if (val.includes(' #')) val = val.split(' #')[0].trim();
    env[key] = val;
  }
});

const DB_PATH = env.DATABASE_PATH || 'mission-control.db';
const GATEWAY_URL = env.OPENCLAW_GATEWAY_URL || 'ws://127.0.0.1:18789';
const GATEWAY_TOKEN = env.OPENCLAW_GATEWAY_TOKEN;

const db = new Database(DB_PATH);
const taskId = 'cd7373ad-2f47-4fd0-b85c-45a073dda0f7';

// 2. Get Session from DB
const session = db.prepare(`
    SELECT * FROM openclaw_sessions 
    WHERE task_id = ? 
    ORDER BY created_at DESC LIMIT 1
`).get(taskId);

console.log('DB Session Record:', session);

if (!session) {
    console.error('No session found in DB for task!');
    process.exit(1);
}

const sessionKey = session.openclaw_session_id;

// 3. Connect to OpenClaw and fetch history
async function fetchHistory() {
    console.log(`Connecting to ${GATEWAY_URL}...`);
    const ws = new WebSocket(GATEWAY_URL, {
        headers: { 'Authorization': `Bearer ${GATEWAY_TOKEN}` }
    });

    await new Promise((resolve, reject) => {
        ws.on('open', resolve);
        ws.on('error', reject);
    });
    console.log('Connected.');

    ws.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        console.log('Received:', JSON.stringify(msg, null, 2));
        
        if (msg.event === 'connect.challenge') {
            const { nonce, ts } = msg.payload;
            const payload = JSON.stringify({ nonce, ts });
            const signature = crypto.createHmac('sha256', GATEWAY_TOKEN).update(payload).digest('hex');
            
            const response = {
                type: 'event',
                event: 'connect.response',
                payload: { nonce, ts, sign: signature }
            };
            ws.send(JSON.stringify(response));

            // Request history after auth
            setTimeout(() => {
                console.log(`Fetching history for sessionKey: ${sessionKey}`);
                ws.send(JSON.stringify({ 
                    id: 1, 
                    method: 'chat.history', 
                    params: { sessionKey: sessionKey, limit: 100 } 
                }));
            }, 1000);
        } else if (msg.id === 1) {
            console.log('History Response Result:');
            // Log the full structure to see what we are getting
            console.log(JSON.stringify(msg.result, null, 2));
            process.exit(0);
        } else {
            // console.log('Msg:', msg.event || msg);
        }
    });
}

fetchHistory().catch(err => {
    console.error(err);
    process.exit(1);
});
