// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { Hono } from 'hono';

export const app = new Hono();

app.get('/', (c) => c.json({ msg: 'Hello World' }));
