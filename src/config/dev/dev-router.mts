// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { Hono } from 'hono';
import { populate } from './db-populate.mts';
import { rolesRequired } from '../../security/roles-required.mts';

export const router = new Hono();

router.query('/db_populate', rolesRequired('admin'), async (c) => {
    await populate();
    return c.json({ db_populate: 'ok' });
});
