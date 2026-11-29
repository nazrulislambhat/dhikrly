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
          reject(new Error(`Failed to parse Qaf response (${res.statusCode}): ${responseBody}`));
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
    .replace(/[ًٌٍَُِّْـ]/g, '') // remove harakat
    .replace(/[،.؛:؟!«»"']/g, '') // remove punctuation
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

async function auditAdhkar() {
  console.log('Auditing lib/adhkarData.ts...');
  const adhkarCode = fs.readFileSync('lib/adhkarData.ts', 'utf8');

  // Regex to extract items
  const itemRegex = /{\s*id:\s*'([^']+)'[\s\S]*?category:\s*'([^']+)'[\s\S]*?title:\s*'([^']+)'[\s\S]*?titleAr:\s*'([^']+)'[\s\S]*?ar:\s*'([^']+)'[\s\S]*?source:\s*'([^']+)'/g;

  let match;
  const items = [];
  while ((match = itemRegex.exec(adhkarCode)) !== null) {
    items.push({
      id: match[1],
      category: match[2],
      title: match[3],
      titleAr: match[4],
      ar: match[5],
      source: match[6],
    });
  }

  console.log(`Found ${items.length} items in lib/adhkarData.ts`);

  const auditResults = [];

  for (const item of items) {
    // Generate clean search query from first 6 words of Arabic
    const words = cleanArabic(item.ar).split(/\s+/).slice(0, 6).join(' ');
    const query = `${item.titleAr.replace(/[ًٌٍَُِّْ]/g, '')} ${words}`;
    console.log(`\n[Auditing] ${item.id}: "${item.title}"`);
    console.log(`Query: ${query.slice(0, 50)}...`);

    const results = await searchQaf(query, 2);
    if (results.length > 0) {
      const top = results[0];
      const book = top.book?.titleArabic || top.book?.title;
      const author = top.author?.nameArabic || top.author?.name;
      const volPage = top.pages?.[0] ? `Vol. ${top.pages[0].vol}, p. ${top.pages[0].page}` : '';
      console.log(`-> Matched in Qaf: "${book}" by ${author} (${volPage})`);
      console.log(`   Turath: ${top.turathUrl}`);

      auditResults.push({
        id: item.id,
        currentSource: item.source,
        qafMatch: {
          book,
          author,
          volPage,
          turathUrl: top.turathUrl,
          textExcerpt: top.text.slice(0, 150).replace(/\n/g, ' '),
        },
      });
    } else {
      console.log('-> No direct classical match in Qaf.');
      auditResults.push({ id: item.id, currentSource: item.source, qafMatch: null });
    }

    // Small delay to be polite to Qaf API
    await new Promise((r) => setTimeout(r, 200));
  }

  fs.writeFileSync('scripts/adhkar-audit-output.json', JSON.stringify(auditResults, null, 2));
  console.log('\nWrote audit output to scripts/adhkar-audit-output.json');
}

auditAdhkar().catch(console.error);
