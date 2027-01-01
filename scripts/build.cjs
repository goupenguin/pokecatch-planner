#!/usr/bin/env node
'use strict';
// The classic chrome/ tree is authoritative. The retired v4.0.0 shell build remains in git history (575cd4e2 / v4.0.1).
require('./classic-build.cjs')(false);
