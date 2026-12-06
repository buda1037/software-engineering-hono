// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

// Lets every request through as admin, for unit tests that check other things.
// The role checks themselves are tested in src/security.

import { type User } from '../../src/security/roles-required.mts';
import { defineMiddleware } from 'hono/factory';

export const rolesRequired = () =>
    defineMiddleware<{ Variables: { user: User } }>(async (c, next) => {
        c.set('user', { username: 'admin', roles: ['admin'] });
        await next();
    });
