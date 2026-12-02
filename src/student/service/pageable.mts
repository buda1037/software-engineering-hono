// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { z } from 'zod';

const positiveInteger = z.string().regex(/^\d+$/u).transform(Number).pipe(z.int().min(1));

const pageableSchema = z.object({
    page: positiveInteger.default(1),
    size: positiveInteger.pipe(z.number().max(100)).default(5),
});

export type Pageable = {
    readonly number: number;
    readonly size: number;
};

export const createPageable = (query: {
    page?: string | undefined;
    size?: string | undefined;
}): Pageable | undefined => {
    const result = pageableSchema.safeParse(query);
    if (!result.success) {
        return undefined;
    }

    return { number: result.data.page - 1, size: result.data.size };
};
