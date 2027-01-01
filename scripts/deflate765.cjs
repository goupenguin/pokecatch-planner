'use strict';
// Deterministic, zero-dependency RFC 1951 optimal-parsing DEFLATE (Zopfli-style),
// RFC 1952 GZIP, and PKZIP writer for Poke'Catch Planner release packaging.
// Always picks the strictly smaller of optimal DEFLATE vs zlib level 9 and
// verifies every compressed stream losslessly with zlib.inflateRawSync.

const fs = require('node:fs');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

const LEN_BASE = new Uint16Array([3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258]);
const LEN_EXTRA = new Uint8Array([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0]);
const DIST_BASE = new Uint16Array([1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577]);
const DIST_EXTRA = new Uint8Array([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13]);
const CL_ORDER = new Uint8Array([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]);

const LEN_TO_CODE = new Uint16Array(259);
const LEN_TO_EXTRA = new Uint8Array(259);
for (let c = 0; c < 29; c++) {
  const hi = c === 28 ? 258 : LEN_BASE[c + 1] - 1;
  for (let l = LEN_BASE[c]; l <= hi; l++) {
    LEN_TO_CODE[l] = 257 + c;
    LEN_TO_EXTRA[l] = LEN_EXTRA[c];
  }
}
const DIST_TO_CODE = new Uint8Array(32769);
const DIST_TO_EXTRA = new Uint8Array(32769);
for (let c = 0; c < 30; c++) {
  const hi = c === 29 ? 32768 : DIST_BASE[c + 1] - 1;
  for (let d = DIST_BASE[c]; d <= hi; d++) {
    DIST_TO_CODE[d] = c;
    DIST_TO_EXTRA[d] = DIST_EXTRA[c];
  }
}

const FIXED_LL = new Uint8Array(288);
for (let i = 0; i <= 143; i++) FIXED_LL[i] = 8;
for (let i = 144; i <= 255; i++) FIXED_LL[i] = 9;
for (let i = 256; i <= 279; i++) FIXED_LL[i] = 7;
for (let i = 280; i <= 287; i++) FIXED_LL[i] = 8;
const FIXED_DIST = new Uint8Array(32);
FIXED_DIST.fill(5);

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  if (typeof zlib.crc32 === 'function') return zlib.crc32(buf) >>> 0;
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// Exact Package-Merge algorithm for optimal length-limited Huffman code lengths.
function computeCodeLengths(freqs, maxBits) {
  const n = freqs.length;
  const lens = new Uint8Array(n);
  const syms = [];
  for (let i = 0; i < n; i++) if (freqs[i] > 0) syms.push(i);
  const m = syms.length;
  if (m === 0) return lens;
  if (m === 1) { lens[syms[0]] = 1; return lens; }
  if (m === 2) { lens[syms[0]] = 1; lens[syms[1]] = 1; return lens; }

  syms.sort((a, b) => freqs[a] - freqs[b] || a - b);
  const weights = new Float64Array(m);
  for (let i = 0; i < m; i++) weights[i] = freqs[syms[i]];

  let prev = [];
  for (let d = 0; d < maxBits; d++) {
    const cur = [];
    let li = 0, pi = 0;
    const pLen = prev.length >> 1;
    while (li < m || pi < pLen) {
      const lw = li < m ? weights[li] : Infinity;
      const pw = pi < pLen ? prev[pi * 2].w + prev[pi * 2 + 1].w : Infinity;
      if (lw <= pw) {
        cur.push({ w: lw, sym: syms[li], l: null, r: null });
        li++;
      } else {
        cur.push({ w: pw, sym: -1, l: prev[pi * 2], r: prev[pi * 2 + 1] });
        pi++;
      }
    }
    prev = cur;
  }
  const stack = prev.slice(0, 2 * m - 2);
  while (stack.length) {
    const node = stack.pop();
    if (node.sym >= 0) lens[node.sym]++;
    else { stack.push(node.l, node.r); }
  }
  return lens;
}

