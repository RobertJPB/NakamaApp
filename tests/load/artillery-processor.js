const crypto = require('crypto');

if (!process.env.API_URL) {
  process.env.API_URL = 'http://localhost:4000';
}

function generateStripeSignature(requestParams, context, ee, next) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_nakama_test_secret_1234567890';
  const timestamp = Math.floor(Date.now() / 1000);
  const eventId = `evt_art_${Date.now()}_${Math.floor(Math.random() * 10000000)}`;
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
        client_reference_id: '5a84a368-0cbd-4d71-92b0-68badeec6034',
        customer: 'cus_artillery_loadtest',
        subscription: `sub_artillery_${Date.now()}`,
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
  generateStripeSignature,
};
