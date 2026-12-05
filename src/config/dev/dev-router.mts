// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { Hono } from 'hono';
import { populate } from './db-populate.mts';

export const router = new Hono();

// Roles protect this route later, in the issue for roles.
router.query('/db_populate', async (c) => {
    await populate();
    return c.json({ db_populate: 'ok' });
});
