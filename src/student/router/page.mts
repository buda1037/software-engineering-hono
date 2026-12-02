// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type Pageable } from '../service/pageable.mts';

export function createPage<T>(
    { content, totalElements }: { content: T[]; totalElements: number },
    { number, size }: Pageable,
) {
    return {
        content,
        page: {
            size,
            number,
            totalElements,
            totalPages: Math.ceil(totalElements / size),
        },
    };
}
