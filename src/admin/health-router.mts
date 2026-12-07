// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { Hono } from 'hono';
import { getLogger } from '../logger/logger.mts';
import { sql } from 'drizzle-orm';

// Liveness and readiness for Docker and similar tools. They need no token.
export const router = new Hono();

const logger = getLogger('health');

router.get('/liveness', (c) => c.json({ status: 'up' }));

// Ready means the server can also reach the database.
router.get('/readiness', async (c) => {
    const { db } = await import('../config/db.mts');
    try {
        await db.execute(sql`SELECT 1`);
    } catch (error) {
        logger.warn({ err: error }, 'Database not available');
        return c.json({ status: 'down' }, 503);
    }

    return c.json({ status: 'up' });
});
