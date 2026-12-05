// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { defineConfig } from 'vitest/config';

// https://vitest.dev/config
export default defineConfig({
    test: {
        projects: [
            {
                test: {
                    name: 'unit',
                    // All tests next to the code. They need no server or database.
                    include: ['src/**/*.test.mts'],
                },
            },
            {
                test: {
                    name: 'integration',
                    // Tests against the running server and database.
                    include: ['test/integration/**/*.test.mts'],
                    globalSetup: './test/integration/setup.global.mts',
                },
            },
        ],
    },
});
