import { NextResponse } from 'next/server';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { isAdminRequestAuthenticated } from '../../../../../lib/adminAuth';
import { serverStore } from '../../../../../lib/serverStore';
import { MlForecastResponse } from '../../../../../lib/mlTypes';
import { runTsForecastFallback } from '../../../../../lib/mlFallback';
import { encryptApiPayload } from '../../../../../lib/networkCrypto';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function findPythonExecutables(): string[] {
  const candidates: string[] = [];
  if (process.env.PYTHON_BIN?.trim()) {
    candidates.push(process.env.PYTHON_BIN.trim());
  }

  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(/*turbopackIgnore: true*/ os.homedir(), 'AppData', 'Local');
    const pyRoot = path.join(/*turbopackIgnore: true*/ localAppData, 'Programs', 'Python');
    if (fs.existsSync(/*turbopackIgnore: true*/ pyRoot)) {
      try {
        const dirs = fs
          .readdirSync(/*turbopackIgnore: true*/ pyRoot)
          .filter((d) => /^Python3\d+$/i.test(d))
          .sort()
          .reverse();
        for (const dir of dirs) {
          const exe = path.join(/*turbopackIgnore: true*/ pyRoot, dir, 'python.exe');
          if (fs.existsSync(/*turbopackIgnore: true*/ exe)) candidates.push(exe);
        }
      } catch {
        // ignore filesystem scan failures
      }
    }
    const modernPy = path.join(/*turbopackIgnore: true*/ localAppData, 'Python', 'bin', 'python.exe');
    if (fs.existsSync(/*turbopackIgnore: true*/ modernPy)) candidates.push(modernPy);
  }

  const pathEntries = (process.env.PATH || '').split(path.delimiter).filter(Boolean);
  for (const dir of pathEntries) {
    if (dir.toLowerCase().includes('windowsapps')) continue;
    for (const bin of process.platform === 'win32' ? ['python3.exe', 'python.exe'] : ['python3', 'python']) {
      const full = path.join(/*turbopackIgnore: true*/ dir, bin);
      if (fs.existsSync(/*turbopackIgnore: true*/ full)) candidates.push(full);
    }
  }

  if (process.platform !== 'win32') {
    candidates.push('/usr/bin/python3', '/usr/local/bin/python3');
  }

  return Array.from(new Set(candidates));
}

function runPythonPredictor(payloadJson: string): Promise<MlForecastResponse> {
  const scriptPath = path.join(process.cwd(), 'scripts', 'ml', 'predict_top_selling.py');
  if (!fs.existsSync(scriptPath)) {
    return Promise.reject(new Error('Python ML script missing'));
  }

  const binaries = findPythonExecutables();
  if (binaries.length === 0) {
    return Promise.reject(new Error('No Python executable found'));
  }

  const tryBinary = (idx: number): Promise<MlForecastResponse> => {
    if (idx >= binaries.length) {
      return Promise.reject(new Error('All Python binaries failed'));
    }

    return new Promise((resolve, reject) => {
      const child = spawn(binaries[idx], ['-B', scriptPath], {
        stdio: ['pipe', 'pipe', 'pipe'],
        timeout: 10000,
      });

      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString();
      });
      child.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
      });
      child.on('error', () => {
        tryBinary(idx + 1).then(resolve, reject);
      });
      child.on('close', (code) => {
        if (code === 0 && stdout.trim()) {
          try {
            const parsed = JSON.parse(stdout) as MlForecastResponse;
            resolve(parsed);
            return;
          } catch {
            // fall through to next binary
          }
        }
        tryBinary(idx + 1).then(
          resolve,
          () => reject(new Error(stderr.trim() || `Python exited with code ${code}`))
        );
      });

      child.stdin.write(payloadJson);
      child.stdin.end();
    });
  };

  return tryBinary(0);
}

export async function GET(request: Request) {
  const authenticated = await isAdminRequestAuthenticated();
  if (!authenticated) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawHorizon = Number(searchParams.get('horizon') || 14);
  const horizonDays = [7, 14, 30].includes(rawHorizon) ? rawHorizon : 14;

  const snap = await serverStore.getSnapshot();
  const compactPayload = {
    horizonDays,
    categories: snap.categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
    })),
    products: snap.products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      categoryId: p.categoryId,
      categoryName: p.categoryName,
      realmId: p.realmId,
      realmName: p.realmName,
      artCategory: p.artCategory,
      images: p.images?.slice(0, 1) || [],
      price: p.price,
      priceFrom: p.priceFrom,
      inStock: p.inStock,
      stockQuantity: p.stockQuantity,
      badge: p.badge,
      featured: p.featured,
      isNew: p.isNew,
      rating: p.rating,
      reviewCount: p.reviewCount,
    })),
    orders: snap.orders.map((o) => ({
      id: o.id,
      status: o.status,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt,
      items: (o.items || []).map((it) => ({
        productId: it.productId,
        productName: it.productName,
        quantity: it.quantity,
        price: it.price,
      })),
    })),
  };

  let forecast: MlForecastResponse;
  try {
    forecast = await runPythonPredictor(JSON.stringify(compactPayload));
  } catch (err) {
    console.warn('[ML Predict] Falling back to TS mirror:', err instanceof Error ? err.message : err);
    forecast = runTsForecastFallback(snap.products, snap.orders, snap.categories, horizonDays);
  }

  return NextResponse.json(await encryptApiPayload(forecast), {
    headers: {
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
