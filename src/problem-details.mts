// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type ContentfulStatusCode } from 'hono/utils/http-status';
import { type Context } from 'hono';
import { STATUS_CODES } from 'node:http';

// Problem details for HTTP APIs (RFC 9457)
export type ProblemDetails = {
    type: 'about:blank';
    title: string;
    status: ContentfulStatusCode;
    detail?: string;
    errors?: unknown[];
};

export const createProblemDetails = (
    c: Context,
    status: ContentfulStatusCode,
    extra: Pick<ProblemDetails, 'detail' | 'errors'> = {},
): Response => {
    const problem: ProblemDetails = {
        type: 'about:blank',
        title: STATUS_CODES[status] ?? 'Error',
        status,
        ...extra,
    };
    return c.json(problem, status, { 'Content-Type': 'application/problem+json' });
};
