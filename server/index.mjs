import express from 'express';
import { MongoClient } from 'mongodb';

const app = express();
app.use(express.json());
let database = null;
if (process.env.MONGODB_URI) {
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  database = client.db(process.env.MONGODB_DATABASE || 'visa_crm');
}
app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: database ? 'connected' : 'not configured' }));
app.listen(Number(process.env.PORT || 3001), '127.0.0.1', () => console.log('CRM API listening'));
