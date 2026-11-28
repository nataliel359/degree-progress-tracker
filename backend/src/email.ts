import nodemailer, { Transporter } from "nodemailer";

import { config } from "./config";

export class EmailConfigurationError extends Error {
  constructor() {
    super("Password reset email is not configured");
    this.name = "EmailConfigurationError";
  }
}

let transporter: Transporter | undefined;

export function getMailTransport(): Transporter {
  if (!config.smtpHost || !config.smtpFrom) {
    throw new EmailConfigurationError();
  }
  if (Boolean(config.smtpUser) !== Boolean(config.smtpPassword)) {
    throw new EmailConfigurationError();
  }

  transporter ??= nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpSecure,
    ...(config.smtpUser && config.smtpPassword
      ? { auth: { user: config.smtpUser, pass: config.smtpPassword } }
      : {}),
  });
  return transporter;
}

export async function sendPasswordResetEmail(
  recipient: string,
  resetUrl: string,
  transport: Transporter,
): Promise<void> {
  await transport.sendMail({
    from: config.smtpFrom,
    to: recipient,
    subject: "Reset your Degree Progress Tracker password",
    text: [
      "A password reset was requested for your Degree Progress Tracker account.",
      "",
      `Use this one-time link within 30 minutes: ${resetUrl}`,
      "",
      "If you did not request this, you can ignore this message.",
    ].join("\n"),
  });
}
