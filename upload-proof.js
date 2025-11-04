// app/api/upi/upload-proof.js
import formidable from 'formidable';
import fs from 'fs';
import path from 'path';
import { query } from '../../../lib/db';

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const form = new formidable.IncomingForm({ multiples: false, uploadDir: './public/uploads', keepExtensions: true });
  form.parse(req, async (err, fields, files) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Upload error');
    }
    const tenant_slug = fields.tenant_slug;
    const file = files.proof;
    if (!file) return res.status(400).send('No file');
    const filename = path.basename(file.filepath);
    const storedPath = `/uploads/${filename}`;

    try {
      // create pending order
      const r = await query('INSERT INTO orders (tenant_id, provider, amount, currency, status) VALUES ((SELECT id FROM tenants WHERE slug=$1), $2, $3, $4, $5) RETURNING id', [tenant_slug, 'upi', 499, 'INR', 'pending']);
      const orderId = r.rows[0].id;
      await query('INSERT INTO upi_proofs (order_id, file_path) VALUES ($1, $2)', [orderId, storedPath]);
      // redirect back to tenant page with message
      res.writeHead(302, { Location: `/t/${tenant_slug}?msg=uploaded` });
      res.end();
    } catch (e) {
      console.error(e);
      res.status(500).send('Server error');
    }
  });
}
