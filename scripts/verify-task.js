const { execSync } = require('child_process');
const fs = require('fs');

function runCommand(cmd, cwd) {
  try {
    return execSync(cmd, { cwd, stdio: 'pipe' }).toString();
  } catch (err) {
    throw new Error(err.stdout ? err.stdout.toString() : err.message);
  }
}

async function verify(options) {
  // options: { workdir, checks: ['build','test','http'], previewUrl }
  const results = {};
  if (options.checks.includes('build')) {
    try {
      runCommand('npm run build', options.workdir);
      results.build = { ok: true };
    } catch (err) {
      results.build = { ok: false, error: err.message };
    }
  }
  if (options.checks.includes('test')) {
    try {
      runCommand('npm test --silent', options.workdir);
      results.test = { ok: true };
    } catch (err) {
      results.test = { ok: false, error: err.message };
    }
  }
  if (options.checks.includes('http') && options.previewUrl) {
    try {
      const res = execSync(`curl -fsS -o /dev/null -w "%{http_code}" ${options.previewUrl}`);
      results.http = { ok: res.toString().trim() === '200', status: res.toString().trim() };
    } catch (err) {
      results.http = { ok: false, error: err.message };
    }
  }
  return results;
}

module.exports = { verify };
