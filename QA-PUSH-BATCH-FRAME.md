# Pusher batch performance QA

The requested large-batch pusher test is registered as
`PUSH-BATCH-FRAME-20270102`.

The browser benchmark `tests/push510.bench.cjs` could not start because the
current environment has no `playwright` module. Therefore no frame-rate or
long-task claim is made. Pure controller checks did pass

- `node tests/aim510.test.cjs`
- `node tests/edge497.test.cjs`
- `node tests/vx582-push-smart.test.cjs`

Those tests cover target calculation and smart-burst decisions, not real
rendering. The missing benchmark still needs 1, 10, 100, and long-running
投币 runs with frame time, long-task count, and receipt correctness recorded.
