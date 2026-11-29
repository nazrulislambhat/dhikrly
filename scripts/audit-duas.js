#!/usr/bin/env node

const fs = require('fs');
const https = require('https');
const path = require('path');

// Auto-load .env.local if present
try {
  const envPath = path.resolve(__dirname, '../.env.local');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const match = line.match(/^\s*([\w_]+)\s*=\s*(.*)?\s*$/);
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '').trim();
      }
    }
  }
} catch (e) {}

const QAF_API_KEY = process.env.QAF_API_KEY || '';
const API_BASE = 'https://api.qaf.ai/v1';

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const url = new URL(API_BASE + path);
    const options = {
      hostname: url.hostname,
      port: 443,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${QAF_API_KEY}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
      },
    };

    const req = https.request(options, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => { responseBody += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(responseBody));
        } catch (e) {
          reject(new Error(`Failed to parse Qaf response: ${responseBody}`));
        }
      });
    });

    req.on('error', (err) => reject(err));
    req.write(data);
    req.end();
  });
}

function cleanArabic(text) {
  return text
    .replace(/[ًٌٍَُِّْـ]/g, '')
    .replace(/[،.؛:؟!«»"']/g, '')
    .trim();
}

async function searchQaf(query, limit = 2) {
  try {
    const res = await post('/search', { query, limit });
    return res.results || [];
  } catch (err) {
    console.error(`Search error for "${query}":`, err.message);
    return [];
  }
}

async function auditDuas() {
  console.log('Auditing data/duas.json...');
  const duas = JSON.parse(fs.readFileSync('data/duas.json', 'utf8'));
  console.log(`Found ${duas.length} items in data/duas.json`);

  const results = [];

  for (const dua of duas) {
    const words = cleanArabic(dua.ar).split(/\s+/).slice(0, 6).join(' ');
    const query = `${dua.titleAr ? cleanArabic(dua.titleAr) : ''} ${words}`.trim();
    console.log(`\n[Auditing Dua] ${dua.id}: "${dua.title}"`);

    const matches = await searchQaf(query, 2);
    if (matches.length > 0) {
      const top = matches[0];
      const book = top.book?.titleArabic || top.book?.title;
      const author = top.author?.nameArabic || top.author?.name;
      const volPage = top.pages?.[0] ? `Vol. ${top.pages[0].vol}, p. ${top.pages[0].page}` : '';
      console.log(`-> Matched in Qaf: "${book}" by ${author} (${volPage})`);

      results.push({
        id: dua.id,
        title: dua.title,
        matched: true,
        book,
        author,
        volPage,
        turathUrl: top.turathUrl,
        textExcerpt: top.text.slice(0, 150).replace(/\n/g, ' '),
      });
    } else {
      console.log('-> No match.');
      results.push({ id: dua.id, title: dua.title, matched: false });
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  fs.writeFileSync('scripts/duas-audit-output.json', JSON.stringify(results, null, 2));
  console.log('\nWrote duas audit output to scripts/duas-audit-output.json');
}

auditDuas().catch(console.error);
