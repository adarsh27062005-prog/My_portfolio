/* Finds hands in camera pictures, beside the page. Google's MediaPipe loads its engine with importScripts, so this is a classic worker.
   Pictures come in, 21 points for each hand go out. Nothing is stored and nothing is sent anywhere. */
var module = { exports: {} }, exports = module.exports; let seer = null, busy = false;
const load = async (name, share, all) => {
  const r = await fetch(new URL(name, location.href)); if (!r.ok) throw new Error(name + ' ' + r.status); if (!r.body) return new Uint8Array(await r.arrayBuffer());
  const parts = [], reader = r.body.getReader(); let got = 0; for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; all[share] = got; postMessage({ type: 'load', got: all[0] + all[1] }); }
  const out = new Uint8Array(got); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
};
const start = async gpu => {
  importScripts('vision_bundle.js'); const { HandLandmarker } = module.exports, all = [0, 0], [engine, model] = await Promise.all([load('vision_wasm_internal.wasm', 0, all), load('hand_landmarker.task', 1, all)]);
  const files = { wasmLoaderPath: new URL('vision_wasm_internal.js', location.href).href, wasmBinaryPath: URL.createObjectURL(new Blob([engine], { type: 'application/wasm' })) };
  const make = delegate => HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetBuffer: model.slice(), delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .5, minHandPresenceConfidence: .5, minTrackingConfidence: .5 });
  try { seer = await make(gpu ? 'GPU' : 'CPU'); } catch (e) { if (!gpu) throw e; seer = await make('CPU'); } postMessage({ type: 'ready' });
};
onmessage = async ({ data }) => {
  if (data.type === 'start') { try { await start(data.gpu); } catch (e) { postMessage({ type: 'fail', why: String(e && e.message || e) }); } return; }
  if (data.type !== 'frame') return; const { picture, t } = data; if (!seer || busy) { picture.close(); return; } busy = true;
  try { const t0 = performance.now(), r = seer.detectForVideo(picture, t), n = r.landmarks.length, points = new Float32Array(n * 63); r.landmarks.forEach((h, i) => h.forEach((p, k) => points.set([p.x, p.y, p.z], i * 63 + k * 3))); postMessage({ type: 'hands', t, n, points, w: picture.width, h: picture.height, ms: performance.now() - t0 }, [points.buffer]); } catch (e) { postMessage({ type: 'fail', why: String(e && e.message || e) }); }
  picture.close(); busy = false;
};
