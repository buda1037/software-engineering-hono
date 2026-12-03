// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

export class UniqueValueError extends Error {
    readonly field: string;

    constructor(field: string) {
        super(`The ${field} already exists.`);
        this.field = field;
    }
}
