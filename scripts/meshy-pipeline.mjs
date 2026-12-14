#!/usr/bin/env node
/**
 * Misty Realms — Local Meshy AI CLI Pipeline
 * Reads MESHY_API_KEY from `.env.local` or process.env (never committed, never exposed to frontend).
 *
 * Commands:
 *   node scripts/meshy-pipeline.mjs balance
 *   node scripts/meshy-pipeline.mjs list
 *   node scripts/meshy-pipeline.mjs download <taskId> <outRelativePath>
 *   node scripts/meshy-pipeline.mjs image-to-3d <vaultId> [--clay] [--polycount=6000] [--model=latest]
 *   node scripts/meshy-pipeline.mjs retexture <taskId> --prompt "..." [--out=public/models/out.glb]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const VAULT_JSON = path.join(ROOT, 'src', 'data', 'conceptImageVault.json');
const API_BASE = 'https://api.meshy.ai';

function loadApiKey() {
  if (process.env.MESHY_API_KEY) return process.env.MESHY_API_KEY.trim();
  const envLocal = path.join(ROOT, '.env.local');
  if (fs.existsSync(envLocal)) {
    const lines = fs.readFileSync(envLocal, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*MESHY_API_KEY\s*=\s*(.+?)\s*$/);
      if (m) return m[1].replace(/^["']|["']$/g, '').trim();
    }
  }
  throw new Error('MESHY_API_KEY not found in .env.local or environment.');
}

async function meshyFetch(endpoint, { method = 'GET', body } = {}) {
  const apiKey = loadApiKey();
  const headers = { Authorization: `Bearer ${apiKey}` };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    throw new Error(`Meshy API ${res.status} on ${method} ${endpoint}: ${JSON.stringify(json)}`);
  }
  return json;
}

async function downloadFile(url, destAbsPath) {
  fs.mkdirSync(path.dirname(destAbsPath), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed (${res.status}) for ${destAbsPath}`);
  const arr = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destAbsPath, arr);
  return arr.length;
}

async function pollTask(endpoint, intervalMs = 5000, timeoutMs = 10 * 60 * 1000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const task = await meshyFetch(endpoint);
    const pct = task.progress ?? 0;
    console.log(`[${task.status}] progress=${pct}% id=${task.id}`);
    if (task.status === 'SUCCEEDED') return task;
    if (task.status === 'FAILED' || task.status === 'CANCELED') {
      throw new Error(`Task ${task.id} ended with ${task.status}: ${JSON.stringify(task.task_error ?? task)}`);
    }
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Timed out polling ${endpoint}`);
}

function readVault() {
  return JSON.parse(fs.readFileSync(VAULT_JSON, 'utf8'));
}

function writeVault(items) {
  fs.writeFileSync(VAULT_JSON, JSON.stringify(items, null, 2) + '\n', 'utf8');
}

function parseFlags(args) {
  const flags = {};
  const positional = [];
  for (const arg of args) {
    if (arg.startsWith('--')) {
      const eq = arg.indexOf('=');
      if (eq !== -1) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1);
      } else {
        flags[arg.slice(2)] = true;
      }
    } else {
      positional.push(arg);
    }
  }
  return { flags, positional };
}

async function cmdBalance() {
  const data = await meshyFetch('/openapi/v1/balance');
  console.log('Meshy Balance:', JSON.stringify(data, null, 2));
}

async function cmdList() {
  const imgTasks = await meshyFetch('/openapi/v1/image-to-3d?page_size=10').catch((e) => ({ error: e.message }));
  const txtTasks = await meshyFetch('/openapi/v2/text-to-3d?page_size=10').catch((e) => ({ error: e.message }));
  const summarize = (list) =>
    Array.isArray(list)
      ? list.map((t) => ({
          id: t.id,
          status: t.status,
          progress: t.progress,
          model: t.ai_model,
          prompt: t.prompt ? String(t.prompt).slice(0, 60) : undefined,
          hasGlb: Boolean(t.model_urls?.glb),
          createdAt: t.created_at ? new Date(t.created_at).toISOString() : undefined,
        }))
      : list;
  console.log('Image-to-3D recent tasks:', JSON.stringify(summarize(imgTasks), null, 2));
  console.log('Text-to-3D recent tasks:', JSON.stringify(summarize(txtTasks), null, 2));
}

async function cmdDownload(taskId, outRelPath) {
  if (!taskId || !outRelPath) {
    throw new Error('Usage: download <taskId> <outRelativePath>');
  }
  let task;
  try {
    task = await meshyFetch(`/openapi/v1/image-to-3d/${taskId}`);
  } catch {
    task = await meshyFetch(`/openapi/v2/text-to-3d/${taskId}`);
  }
  const glbUrl = task.model_urls?.glb;
  if (!glbUrl) throw new Error(`Task ${taskId} has no GLB URL (status=${task.status})`);
  const dest = path.resolve(ROOT, outRelPath);
  const bytes = await downloadFile(glbUrl, dest);
  console.log(`Saved ${outRelPath} (${(bytes / (1024 * 1024)).toFixed(2)} MB)`);
}

async function cmdImageTo3D(vaultId, flags) {
  if (!vaultId) throw new Error('Usage: image-to-3d <vaultId> [--clay] [--polycount=6000] [--model=latest]');
  const items = readVault();
  const item = items.find((i) => i.id === vaultId || i.fileName === vaultId);
  if (!item) {
    throw new Error(`Vault item "${vaultId}" not found. Available IDs:\n${items.map((i) => i.id).join(', ')}`);
  }

  const relImg = item.imageUrl.replace(/^\.\//, '');
  const imgAbs = path.resolve(ROOT, 'public', relImg);
  if (!fs.existsSync(imgAbs)) {
    throw new Error(`Image file missing on disk: ${imgAbs}`);
  }

  const ext = path.extname(imgAbs).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  const b64 = fs.readFileSync(imgAbs).toString('base64');
  const dataUri = `data:${mime};base64,${b64}`;

  const clay = Boolean(flags.clay);
  const polycount = Number(flags.polycount || (item.category === 'props' || item.category === 'drinks' ? 3500 : 6000));
  const aiModel = flags.model ? String(flags.model) : 'latest';

  const payload = {
    image_url: dataUri,
    ai_model: aiModel,
    should_texture: !clay,
    enable_pbr: !clay,
    should_remesh: true,
    topology: flags.topology ? String(flags.topology) : 'triangle',
    target_polycount: polycount,
    target_formats: ['glb'],
  };

  console.log(`Submitting Image-to-3D for ${item.id} (${relImg}) -> ${item.targetGlb}`);
  console.log(`Options: model=${aiModel}, should_texture=${!clay}, enable_pbr=${!clay}, target_polycount=${polycount}`);

  const created = await meshyFetch('/openapi/v1/image-to-3d', { method: 'POST', body: payload });
  const taskId = created.result;
  if (!taskId) throw new Error(`Unexpected response from Meshy: ${JSON.stringify(created)}`);
  console.log(`Task created: ${taskId}`);

  const finished = await pollTask(`/openapi/v1/image-to-3d/${taskId}`);
  const glbUrl = finished.model_urls?.glb;
  if (!glbUrl) throw new Error(`Succeeded task ${taskId} returned no GLB URL`);

  const destAbs = path.resolve(ROOT, item.targetGlb);
  const bytes = await downloadFile(glbUrl, destAbs);
  const mb = (bytes / (1024 * 1024)).toFixed(2);
  console.log(`Downloaded ${item.targetGlb} (${mb} MB)`);

  // Mark status as glb-ready in vault JSON
  const updated = items.map((entry) =>
    entry.id === item.id ? { ...entry, status: 'glb-ready' } : entry
  );
  writeVault(updated);
  console.log(`Updated conceptImageVault.json -> ${item.id} is now glb-ready!`);

  const bal = await meshyFetch('/openapi/v1/balance').catch(() => null);
  if (bal) console.log('Remaining balance:', JSON.stringify(bal));
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { flags, positional } = parseFlags(rest);
  if (!cmd || cmd === 'help') {
    console.log('Commands: balance | list | download <taskId> <outPath> | image-to-3d <vaultId> [--clay] [--polycount=6000]');
    return;
  }
  if (cmd === 'balance') return cmdBalance();
  if (cmd === 'list') return cmdList();
  if (cmd === 'download') return cmdDownload(positional[0], positional[1]);
  if (cmd === 'image-to-3d') return cmdImageTo3D(positional[0], flags);
  throw new Error(`Unknown command: ${cmd}`);
}

main().catch((err) => {
  console.error('ERROR:', err.message);
  process.exit(1);
});
