const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { getJwtToken } = require('./get-token');

async function run() {
  let token = process.env.AUTH_TOKEN;
  if (!token) {
    try {
      token = await getJwtToken();
    } catch (err) {
      console.warn('⚠️ Could not fetch fresh JWT token:', err.message);
      const jwtPath = path.resolve(__dirname, '.jwt_token');
      if (fs.existsSync(jwtPath)) {
        token = fs.readFileSync(jwtPath, 'utf-8').trim();
      }
    }
  }

  const env = {
    ...process.env,
    API_URL: process.env.API_URL || 'http://localhost:4000',
    AUTH_TOKEN: token || '',
    STRIPE_WEBHOOK_SECRET:
      process.env.STRIPE_WEBHOOK_SECRET || 'whsec_nakama_test_secret_1234567890',
  };

  console.log('🚀 Running Artillery Load Test...');
  console.log('Target API_URL:', env.API_URL);
  console.log('Auth Token configured:', !!env.AUTH_TOKEN);

    const outputFile = process.env.OUTPUT_FILE || 'tests/load/artillery-report.json';
    const child = spawn(
      'npx',
      ['--yes', 'artillery', 'run', '--output', outputFile, 'tests/load/artillery.yml'],
    {
      cwd: path.resolve(__dirname, '../..'),
      env,
      stdio: 'inherit',
      shell: true,
    }
  );

  child.on('exit', (code) => {
    console.log(`Artillery finished with exit code ${code}`);
    process.exit(code || 0);
  });
}

run();

