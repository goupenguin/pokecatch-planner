# FAST F4 result

- Legendary capture display now includes the cumulative miss probability assuming the current single-try rate was constant. The game-recorded final attempt count is retained on caught Pokémon and included in the existing opt-in cloud snapshot sync. This does not reconstruct individual attempts or historical berry rates.
- Performance: memoized the next Spiky-eared Pichu egg search by seed and egg index. Re-rendering with unchanged inputs skips up to 100,000 deterministic rolls; results are unchanged.
- Verified all JavaScript with `node --check`; real-save `test-stage5.cjs`, `test-save-worker-parity.cjs`, `test-wave10-trip-status.cjs`, and `test-wave4-theory-pages-actual.cjs` passed. The save SHA-256 remains `768A72707BDD83A8954FC588B2264FD19FA416386D3AEB3248A9056819AA942B`.
- Still incomplete: pre-departure underground ETA and Candy Factory countdowns; Battle Tower simulation/team/ETA; individual catch event capture and upload; nursery level countdown with family bonuses; proof and implementation of a true global training optimum. Existing theoretical search has candidate and time limits. No game save was modified.
