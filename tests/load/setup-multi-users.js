const fs = require('fs');
const path = require('path');
const { createClient } = require('../../api/node_modules/@supabase/supabase-js');
const { PrismaClient } = require('../../api/node_modules/@prisma/client');

const envPath = path.resolve(__dirname, '../../api/.env');
const env = {};
fs.readFileSync(envPath, 'utf-8').split('\n').forEach((l) => {
  const m = l.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (m) env[m[1]] = (m[2] || '').trim().replace(/^['"]|['"]$/g, '');
});

const prisma = new PrismaClient({ datasources: { db: { url: env.DIRECT_URL || env.DATABASE_URL } } });
const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
const password = 'LoadTestPassword123!';

const userConfigs = [
  { email: 'loadtest_runner@nakama.app', username: 'load_runner', display: 'Load Runner 1' },
  { email: 'loadtest_runner_2@nakama.app', username: 'load_runner_2', display: 'Load Runner 2' },
  { email: 'loadtest_runner_3@nakama.app', username: 'load_runner_3', display: 'Load Runner 3' },
  { email: 'loadtest_runner_4@nakama.app', username: 'load_runner_4', display: 'Load Runner 4' },
  { email: 'loadtest_runner_5@nakama.app', username: 'load_runner_5', display: 'Load Runner 5' },
];

async function main() {
  const tokens = [];

  for (const cfg of userConfigs) {
    let authUser = null;
    let login = await supabase.auth.signInWithPassword({ email: cfg.email, password });

    if (login.error) {
      console.log(`User ${cfg.email} needs creation: ${login.error.message}`);
      const sign = await supabase.auth.signUp({ email: cfg.email, password });
      if (sign.data?.user) {
        authUser = sign.data.user;
        // Confirm email in auth.users
        await prisma.$executeRawUnsafe(
          `UPDATE auth.users SET email_confirmed_at = NOW() WHERE email = $1`,
          cfg.email
        );
        login = await supabase.auth.signInWithPassword({ email: cfg.email, password });
      }
    } else {
      authUser = login.data.user;
    }

    if (login.data?.session?.access_token && authUser) {
      // Ensure user exists in social.usuarios
      await prisma.usuario.upsert({
        where: { id: authUser.id },
        create: {
          id: authUser.id,
          email: cfg.email,
          username: cfg.username,
          nombreDisplay: cfg.display,
        },
        update: {},
      });

      tokens.push({
        id: authUser.id,
        email: cfg.email,
        token: login.data.session.access_token,
      });
      console.log(`✅ Token obtained for ${cfg.email} (ID: ${authUser.id})`);
    } else {
      console.error(`❌ Failed to get token for ${cfg.email}:`, login.error);
    }
  }

  fs.writeFileSync(
    path.resolve(__dirname, '.user_tokens.json'),
    JSON.stringify(tokens, null, 2),
    'utf-8'
  );
  console.log(`🎉 Saved ${tokens.length} distinct user tokens to .user_tokens.json`);
}

main().finally(() => prisma.$disconnect());
