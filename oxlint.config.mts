// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { defineConfig } from 'oxlint';

export default defineConfig({
    // Keep compiler diagnostics in the existing pnpm run tsc check.
    options: { typeAware: true },
    rules: {
        'typescript/no-floating-promises': ['error', { ignoreIIFE: true }],
    },
});