function buildCanonicalCodes(lens) {
  const n = lens.length;
  const blCount = new Int32Array(16);
  for (let i = 0; i < n; i++) if (lens[i]) blCount[lens[i]]++;
  const nextCode = new Int32Array(16);
  let code = 0;
  for (let bits = 1; bits <= 15; bits++) {
    code = (code + blCount[bits - 1]) << 1;
    nextCode[bits] = code;
  }
  const codes = new Uint16Array(n);
  for (let i = 0; i < n; i++) {
    const l = lens[i];
    if (l) {
      let c = nextCode[l]++, rev = 0;
      for (let b = 0; b < l; b++) { rev = (rev << 1) | (c & 1); c >>>= 1; }
      codes[i] = rev;
    }
  }
  return codes;
}

function encodeDynamicHeader(llLens, dLens) {
  let hlit = 286;
  while (hlit > 257 && llLens[hlit - 1] === 0) hlit--;
  let hdist = 30;
  while (hdist > 1 && dLens[hdist - 1] === 0) hdist--;

  const total = hlit + hdist;
  const combined = new Uint8Array(total);
  combined.set(llLens.subarray(0, hlit), 0);
  combined.set(dLens.subarray(0, hdist), hlit);

  const rleSym = [], rleExtra = [], rleBits = [];
  const clFreq = new Int32Array(19);
  let i = 0;
  while (i < total) {
    const v = combined[i];
    let run = 1;
    while (i + run < total && combined[i + run] === v) run++;
    if (v === 0) {
      let rem = run;
      while (rem >= 11) {
        const take = Math.min(rem, 138);
        rleSym.push(18); rleExtra.push(take - 11); rleBits.push(7); clFreq[18]++;
        rem -= take;
      }
      if (rem >= 3) {
        rleSym.push(17); rleExtra.push(rem - 3); rleBits.push(3); clFreq[17]++;
      } else {
        while (rem-- > 0) { rleSym.push(0); rleExtra.push(0); rleBits.push(0); clFreq[0]++; }
      }
    } else {
      rleSym.push(v); rleExtra.push(0); rleBits.push(0); clFreq[v]++;
      let rem = run - 1;
      while (rem >= 3) {
        const take = Math.min(rem, 6);
        rleSym.push(16); rleExtra.push(take - 3); rleBits.push(2); clFreq[16]++;
        rem -= take;
      }
      while (rem-- > 0) { rleSym.push(v); rleExtra.push(0); rleBits.push(0); clFreq[v]++; }
    }
    i += run;
  }

  const clLens = computeCodeLengths(clFreq, 7);
  let hclen = 19;
  while (hclen > 4 && clLens[CL_ORDER[hclen - 1]] === 0) hclen--;

  let bits = 5 + 5 + 4 + hclen * 3;
  for (let k = 0; k < rleSym.length; k++) bits += clLens[rleSym[k]] + rleBits[k];

  return { hlit, hdist, hclen, clLens, rleSym, rleExtra, rleBits, headerBits: bits };
}

function evalFreqs(llFreq, dFreq) {
  const llLens = computeCodeLengths(llFreq, 15);
  const dLens = computeCodeLengths(dFreq, 15);
  const hdr = encodeDynamicHeader(llLens, dLens);
  let dyn = 3 + hdr.headerBits;
  let fix = 3;
  for (let i = 0; i < 286; i++) {
    const f = llFreq[i];
    if (f) {
      const ex = i >= 257 ? LEN_EXTRA[i - 257] : 0;
      dyn += f * (llLens[i] + ex);
      fix += f * (FIXED_LL[i] + ex);
    }
  }
  for (let i = 0; i < 30; i++) {
    const f = dFreq[i];
    if (f) {
      const ex = DIST_EXTRA[i];
      dyn += f * (dLens[i] + ex);
      fix += f * (5 + ex);
    }
  }
  return { bits: Math.min(dyn, fix), useFixed: fix < dyn, llLens, dLens, hdr };
}

