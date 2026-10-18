const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

if (!process.env.API_URL) {
  process.env.API_URL = 'http://localhost:4000';
}

// Cargar pool de tokens de múltiples usuarios si existen
let userTokens = [];
const tokensPath = path.resolve(__dirname, '.user_tokens.json');
try {
  if (fs.existsSync(tokensPath)) {
    userTokens = JSON.parse(fs.readFileSync(tokensPath, 'utf-8'));
    console.log(`[artillery-processor] Cargados ${userTokens.length} usuarios concurrentes para rotación.`);
  }
} catch {
  // Fallback a variable AUTH_TOKEN
}

function rotateUserToken(requestParams, context, ee, next) {
  requestParams.headers = requestParams.headers || {};
  if (userTokens.length > 0) {
    const user = userTokens[Math.floor(Math.random() * userTokens.length)];
    requestParams.headers['authorization'] = `Bearer ${user.token}`;
  } else if (process.env.AUTH_TOKEN) {
    requestParams.headers['authorization'] = `Bearer ${process.env.AUTH_TOKEN}`;
  }
  return next();
}

function generateStripeSignature(requestParams, context, ee, next) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_nakama_test_secret_1234567890';
  const timestamp = Math.floor(Date.now() / 1000);
  const eventId = `evt_art_${Date.now()}_${Math.floor(Math.random() * 10000000)}`;

  let targetUserId = '5a84a368-0cbd-4d71-92b0-68badeec6034';
  if (userTokens.length > 0) {
    const randomUser = userTokens[Math.floor(Math.random() * userTokens.length)];
    if (randomUser.id) targetUserId = randomUser.id;
  }

  const payload = {
    id: eventId,
    object: 'event',
    api_version: '2023-10-16',
    created: timestamp,
    type: 'checkout.session.completed',
    data: {
      object: {
        id: `cs_${Date.now()}_${Math.floor(Math.random() * 10000000)}`,
        object: 'checkout.session',
        client_reference_id: targetUserId,
        customer: `cus_${targetUserId.slice(0, 8)}`,
        subscription: `sub_art_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      },
    },
  };

  const rawBody = JSON.stringify(payload);
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`, 'utf8')
    .digest('hex');

  requestParams.body = rawBody;
  requestParams.headers = requestParams.headers || {};
  requestParams.headers['content-type'] = 'application/json';
  requestParams.headers['stripe-signature'] = `t=${timestamp},v1=${signature}`;
  if (process.env.LOAD_TEST_SECRET) {
    requestParams.headers['x-load-test-secret'] = process.env.LOAD_TEST_SECRET;
  }
  return next();
}

module.exports = {
  rotateUserToken,
  generateStripeSignature,
};
