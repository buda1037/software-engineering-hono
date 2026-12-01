// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { defineConfig } from 'oxlint';

export default defineConfig({
    plugins: ['typescript', 'import', 'node', 'promise'],

    // Start with correctness and suspicious code. The broader course categories
    // are deferred while the API is small. Oxfmt handles formatting in CI.
    categories: {
        correctness: 'error',
        suspicious: 'error',
    },

    // The existing tsc command reports compiler errors separately.
    options: {
        typeAware: true,
        reportUnusedDisableDirectives: 'error',
    },

    rules: {
        'typescript/no-floating-promises': ['error', { ignoreIIFE: true }],
        'typescript/consistent-type-imports': 'error',
        'import/no-commonjs': 'error',
        'node/handle-callback-err': 'error',
        'promise/prefer-catch': 'error',
        eqeqeq: 'error',
        curly: ['error', 'all'],
    },
});
