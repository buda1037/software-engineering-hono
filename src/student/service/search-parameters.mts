// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { z } from 'zod';

export const searchParametersSchema = z.strictObject({
    last_name: z.string().trim().min(1).optional(),
    email: z.email().optional(),
    study_program: z
        .enum(['WIRTSCHAFTSINFORMATIK', 'INTERNATIONALES_IT_BUSINESS', 'DATA_SCIENCE'])
        .optional(),
});

export type SearchParameters = z.infer<typeof searchParametersSchema>;
