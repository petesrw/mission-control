const WebSocket = require('ws');
const url = process.env.OPENCLAW_GATEWAY_URL;
const token = process.env.OPENCLAW_GATEWAY_TOKEN;

if (!url || !token) {
  throw new Error('OPENCLAW_GATEWAY_URL and OPENCLAW_GATEWAY_TOKEN must be set in environment');
}

function sendRequest(payload) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url, { headers: { Authorization: `Bearer ${token}` } });
    ws.on('open', () => {
      ws.send(JSON.stringify(payload));
    });
    ws.on('message', (msg) => {
      try {
        const data = JSON.parse(msg.toString());
        resolve(data);
      } catch (err) {
        resolve(msg.toString());
      } finally {
        ws.close();
      }
    });
    ws.on('error', (err) => reject(err));
  });
}

module.exports = { sendRequest };
