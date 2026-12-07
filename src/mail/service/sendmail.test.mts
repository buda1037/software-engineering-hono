// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { config } from '../../config.mts';
import { sendmail } from '../sendmail.mts';

const { createTransport, sendMail } = vi.hoisted(() => ({
    createTransport: vi.fn(),
    sendMail: vi.fn(),
}));

vi.mock('nodemailer', () => ({ createTransport }));
vi.mock('../../logger/logger.mts', () => ({ getLogger: () => ({ warn: vi.fn() }) }));

vi.mock('../../config.mts', () => ({
    config: {
        nodeEnv: 'development',
        mail: {
            enabled: true,
            host: '127.0.0.1',
            port: 1025,
            from: 'hono@example.test',
            to: 'office@example.test',
        },
    },
}));

describe('sendmail', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        config.nodeEnv = 'development';
        config.mail.enabled = true;
        createTransport.mockReturnValue({ sendMail });
    });

    test('sends a plain text notification to the configured mailbox', async () => {
        // When
        await sendmail('New student', 'Student 1000 was created.');

        // Then
        expect(createTransport).toHaveBeenCalledWith(
            expect.objectContaining({ host: '127.0.0.1', port: 1025 }),
        );
        expect(sendMail).toHaveBeenCalledWith({
            from: 'hono@example.test',
            to: 'office@example.test',
            subject: 'New student',
            text: 'Student 1000 was created.',
        });
    });

    test('skips SMTP when mail is disabled', async () => {
        config.mail.enabled = false;

        await sendmail('New student', 'Student 1000 was created.');

        expect(createTransport).not.toHaveBeenCalled();
    });

    test('skips SMTP in test mode even when enabled', async () => {
        config.nodeEnv = 'test';

        await sendmail('New student', 'Student 1000 was created.');

        expect(createTransport).not.toHaveBeenCalled();
    });

    test('handles a failed send without throwing', async () => {
        sendMail.mockRejectedValueOnce(new Error('SMTP unavailable'));

        await expect(sendmail('New student', 'Student 1000 was created.')).resolves.toBeUndefined();
    });
});
