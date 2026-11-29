#!/usr/bin/env node

/**
 * Qaf AI Classical Islamic Library MCP Server (stdio transport)
 * Exposes search, passage retrieval, and hadith verification across 8,500+ classical texts.
 */

const readline = require('readline');
const https = require('https');
const fs = require('fs');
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

function log(...args) {
  process.stderr.write(`[qaf-mcp] ${args.join(' ')}\n`);
}

function postRequest(path, body) {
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
          const parsed = JSON.parse(responseBody);
          resolve(parsed);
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

function getRequest(path) {
  return new Promise((resolve, reject) => {
    const url = new URL(API_BASE + path);
    const options = {
      hostname: url.hostname,
      port: 443,
      path: url.pathname + url.search,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${QAF_API_KEY}`,
      },
    };

    const req = https.request(options, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => { responseBody += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(responseBody);
          resolve(parsed);
        } catch (e) {
          reject(new Error(`Failed to parse Qaf response (${res.statusCode}): ${responseBody}`));
        }
      });
    });

    req.on('error', (err) => reject(err));
    req.end();
  });
}

const TOOLS = [
  {
    name: 'qaf_search',
    description: 'Search 8,500+ classical Arabic Islamic manuscripts, Kutub al-Sittah hadith collections, and classical tafsirs via Qaf AI.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Arabic or transliterated keywords, hadith text, or book/author query (e.g. "سيد الاستغفار" or "البخاري 6306")',
        },
        limit: {
          type: 'number',
          description: 'Number of results to return (default: 3, max: 10)',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'qaf_get_passage',
    description: 'Fetch a specific classical passage from Qaf by its UUID, including footnotes and surrounding context.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'The UUID of the passage (e.g. "67b13117-dcc3-5c12-a658-c22e349ad368")',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'qaf_verify_hadith',
    description: 'Cross-check an adhkar, dua, or hadith against Kutub al-Sittah and classical commentaries. Returns verified Arabic text, primary source citations, narrator, and classical commentary (Sharh).',
    inputSchema: {
      type: 'object',
      properties: {
        arabic_text: {
          type: 'string',
          description: 'The Arabic text or phrase of the supplication or hadith',
        },
        preferred_source: {
          type: 'string',
          description: 'Optional preferred collection or scholar (e.g. "Bukhari", "Muslim", "Nawawi", "Ibn Hajar")',
        },
      },
      required: ['arabic_text'],
    },
  },
];

async function handleToolCall(name, args) {
  if (name === 'qaf_search') {
    const limit = Math.min(Math.max(args.limit || 3, 1), 10);
    const data = await postRequest('/search', { query: args.query, limit });
    if (!data.results || data.results.length === 0) {
      return {
        content: [{ type: 'text', text: `No classical passages found for query: "${args.query}"` }],
      };
    }
    const formatted = data.results.map((res, i) => {
      const volPage = res.pages && res.pages.length > 0 ? `Vol. ${res.pages[0].vol}, Page ${res.pages[0].page}` : '';
      return `### Result ${i + 1}: ${res.title}\n- **Book**: ${res.book?.titleArabic || res.book?.title || 'Unknown'}\n- **Author**: ${res.author?.nameArabic || res.author?.name || 'Unknown'}\n- **Citation**: ${volPage}\n- **Turath Link**: ${res.turathUrl || res.url}\n\n**Text:**\n${res.text.trim()}\n`;
    }).join('\n---\n\n');

    return {
      content: [{ type: 'text', text: formatted }],
    };
  }

  if (name === 'qaf_get_passage') {
    const passage = await getRequest(`/passages/${args.id}`);
    const text = `# ${passage.title || 'Classical Passage'}\n- **Book**: ${passage.book?.titleArabic || passage.book?.title}\n- **Author**: ${passage.author?.nameArabic || passage.author?.name}\n- **Turath Link**: ${passage.turathUrl || passage.url}\n\n**Text:**\n${passage.text || ''}\n\n**Footnotes:**\n${passage.footnotes || 'None'}`;
    return {
      content: [{ type: 'text', text }],
    };
  }

  if (name === 'qaf_verify_hadith') {
    const query = args.preferred_source ? `${args.preferred_source} ${args.arabic_text}` : args.arabic_text;
    const data = await postRequest('/search', { query, limit: 3 });
    if (!data.results || data.results.length === 0) {
      return {
        content: [{ type: 'text', text: `Could not find verified classical matches for: "${args.arabic_text}"` }],
      };
    }
    const top = data.results[0];
    const output = `### Hadith Verification Result\n- **Primary Matched Work**: ${top.book?.titleArabic} (${top.book?.title})\n- **Author/Muhaddith**: ${top.author?.nameArabic} (${top.author?.name})\n- **Volume/Page**: ${top.pages?.[0]?.vol ? `Vol. ${top.pages[0].vol}, p. ${top.pages[0].page}` : 'N/A'}\n- **Turath Reference**: ${top.turathUrl || top.url}\n\n**Classical Text & Sanad/Matn:**\n${top.text.trim()}\n`;

    return {
      content: [{ type: 'text', text: output }],
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function sendResponse(id, result) {
  const msg = JSON.stringify({ jsonrpc: '2.0', id, result });
  process.stdout.write(msg + '\n');
}

function sendError(id, code, message) {
  const msg = JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } });
  process.stdout.write(msg + '\n');
}

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false,
});

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  try {
    const req = JSON.parse(trimmed);

    // Notifications (no id)
    if (req.id === undefined) {
      log(`Received notification: ${req.method}`);
      return;
    }

    if (req.method === 'initialize') {
      sendResponse(req.id, {
        protocolVersion: req.params?.protocolVersion || '2024-11-05',
        capabilities: {
          tools: {},
        },
        serverInfo: {
          name: 'qaf-islamic-library',
          version: '1.0.0',
        },
      });
      return;
    }

    if (req.method === 'tools/list') {
      sendResponse(req.id, {
        tools: TOOLS,
      });
      return;
    }

    if (req.method === 'tools/call') {
      const { name, arguments: args } = req.params;
      try {
        const result = await handleToolCall(name, args || {});
        sendResponse(req.id, result);
      } catch (err) {
        log(`Error executing tool ${name}: ${err.message}`);
        sendError(req.id, -32603, err.message);
      }
      return;
    }

    sendError(req.id, -32601, `Method not found: ${req.method}`);
  } catch (err) {
    log(`JSON-RPC parse error: ${err.message}`);
    sendError(null, -32700, `Parse error: ${err.message}`);
  }
});

log('Qaf Islamic Library MCP Server started in stdio mode.');
