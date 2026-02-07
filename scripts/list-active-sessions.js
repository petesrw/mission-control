
const fs = require('fs');
const { WebSocket } = require('ws');
const path = require('path');
const crypto = require('crypto');

// Simple env parser
const envPath = path.join(__dirname, '../.env.local');
const envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const env = {};
envContent.split(/\r?\n/).forEach(line => {
  line = line.trim();
  if (!line || line.startsWith('#')) return; // Skip comments and empty lines
  
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    const key = match[1].trim();
    let val = match[2].trim();
    // Remove inline comments
    if (val.includes(' #')) {
        val = val.split(' #')[0].trim();
    }
    env[key] = val;
  }
});

const GATEWAY_URL = env.OPENCLAW_GATEWAY_URL || 'ws://127.0.0.1:18789';
const GATEWAY_TOKEN = env.OPENCLAW_GATEWAY_TOKEN;

if (!GATEWAY_TOKEN) {
    console.error('Error: OPENCLAW_GATEWAY_TOKEN not found in .env.local');
    console.log('Available keys:', Object.keys(env));
    process.exit(1);
}

async function main() {
  console.log('Connecting to OpenClaw Gateway:', GATEWAY_URL);

  const ws = new WebSocket(GATEWAY_URL, {
    headers: {
      'Authorization': `Bearer ${GATEWAY_TOKEN}`
    }
  });

  await new Promise((resolve, reject) => {
    ws.on('open', resolve);
    ws.on('error', reject);
  });

  console.log('Connected. Waiting for challenge...');

  ws.on('message', (data) => {
    const msg = JSON.parse(data.toString());
    
    // Handle Challenge
    if (msg.event === 'connect.challenge') {
        const { nonce, ts } = msg.payload;
        console.log('Received challenge, responding...');
        
        // Simple HMAC signature for challenge response
        // Note: The OpenClaw client implementation might differ, but let's try standard HMAC
        // In client.ts it uses:
        // const payload = JSON.stringify({ nonce, ts });
        // const signature = crypto.createHmac('sha256', this.token).update(payload).digest('hex');
    
        const payload = JSON.stringify({ nonce, ts });
        const signature = crypto.createHmac('sha256', GATEWAY_TOKEN).update(payload).digest('hex');
        
        const response = {
            type: 'event',
            event: 'connect.response',
            payload: {
                nonce,
                ts,
                sign: signature
            }
        };
        console.log('Sending challenge response:', JSON.stringify(response));
            ws.send(JSON.stringify(response));
            
            // After sending response, wait a bit and then query
            setTimeout(() => {
                console.log('Sending session.list request...');
                ws.send(JSON.stringify({ id: 1, method: 'session.list' }));
            }, 2000);
    } else {
        console.log('Received:', JSON.stringify(msg, null, 2).substring(0, 500)); 
    }
  });

  // Wait 15 seconds total
  await new Promise(resolve => setTimeout(resolve, 15000));
  console.log('Done.');
  ws.close();
}

main().catch(console.error);