class BitWriter {
  constructor(cap = 65536) {
    this.buf = Buffer.allocUnsafe(cap);
    this.pos = 0;
    this.bitBuf = 0;
    this.bitLen = 0;
  }
  ensure(n) {
    if (this.pos + n <= this.buf.length) return;
    let next = this.buf.length * 2;
    while (next < this.pos + n) next *= 2;
    const nb = Buffer.allocUnsafe(next);
    this.buf.copy(nb, 0, 0, this.pos);
    this.buf = nb;
  }
  write(val, nbits) {
    this.bitBuf |= val << this.bitLen;
    this.bitLen += nbits;
    if (this.bitLen >= 16) {
      this.ensure(4);
      while (this.bitLen >= 8) {
        this.buf[this.pos++] = this.bitBuf & 255;
        this.bitBuf >>>= 8;
        this.bitLen -= 8;
      }
    }
  }
  alignByte() {
    if (this.bitLen > 0) {
      this.ensure(2);
      while (this.bitLen > 0) {
        this.buf[this.pos++] = this.bitBuf & 255;
        this.bitBuf >>>= 8;
        this.bitLen = Math.max(0, this.bitLen - 8);
      }
      this.bitBuf = 0;
      this.bitLen = 0;
    }
  }
  finish() {
    this.alignByte();
    return this.buf.subarray(0, this.pos);
  }
}

function findBlockMatches(data, start, end, head, prev, chainLimit) {
  const n = end - start;
  const mStart = new Int32Array(n + 1);
  let cap = Math.max(1024, n * 4);
  let mLen = new Uint16Array(cap);
  let mDist = new Uint16Array(cap);
  let mCount = 0;

  const grow = () => {
    cap *= 2;
    const nl = new Uint16Array(cap), nd = new Uint16Array(cap);
    nl.set(mLen); nd.set(mDist);
    mLen = nl; mDist = nd;
  };

  for (let i = start; i < end; i++) {
    const p = i - start;
    mStart[p] = mCount;
    const rem = end - i;
    if (rem >= 3) {
      const b0 = data[i], b1 = data[i + 1], b2 = data[i + 2];
      const h = ((b0 << 10) ^ (b1 << 5) ^ b2) & 65535;
      let cur = head[h];
      prev[i & 32767] = cur;
      head[h] = i;

      const maxLen = rem < 258 ? rem : 258;
      let bestLen = 2;
      let steps = chainLimit;
      const minPos = i > 32768 ? i - 32768 : 0;

      if (i > 0 && b0 === data[i - 1] && b1 === b0 && b2 === b0) {
        let l = 3;
        while (l < maxLen && data[i + l] === b0) l++;
        if (mCount >= cap) grow();
        mLen[mCount] = l;
        mDist[mCount] = 1;
        mCount++;
        bestLen = l;
        if (bestLen === maxLen) continue;
      }

      let targetByte = data[i + bestLen];
      while (cur >= minPos && steps-- > 0) {
        if (data[cur + bestLen] === targetByte &&
            data[cur] === b0 && data[cur + 1] === b1 && data[cur + 2] === b2) {
          let l = 3;
          while (l < maxLen && data[cur + l] === data[i + l]) l++;
          if (l > bestLen) {
            if (mCount >= cap) grow();
            mLen[mCount] = l;
            mDist[mCount] = i - cur;
            mCount++;
            bestLen = l;
            if (bestLen === maxLen) break;
            targetByte = data[i + bestLen];
          }
        }
        const next = prev[cur & 32767];
        if (next >= cur) break;
        cur = next;
      }
    }
  }
  mStart[n] = mCount;
  return { mStart, mLen, mDist };
}

