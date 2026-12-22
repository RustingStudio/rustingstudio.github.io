// A steady stream of two alternating signed INT8 panels. Time zero is the
// arrival of k=0 at PE(0,0), after the panel input registers.
export const N = 8, K = 32;
export const drainStart = 2 * N - 1;
export const panels = [0, 1].map(tile => {
  const a = Int8Array.from({ length: N * K }, (_, i) => (i * 13 + (i >> 2) + tile * 7) % 17 - 8);
  const b = Int8Array.from({ length: N * K }, (_, i) => (i * 7 + (i >> 2) + tile * 5) % 13 - 6);
  // Store every partial sum, so rendering can skip frames without skipping MACs.
  const sums = new Int32Array(N * N * (K + 1));
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const base = (i * N + j) * (K + 1);
    for (let k = 0; k < K; k++)
      sums[base + k + 1] = sums[base + k] + a[i * K + k] * b[j * K + k];
  }
  return { a, b, sum: (i: number, j: number, k: number) => sums[(i * N + j) * (K + 1) + k] };
});

export function rpuState(cycle: number) {
  const phase = cycle % K, tile = Math.floor(cycle / K) % 2;
  const previous = panels[1 - tile], current = panels[tile];
  const shift = Math.max(0, phase - drainStart);
  return {
    phase,
    outputRow: shift < N && phase >= drainStart ? N - 1 - shift : -1,
    // Row i and column j are skewed before entering the array.
    input(lane: number, port: 'a' | 'b') {
      const k = phase - lane;
      return (k < 0 ? previous : current)[port][lane * K + (k + K) % K];
    },
    // The PE registers the product first. At local cycle zero the last
    // product of the preceding tile is added, latched and the sum cleared.
    sum(i: number, j: number) {
      const k = phase - i - j;
      return (k < 0 ? previous : current).sum(i, j, (k + K) % K);
    },
    shadow(i: number, j: number) {
      if (phase < i + j || shift > i) return null;
      return previous.sum(i - shift, j, K);
    },
  };
}
