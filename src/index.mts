// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { app } from './app.mts';
import { serve } from '@hono/node-server';

serve(app, (info) => {
    console.log(`Server running at http://localhost:${info.port}`);
});
