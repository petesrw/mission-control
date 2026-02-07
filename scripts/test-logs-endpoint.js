
const taskId = 'cd7373ad-2f47-4fd0-b85c-45a073dda0f7'; // From the repair output
const url = `http://localhost:3002/api/tasks/${taskId}/logs`;

async function main() {
  console.log('Fetching logs from:', url);
  try {
    const res = await fetch(url);
    if (res.ok) {
      const logs = await res.json();
      console.log(`Success! Received ${logs.length} log entries.`);
      if (logs.length > 0) {
        console.log('Sample log:', JSON.stringify(logs[0], null, 2));
      } else {
        console.log('Logs are empty. OpenClaw might not have said anything yet.');
      }
    } else {
      console.error('Failed:', res.status, await res.text());
    }
  } catch (err) {
    console.error('Error:', err.message);
  }
}

main();