function optimalParse(data, start, end, matches, llCost, dCost, scratch) {
  const n = end - start;
  const { mStart, mLen, mDist } = matches;
  const { dp, choiceLen, choiceDist } = scratch;
  dp.fill(1e30, 0, n + 1);
  dp[0] = 0;

  for (let p = 0; p < n; p++) {
    const baseCost = dp[p];
    const litCost = baseCost + llCost[data[start + p]];
    if (litCost < dp[p + 1]) {
      dp[p + 1] = litCost;
      choiceLen[p + 1] = 1;
    }
    const ms = mStart[p], me = mStart[p + 1];
    let prevL = 2;
    for (let k = ms; k < me; k++) {
      const ml = mLen[k], md = mDist[k];
      const dc = dCost[DIST_TO_CODE[md]] + DIST_TO_EXTRA[md];
      for (let l = prevL + 1; l <= ml; l++) {
        const lc = LEN_TO_CODE[l];
        const mc = baseCost + llCost[lc] + LEN_TO_EXTRA[l] + dc;
        if (mc < dp[p + l]) {
          dp[p + l] = mc;
          choiceLen[p + l] = l;
          choiceDist[p + l] = md;
        }
      }
      prevL = ml;
    }
  }

  let count = 0;
  for (let p = n; p > 0; p -= choiceLen[p]) count++;
  const symsLen = new Uint16Array(count);
  const symsDist = new Uint16Array(count);
  const llFreq = new Int32Array(286);
  const dFreq = new Int32Array(30);
  llFreq[256] = 1;
  let idx = count - 1;
  for (let p = n; p > 0; ) {
    const l = choiceLen[p];
    const d = l > 1 ? choiceDist[p] : data[start + p - 1];
    symsLen[idx] = l;
    symsDist[idx] = d;
    if (l === 1) llFreq[d]++;
    else { llFreq[LEN_TO_CODE[l]]++; dFreq[DIST_TO_CODE[d]]++; }
    idx--;
    p -= l;
  }
  return { symsLen, symsDist, count, llFreq, dFreq };
}

function addSymbolRange(symsLen, symsDist, lo, hi, llFreq, dFreq, sign) {
  for (let i = lo; i < hi; i++) {
    const l = symsLen[i], d = symsDist[i];
    if (l === 1) llFreq[d] += sign;
    else { llFreq[LEN_TO_CODE[l]] += sign; dFreq[DIST_TO_CODE[d]] += sign; }
  }
}

