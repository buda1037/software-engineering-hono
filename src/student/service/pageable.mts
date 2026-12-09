// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { z } from 'zod';

const positiveInteger = z.string().regex(/^\d+$/u).transform(Number).pipe(z.int().min(1));

// The URL counts pages from 1, the page number in the response from 0.
const pageableSchema = z
    .object({
        page: positiveInteger.default(1),
        size: positiveInteger.pipe(z.number().max(100)).default(5),
    })
    .transform(({ page, size }) => ({ number: page - 1, size }));

export type Pageable = z.infer<typeof pageableSchema>;

export const createPageable = (query: { page?: string | undefined; size?: string | undefined }) =>
    pageableSchema.safeParse(query).data;
