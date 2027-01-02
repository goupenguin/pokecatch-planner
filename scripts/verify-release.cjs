#!/usr/bin/env node
'use strict';
// The classic chrome/ release gate is authoritative. The retired v4.0.0 verifier remains in git history (575cd4e2 / v4.0.1).
require('./classic-build.cjs')(true);
require('../tests/ug-packed-cache.test.cjs');
