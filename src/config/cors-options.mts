// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

export const corsOptions = {
    // Access-Control-Allow-Origin
    origin: [
        'https://localhost:4200', // Angular
        'https://localhost:5173', // Vite
        'https://localhost:8843', // Keycloak
    ],

    // Access-Control-Allow-Methods
    // QUERY for /auth/token and /dev/db_populate
    allowMethods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'QUERY'],

    // Access-Control-Allow-Headers
    allowHeaders: [
        'Origin',
        'Accept',
        'Content-Type',
        'Authorization',
        'Allow',
        'Content-Length',
        'Date',
        'If-Match',
        'If-None-Match',
        'sec-fetch-mode',
        'sec-fetch-site',
        'sec-fetch-dest',
    ],

    // Access-Control-Max-Age: 24 hours
    maxAge: 86_400,

    // Access-Control-Expose-Headers
    exposeHeaders: [
        'Content-Type',
        'Content-Length',
        'ETag',
        'Location',
        'Date',
        'Last-Modified',
        'Access-Control-Allow-Origin',
        'Strict-Transport-Security',
        'X-Content-Type-Options',
    ],
};
