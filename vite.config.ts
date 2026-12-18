import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const ALLOWED_CATEGORIES = new Set(['tavern', 'modular', 'drinks', 'props', 'miniatures']);
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > MAX_UPLOAD_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sanitizeSlug(raw: string): string {
  const base = raw
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return base || `concept_${Date.now()}`;
}

function prettifyLabel(slug: string): string {
  return slug
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Dev-only middleware allowing the user to upload (file picker, drag-drop, or clipboard paste)
 * and delete 3D reference images directly from the ConceptGalleryModal, syncing both
 * `public/concept-3d/<category>/` and `src/data/conceptImageVault.json` on disk.
 * Never runs in static production builds.
 */
function conceptVaultDevPlugin(): Plugin {
  return {
    name: 'misty-concept-vault-dev',
    apply: 'serve',
    configureServer(server) {
      const rootDir = server.config.root;
      const conceptRoot = path.resolve(rootDir, 'public', 'concept-3d');
      const vaultJsonPath = path.resolve(rootDir, 'src', 'data', 'conceptImageVault.json');

      const readVault = () =>
        JSON.parse(fs.readFileSync(vaultJsonPath, 'utf8')) as Array<Record<string, unknown>>;

      const writeVault = (items: Array<Record<string, unknown>>) => {
        fs.writeFileSync(vaultJsonPath, JSON.stringify(items, null, 2) + '\n', 'utf8');
      };

      server.middlewares.use('/api/dev/concept-images/upload', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const category = String(body.category ?? '');
          const dataUrl = String(body.dataUrl ?? '');
          const rawFileName = String(body.fileName ?? 'image.jpg');
          const customTitle = typeof body.customTitle === 'string' ? body.customTitle.trim() : '';

          if (!ALLOWED_CATEGORIES.has(category)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Invalid category' }));
            return;
          }

          const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i);
          if (!match) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Unsupported image format (use JPG, PNG, or WebP)' }));
            return;
          }

          const mimeExt = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
          const buffer = Buffer.from(match[2], 'base64');
          const baseSlug = sanitizeSlug(customTitle || rawFileName);

          const categoryDir = path.resolve(conceptRoot, category);
          fs.mkdirSync(categoryDir, { recursive: true });

          const items = readVault();
          let candidateSlug = baseSlug;
          let counter = 2;
          while (
            fs.existsSync(path.join(categoryDir, `${candidateSlug}.${mimeExt}`)) ||
            items.some((i) => i.id === `${category}-${candidateSlug}`)
          ) {
            candidateSlug = `${baseSlug}_${counter}`;
            counter += 1;
          }

          const finalFileName = `${candidateSlug}.${mimeExt}`;
          const targetFilePath = path.resolve(categoryDir, finalFileName);
          if (!targetFilePath.startsWith(conceptRoot + path.sep)) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: 'Invalid target path' }));
            return;
          }

          fs.writeFileSync(targetFilePath, buffer);

          const titleText = customTitle || prettifyLabel(candidateSlug);
          const newItem = {
            id: `${category}-${candidateSlug}`,
            category,
            fileName: finalFileName,
            imageUrl: `./concept-3d/${category}/${finalFileName}`,
            targetGlb:
              category === 'modular'
                ? `public/models/modular/${candidateSlug}.glb`
                : `public/models/${candidateSlug}.glb`,
            status: 'image-ready',
            title: { en: titleText, az: titleText },
            note: {
              en: 'User-added 3D concept reference · Ready for Meshy Image-to-3D',
              az: 'Əlavə edilmiş 3D konsept şəkli · Meshy Image-to-3D üçün hazırdır',
            },
          };

          const updated = [newItem, ...items];
          writeVault(updated);

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true, item: newItem, items: updated }));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: String(err) }));
        }
      });

      server.middlewares.use('/api/dev/concept-images/delete', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        try {
          const body = await readJsonBody(req);
          const id = String(body.id ?? '');
          if (!id) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Missing image id' }));
            return;
          }

          const items = readVault();
          const target = items.find((i) => i.id === id);
          if (!target) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Image not found' }));
            return;
          }

          const category = String(target.category ?? '');
          const fileName = String(target.fileName ?? '');
          if (ALLOWED_CATEGORIES.has(category) && fileName) {
            const diskFile = path.resolve(conceptRoot, category, path.basename(fileName));
            if (diskFile.startsWith(conceptRoot + path.sep) && fs.existsSync(diskFile)) {
              fs.unlinkSync(diskFile);
            }
          }

          const updated = items.filter((i) => i.id !== id);
          writeVault(updated);

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true, deletedId: id, items: updated }));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, error: String(err) }));
        }
      });
    },
  };
}

/**
 * Build-only plugin that prunes dev/reference uploads and unbundled kit archives from `dist/`
 * so the static OpenGame Jam export stays clean and compact without touching `public/`.
 */
function openGameExportPrunePlugin(): Plugin {
  let outDir = 'dist';
  let rootDir = process.cwd();
  return {
    name: 'misty-opengame-export-prune',
    apply: 'build',
    configResolved(config) {
      rootDir = config.root;
      outDir = config.build.outDir;
    },
    closeBundle() {
      const distRoot = path.resolve(rootDir, outDir);
      const pruneTargets = [
        path.join(distRoot, 'assets', 'aistudio'),
        path.join(distRoot, 'models', 'kits'),
        path.join(distRoot, 'karakterler.html'),
      ];
      for (const target of pruneTargets) {
        if (fs.existsSync(target)) {
          fs.rmSync(target, { recursive: true, force: true });
        }
      }
    },
  };
}

// Relative base './' ensures OpenGame static build requirement (no leading '/' paths)
export default defineConfig({
  base: './',
  plugins: [react(), conceptVaultDevPlugin(), openGameExportPrunePlugin()],
  build: {
    target: 'es2022',
    assetsDir: 'assets',
    sourcemap: false,
  },
});
