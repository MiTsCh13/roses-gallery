import { serverEnv } from "@/lib/env";

export type Mail = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  /** Antwortadresse, z. B. die Absender:in eines Kontaktformulars. */
  replyTo?: string;
};

export interface Mailer {
  send(mail: Mail): Promise<void>;
}

/** Reserved TLD: the fake mailer rejects these so E2E can test failures. */
export const FAKE_BOUNCE_DOMAIN = "@bounce.invalid";

export class FakeMailer implements Mailer {
  readonly outbox: Mail[] = [];

  async send(mail: Mail) {
    if (mail.to.toLowerCase().endsWith(FAKE_BOUNCE_DOMAIN)) {
      throw new MailerError(422, 406, "Inactive recipient (fake)");
    }
    this.outbox.push(mail);
  }

  lastTo(to: string): Mail | undefined {
    return this.outbox.findLast((m) => m.to.toLowerCase() === to.toLowerCase());
  }
}

/**
 * Versand fehlgeschlagen. Enthält Postmarks `ErrorCode`/`Message` (z. B. 412
 * „Konto noch nicht freigegeben“, 400 „Absender nicht bestätigt“), aber nie
 * Empfänger oder Inhalt, damit die Meldung gefahrlos ins Log/Sentry darf.
 */
export class MailerError extends Error {
  constructor(
    readonly status: number,
    readonly providerCode?: number,
    providerMessage?: string,
  ) {
    super(
      `Postmark request failed with status ${status}` +
        (providerCode !== undefined ? ` (ErrorCode ${providerCode})` : "") +
        (providerMessage ? `: ${providerMessage}` : ""),
    );
    this.name = "MailerError";
  }
}

async function readPostmarkError(res: Response) {
  try {
    const body = (await res.json()) as {
      ErrorCode?: unknown;
      Message?: unknown;
    };
    return {
      code: typeof body.ErrorCode === "number" ? body.ErrorCode : undefined,
      // Postmark nennt in manchen Meldungen die Empfängeradresse.
      message:
        typeof body.Message === "string"
          ? body.Message.replace(/[^\s@<>"']+@[^\s@<>"']+/g, "<email>").slice(
              0,
              300,
            )
          : undefined,
    };
  } catch {
    return { code: undefined, message: undefined };
  }
}

export class PostmarkMailer implements Mailer {
  constructor(
    private readonly token: string,
    private readonly from: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async send(mail: Mail) {
    const res = await this.fetchImpl("https://api.postmarkapp.com/email", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Postmark-Server-Token": this.token,
      },
      body: JSON.stringify({
        From: this.from,
        To: mail.to,
        Subject: mail.subject,
        TextBody: mail.text,
        ...(mail.html ? { HtmlBody: mail.html } : {}),
        ...(mail.replyTo ? { ReplyTo: mail.replyTo } : {}),
        MessageStream: "outbound",
      }),
    });
    if (!res.ok) {
      const { code, message } = await readPostmarkError(res);
      throw new MailerError(res.status, code, message);
    }
  }
}

const globalForMailer = globalThis as unknown as { mailer?: Mailer };

// Shared per process so the E2E mailbox endpoint sees what the auth route sent.
export function getMailer(): Mailer {
  if (globalForMailer.mailer) return globalForMailer.mailer;
  const env = serverEnv();
  const transport =
    env.MAIL_TRANSPORT ?? (env.POSTMARK_SERVER_TOKEN ? "postmark" : "fake");
  if (transport === "fake") {
    if (env.NODE_ENV === "production" && env.E2E_TEST_MODE !== "1") {
      throw new Error("The fake mailer must not be used in production.");
    }
    globalForMailer.mailer = new FakeMailer();
  } else {
    if (!env.POSTMARK_SERVER_TOKEN || !env.EMAIL_FROM) {
      throw new Error("POSTMARK_SERVER_TOKEN and EMAIL_FROM are required.");
    }
    globalForMailer.mailer = new PostmarkMailer(
      env.POSTMARK_SERVER_TOKEN,
      env.EMAIL_FROM,
    );
  }
  return globalForMailer.mailer;
}
