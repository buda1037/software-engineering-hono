// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { config } from '../config.mts';
import { createTransport } from 'nodemailer';
import { getLogger } from '../logger/logger.mts';

const logger = getLogger('sendmail');
const smtpTimeout = 3000;

export const sendmail = async (subject: string, text: string) => {
    const { enabled, host, port, from, to } = config.mail;
    if (!enabled || config.nodeEnv === 'test') {
        return;
    }

    try {
        const transport = createTransport({
            host,
            port,
            secure: false,
            connectionTimeout: smtpTimeout,
            greetingTimeout: smtpTimeout,
            socketTimeout: smtpTimeout,
        });
        await transport.sendMail({ from, to, subject, text });
    } catch (error) {
        logger.warn({ err: error }, 'Could not send student notification');
    }
};
