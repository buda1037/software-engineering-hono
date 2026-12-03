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
    { detail, errors }: { detail?: string; errors?: unknown[] } = {},
): Response => {
    const problem: ProblemDetails = {
        type: 'about:blank',
        title: STATUS_CODES[status] ?? 'Error',
        status,
    };
    if (detail !== undefined) {
        problem.detail = detail;
    }
    if (errors !== undefined) {
        problem.errors = errors;
    }

    const response = c.json(problem, status);
    response.headers.set('Content-Type', 'application/problem+json');
    return response;
};
