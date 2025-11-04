// app/api/admin/verify-proof.js
import { query } from '../../../lib/db';
import formidable from 'formidable';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const form = new formidable.IncomingForm();
  form.parse(req, async (err, fields) => {
    if (err) return res.status(500).end();
    const proof_id = fields.proof_id;
    const action = fields.action;
    if (!proof_id) return res.status(400).end();

    if (action === 'verify') {
      // set proof verified and mark order completed
      await query('UPDATE upi_proofs SET verified=true WHERE id=$1', [proof_id]);
      // fetch order_id
      const r = await query('SELECT order_id FROM upi_proofs WHERE id=$1', [proof_id]);
      const orderId = r.rows[0].order_id;
      await query('UPDATE orders SET status=$1 WHERE id=$2', ['completed', orderId]);
    } else {
      await query('DELETE FROM upi_proofs WHERE id=$1', [proof_id]);
      await query('UPDATE orders SET status=$1 WHERE id=$2', ['rejected', orderId]);
    }
    res.writeHead(302, { Location: '/admin' });
    res.end();
  });
}