function splitSymbols(symsLen, symsDist, lo, hi, wholeFreqL, wholeFreqD, wholeInfo, maxDepth) {
  const count = hi - lo;
  if (maxDepth <= 0 || count < 4096) return [{ lo, hi, info: wholeInfo }];

  const samples = 9;
  const step = Math.floor(count / (samples + 1));
  const leftL = new Int32Array(286), leftD = new Int32Array(30);
  const rightL = new Int32Array(wholeFreqL), rightD = new Int32Array(wholeFreqD);
  leftL[256] = 1;

  let cur = lo;
  let bestSplit = -1, bestCost = wholeInfo.bits;
  for (let s = 1; s <= samples; s++) {
    const mid = lo + s * step;
    addSymbolRange(symsLen, symsDist, cur, mid, leftL, leftD, 1);
    addSymbolRange(symsLen, symsDist, cur, mid, rightL, rightD, -1);
    cur = mid;
    const L = evalFreqs(leftL, leftD);
    const R = evalFreqs(rightL, rightD);
    if (L.bits + R.bits < bestCost - 64) {
      bestCost = L.bits + R.bits;
      bestSplit = mid;
    }
  }
  if (bestSplit < 0) return [{ lo, hi, info: wholeInfo }];

  if (bestSplit < cur) {
    addSymbolRange(symsLen, symsDist, bestSplit, cur, leftL, leftD, -1);
    addSymbolRange(symsLen, symsDist, bestSplit, cur, rightL, rightD, 1);
  }
  cur = bestSplit;
  let bestLInfo = evalFreqs(leftL, leftD), bestRInfo = evalFreqs(rightL, rightD);
  let delta = Math.max(256, step >> 1);
  while (delta >= 256) {
    let moved = false;
    if (cur - delta > lo + 1024) {
      addSymbolRange(symsLen, symsDist, cur - delta, cur, leftL, leftD, -1);
      addSymbolRange(symsLen, symsDist, cur - delta, cur, rightL, rightD, 1);
      const L = evalFreqs(leftL, leftD), R = evalFreqs(rightL, rightD);
      if (L.bits + R.bits < bestCost) {
        bestCost = L.bits + R.bits; cur -= delta; bestLInfo = L; bestRInfo = R; moved = true;
      } else {
        addSymbolRange(symsLen, symsDist, cur - delta, cur, leftL, leftD, 1);
        addSymbolRange(symsLen, symsDist, cur - delta, cur, rightL, rightD, -1);
      }
    }
    if (!moved && cur + delta < hi - 1024) {
      addSymbolRange(symsLen, symsDist, cur, cur + delta, leftL, leftD, 1);
      addSymbolRange(symsLen, symsDist, cur, cur + delta, rightL, rightD, -1);
      const L = evalFreqs(leftL, leftD), R = evalFreqs(rightL, rightD);
      if (L.bits + R.bits < bestCost) {
        bestCost = L.bits + R.bits; cur += delta; bestLInfo = L; bestRInfo = R; moved = true;
      } else {
        addSymbolRange(symsLen, symsDist, cur, cur + delta, leftL, leftD, -1);
        addSymbolRange(symsLen, symsDist, cur, cur + delta, rightL, rightD, 1);
      }
    }
    if (!moved) delta >>= 1;
  }

  return [
    ...splitSymbols(symsLen, symsDist, lo, cur, leftL, leftD, bestLInfo, maxDepth - 1),
    ...splitSymbols(symsLen, symsDist, cur, hi, rightL, rightD, bestRInfo, maxDepth - 1)
  ];
}

function emitRange(bw, symsLen, symsDist, lo, hi, llCodes, llLens, dCodes, dLens) {
  for (let i = lo; i < hi; i++) {
    const l = symsLen[i], d = symsDist[i];
    if (l === 1) {
      bw.write(llCodes[d], llLens[d]);
    } else {
      const lc = LEN_TO_CODE[l];
      bw.write(llCodes[lc], llLens[lc]);
      const le = LEN_TO_EXTRA[l];
      if (le) bw.write(l - LEN_BASE[lc - 257], le);
      const dc = DIST_TO_CODE[d];
      bw.write(dCodes[dc], dLens[dc]);
      const de = DIST_TO_EXTRA[d];
      if (de) bw.write(d - DIST_BASE[dc], de);
    }
  }
  bw.write(llCodes[256], llLens[256]);
}

function emitBlockRange(bw, symsLen, symsDist, lo, hi, blockInfo, isFinal) {
  bw.write(isFinal ? 1 : 0, 1);
  if (blockInfo.useFixed) {
    bw.write(1, 2);
    emitRange(bw, symsLen, symsDist, lo, hi, buildCanonicalCodes(FIXED_LL), FIXED_LL, buildCanonicalCodes(FIXED_DIST), FIXED_DIST);
  } else {
    const { llLens, dLens, hdr } = blockInfo;
    bw.write(2, 2);
    bw.write(hdr.hlit - 257, 5);
    bw.write(hdr.hdist - 1, 5);
    bw.write(hdr.hclen - 4, 4);
    for (let i = 0; i < hdr.hclen; i++) bw.write(hdr.clLens[CL_ORDER[i]], 3);
    const clCodes = buildCanonicalCodes(hdr.clLens);
    for (let i = 0; i < hdr.rleSym.length; i++) {
      const s = hdr.rleSym[i];
      bw.write(clCodes[s], hdr.clLens[s]);
      if (hdr.rleBits[i]) bw.write(hdr.rleExtra[i], hdr.rleBits[i]);
    }
    emitRange(bw, symsLen, symsDist, lo, hi, buildCanonicalCodes(llLens), llLens, buildCanonicalCodes(dLens), dLens);
  }
}

