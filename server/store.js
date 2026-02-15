const fs = require('fs');
const path = require('path');

const LEADS_FILE = path.join(__dirname, '..', 'data', 'leads.json');

function ensureDataDir() {
  const dir = path.dirname(LEADS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(LEADS_FILE)) fs.writeFileSync(LEADS_FILE, '[]');
}

function saveLead(lead) {
  return new Promise((resolve, reject) => {
    try {
      ensureDataDir();
      const leads = fs.existsSync(LEADS_FILE)
        ? JSON.parse(fs.readFileSync(LEADS_FILE, 'utf8'))
        : [];
      lead.id = Date.now().toString();
      lead.createdAt = new Date().toISOString();
      leads.unshift(lead);
      fs.writeFileSync(LEADS_FILE, JSON.stringify(leads, null, 2));
      resolve(lead);
    } catch (e) {
      reject(e);
    }
  });
}

module.exports = { saveLead };
