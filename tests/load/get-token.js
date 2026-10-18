const { createClient } = require('../../api/node_modules/@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

async function getJwtToken() {
  const envPath = path.resolve(__dirname, '../../api/.env');
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const env = {};
  envContent.split('\n').forEach((line) => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      let value = match[2] || '';
      value = value.trim().replace(/^['"]|['"]$/g, '');
      env[match[1]] = value;
    }
  });

  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
  const email = 'loadtest_runner@nakama.app';
  const password = 'LoadTestPassword123!';

  const loginRes = await supabase.auth.signInWithPassword({ email, password });
  if (loginRes.error) {
    throw new Error(`Login error: ${loginRes.error.message}`);
  }

  const token = loginRes.data.session.access_token;
  fs.writeFileSync(path.resolve(__dirname, '.jwt_token'), token);
  console.log('✅ Acquired valid Supabase JWT for:', loginRes.data.user.email);
  return token;
}

if (require.main === module) {
  getJwtToken()
    .then((token) => {
      console.log('TOKEN_START:' + token + ':TOKEN_END');
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { getJwtToken };