function compressChunk(bw, data, start, end, isFinalChunk, head, prev, opts, scratch) {
  const n = end - start;
  const matches = findBlockMatches(data, start, end, head, prev, opts.chainLimit);

  const llCost = new Float32Array(286);
  const dCost = new Float32Array(30);
  for (let i = 0; i < 286; i++) llCost[i] = FIXED_LL[i];
  for (let i = 0; i < 30; i++) dCost[i] = 5;

  let bestBits = Infinity;
  let best = null;

  for (let iter = 0; iter < opts.iterations; iter++) {
    const parsed = optimalParse(data, start, end, matches, llCost, dCost, scratch);
    const info = evalFreqs(parsed.llFreq, parsed.dFreq);
    if (info.bits < bestBits) {
      bestBits = info.bits;
      best = { parsed, info };
    }
    let sumLL = 0, sumD = 0;
    for (let i = 0; i < 286; i++) sumLL += parsed.llFreq[i];
    for (let i = 0; i < 30; i++) sumD += parsed.dFreq[i];
    const logLL = Math.log2(Math.max(2, sumLL));
    const logD = Math.log2(Math.max(2, sumD));
    const useDiscrete = iter >= opts.iterations - 2;
    for (let i = 0; i < 286; i++) {
      llCost[i] = parsed.llFreq[i]
        ? (useDiscrete ? info.llLens[i] : Math.log2(sumLL / parsed.llFreq[i]))
        : logLL + 1.5;
    }
    for (let i = 0; i < 30; i++) {
      dCost[i] = parsed.dFreq[i]
        ? (useDiscrete ? info.dLens[i] : Math.log2(sumD / parsed.dFreq[i]))
        : logD + 1.5;
    }
  }

  const storedBits = 3 + 7 + 32 + n * 8;
  if (n <= 65535 && storedBits < bestBits) {
    bw.write(isFinalChunk ? 1 : 0, 1);
    bw.write(0, 2);
    bw.alignByte();
    bw.ensure(4 + n);
    bw.buf.writeUInt16LE(n, bw.pos); bw.pos += 2;
    bw.buf.writeUInt16LE(n ^ 0xffff, bw.pos); bw.pos += 2;
    data.copy(bw.buf, bw.pos, start, end);
    bw.pos += n;
    return;
  }

  const subBlocks = opts.blockSplit
    ? splitSymbols(best.parsed.symsLen, best.parsed.symsDist, 0, best.parsed.count, best.parsed.llFreq, best.parsed.dFreq, best.info, 3)
    : [{ lo: 0, hi: best.parsed.count, info: best.info }];

  for (let i = 0; i < subBlocks.length; i++) {
    const sb = subBlocks[i];
    emitBlockRange(bw, best.parsed.symsLen, best.parsed.symsDist, sb.lo, sb.hi, sb.info, isFinalChunk && i === subBlocks.length - 1);
  }
}

