// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

// IDs are positive PostgreSQL integers, so 1abc or 0 are unknown IDs.
export const parseId = (id: string): number | undefined => {
    const number = Number(id);
    return /^\d+$/u.test(id) && number >= 1 && number <= 2_147_483_647 ? number : undefined;
};
