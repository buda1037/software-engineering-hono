// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { defineConfig } from 'oxfmt';

export default defineConfig({
    singleQuote: true,
    overrides: [
        {
            files: ['*.toml', '*.yml', '*.yaml'],
            options: { singleQuote: false },
        },
    ],
});
