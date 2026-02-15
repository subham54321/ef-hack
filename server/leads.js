const express = require('express');
const fs = require('fs');
const path = require('path');

const LEADS_FILE = path.join(__dirname, '..', 'data', 'leads.json');

function ensureDataDir() {
  const dir = path.dirname(LEADS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(LEADS_FILE)) fs.writeFileSync(LEADS_FILE, '[]');
}

function readLeads() {
  ensureDataDir();
  return JSON.parse(fs.readFileSync(LEADS_FILE, 'utf8'));
}

function writeLeads(leads) {
  ensureDataDir();
  fs.writeFileSync(LEADS_FILE, JSON.stringify(leads, null, 2));
}

const router = express.Router();

router.get('/', (req, res) => {
  const leads = readLeads();
  res.json(leads);
});

router.post('/', (req, res) => {
  const lead = req.body;
  if (!lead.phone) {
    return res.status(400).json({ error: 'phone required' });
  }
  const leads = readLeads();
  lead.id = Date.now().toString();
  lead.createdAt = new Date().toISOString();
  leads.unshift(lead);
  writeLeads(leads);
  res.status(201).json(lead);
});

module.exports = { leadsRouter: router };
