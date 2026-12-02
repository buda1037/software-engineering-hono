// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { Hono } from 'hono';
import { findAll } from '../service/student-service.mts';

export const router = new Hono();

router.get('/', (c) => c.json(findAll()));