function deflateRawOptimal(buf, options = {}) {
  const data = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  const z9 = zlib.deflateRawSync(data, { level: 9 });
  if (data.length < 128) return z9;

  const chunkSize = options.chunkSize || 131072;
  const iterations = options.iterations || 5;
  const chainLimit = options.chainLimit || 128;
  const blockSplit = options.blockSplit !== false;
  const splitPoints = options.splitPoints || null;

  const bw = new BitWriter(Math.max(1024, z9.length + 256));
  const head = new Int32Array(65536).fill(-1);
  const prev = new Int32Array(32768).fill(-1);

  const bounds = [];
  if (splitPoints && splitPoints.length) {
    let last = 0;
    for (const sp of splitPoints) {
      if (sp <= last || sp >= data.length) continue;
      while (sp - last > chunkSize) { bounds.push([last, last + chunkSize]); last += chunkSize; }
      bounds.push([last, sp]);
      last = sp;
    }
    while (data.length - last > chunkSize) { bounds.push([last, last + chunkSize]); last += chunkSize; }
    if (last < data.length) bounds.push([last, data.length]);
  } else {
    for (let pos = 0; pos < data.length; pos += chunkSize) {
      bounds.push([pos, Math.min(data.length, pos + chunkSize)]);
    }
  }

  let maxN = 0;
  for (const [s, e] of bounds) if (e - s > maxN) maxN = e - s;
  const scratch = {
    dp: new Float32Array(maxN + 1),
    choiceLen: new Uint16Array(maxN + 1),
    choiceDist: new Uint16Array(maxN + 1)
  };
  const opts = { iterations, chainLimit, blockSplit };
  for (let b = 0; b < bounds.length; b++) {
    compressChunk(bw, data, bounds[b][0], bounds[b][1], b === bounds.length - 1, head, prev, opts, scratch);
  }
  const opt = bw.finish();
  if (opt.length < z9.length) {
    const out = Buffer.from(opt);
    assert.ok(zlib.inflateRawSync(out).equals(data), 'deflate765 round-trip mismatch');
    return out;
  }
  return z9;
}

function gzipOptimal(buf, options = {}) {
  const data = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  const raw = deflateRawOptimal(data, options);
  const hdr = Buffer.from([0x1f, 0x8b, 0x08, 0x00, 0x00, 0x00, 0x00, 0x00, 0x02, 0x03]);
  const trl = Buffer.allocUnsafe(8);
  trl.writeUInt32LE(crc32(data), 0);
  trl.writeUInt32LE(data.length >>> 0, 4);
  return Buffer.concat([hdr, raw, trl]);
}

function writeDeterministicZip(outFile, entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 23;
  const extAttr = (0o100644 << 16) >>> 0;

  for (const item of entries) {
    const nameBuf = Buffer.from(item.rel, 'utf8');
    const raw = item.raw;
    const crc = item.crc;
    const useDeflate = item.deflated.length < raw.length;
    const body = useDeflate ? item.deflated : raw;
    const method = useDeflate ? 8 : 0;

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(dosTime, 10);
    local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE((3 << 8) | 20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(dosTime, 12);
    central.writeUInt16LE(dosDate, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(extAttr, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    localParts.push(local, body);
    centralParts.push(central);
    offset += local.length + body.length;
  }

  const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  fs.writeFileSync(outFile, Buffer.concat([...localParts, ...centralParts, eocd]));
}

function packZipsFromSpec(spec) {
  // Deduplicate compression across Chrome ZIP and Firefox XPI (105/106 shared files).
  const cache = new Map();
  const compressOnce = (raw) => {
    const key = crypto.createHash('sha256').update(raw).digest('hex');
    let hit = cache.get(key);
    if (!hit) {
      hit = { crc: crc32(raw), deflated: deflateRawOptimal(raw) };
      cache.set(key, hit);
    }
    return hit;
  };
  for (const arch of spec.archives) {
    const entries = [];
    for (const item of arch.entries) {
      const raw = Object.hasOwn(spec.overrides, item.rel)
        ? Buffer.from(spec.overrides[item.rel], 'utf8')
        : fs.readFileSync(item.src);
      const { crc, deflated } = compressOnce(raw);
      entries.push({ rel: item.rel, raw, crc, deflated });
    }
    writeDeterministicZip(arch.out, entries);
  }
}

module.exports = { deflateRawOptimal, gzipOptimal, crc32, writeDeterministicZip };

if (require.main === module && process.argv.includes('--pack-zips')) {
  const input = fs.readFileSync(0, 'utf8');
  packZipsFromSpec(JSON.parse(input));
}
