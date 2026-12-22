// Run with Node 22.18+ (native TypeScript stripping).
import assert from 'node:assert/strict';
import { K, N, panels, rpuState } from '../src/components/rpu.ts';

const sums = new Int32Array(N * N);
let products = new Int32Array(N * N);
const rows = [];
for (let cycle = 0; cycle < 3 * K; cycle++) {
  const state = rpuState(cycle);
  const next = new Int32Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const index = i * N + j;
    sums[index] += products[index];
    if (cycle < i + j) continue;
    if ((cycle - i - j) % K === 0) sums[index] = 0;
    assert.equal(state.sum(i, j), sums[index]);
    // Inputs travel one PE per cycle after the skew registers.
    next[index] = rpuState(cycle - j).input(i, 'a') * rpuState(cycle - i).input(j, 'b');
  }
  products = next;
  if (cycle < K || state.outputRow < 0) continue;
  const row = state.outputRow;
  rows.push(row);
  const { a, b } = panels[Math.floor(cycle / K) - 1];
  for (let col = 0; col < N; col++) {
    let expected = 0;
    for (let k = 0; k < K; k++) expected += a[row * K + k] * b[col * K + k];
    assert.equal(state.shadow(N - 1, col), expected);
  }
}
assert.deepEqual(rows, [7,6,5,4,3,2,1,0, 7,6,5,4,3,2,1,0]);
console.log('Verified PE timing and both 8×8 outputs against A × Bᵀ.');
