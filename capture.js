// app/api/paypal/capture.js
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
  const { orderID, tenant_slug } = req.body;
  try {
    const token = await getAccessToken();
    const cap = await fetch(`${PAYPAL_BASE}/v2/checkout/orders/${orderID}/capture`, {
      method:'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    });
    const json = await cap.json();
    // mark order completed
    await query('UPDATE orders SET status=$1 WHERE provider_order_id=$2', ['completed', orderID]);
    res.json(json);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
}
