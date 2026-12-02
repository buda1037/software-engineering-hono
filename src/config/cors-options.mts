// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

export const corsOptions = {
    origin: ['https://localhost:4200', 'https://localhost:5173', 'https://localhost:8843'],
    allowMethods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE'],
    allowHeaders: ['Accept', 'Content-Type', 'Authorization', 'If-Match', 'If-None-Match'],
};
