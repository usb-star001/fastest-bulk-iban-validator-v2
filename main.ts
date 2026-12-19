'use strict';
// Entrypoint trampoline: keep main.ts one line so Node's type-stripping
// transform stays trivial; the validator itself is plain CommonJS.
require('./core.cjs');
