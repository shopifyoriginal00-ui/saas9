// app/api/paypal/create-order.js
import fetch from 'node-fetch';
import { query } from '../../../lib/db';

const PAYPAL_BASE = process.env.PAYPAL_MODE === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

async function getAccessToken() {
  const res = await fetch(`${PAYPAL_BASE}/v1/oauth2/token`, {
    method:'POST',
    headers: {
      'Authorization': 'Basic ' + Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_SECRET}`).toString('base64'),
      'Content-Type':'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });
  const j = await res.json();
  return j.access_token;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { amount = 9, tenant_slug } = req.body;
  try {
    const token = await getAccessToken();
    const create = await fetch(`${PAYPAL_BASE}/v2/checkout/orders`, {
      method:'POST',
      headers:{ Authorization: `Bearer ${token}`, 'Content-Type':'application/json' },
      body: JSON.stringify({ intent: 'CAPTURE', purchase_units: [{ amount: { currency_code: 'USD', value: String(amount) } }] })
    });
    const order = await create.json();
    // save pending
    await query('INSERT INTO orders (tenant_id, provider, provider_order_id, amount, currency, status) VALUES ((SELECT id FROM tenants WHERE slug=$1), $2, $3, $4, $5, $6)', [tenant_slug, 'paypal', order.id, amount, 'USD', 'created']);
    res.json(order);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
}
