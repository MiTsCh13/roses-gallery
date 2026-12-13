import { describe, expect, it, vi } from "vitest";

import { FakeMailer, MailerError, PostmarkMailer } from "./mailer";

describe("FakeMailer", () => {
  it("collects mails and finds the latest per recipient case-insensitively", async () => {
    const mailer = new FakeMailer();
    await mailer.send({ to: "a@x.de", subject: "1", text: "eins" });
    await mailer.send({ to: "A@x.de", subject: "2", text: "zwei" });
    expect(mailer.lastTo("a@X.de")?.text).toBe("zwei");
    expect(mailer.lastTo("b@x.de")).toBeUndefined();
  });

  it("rejects the reserved bounce domain so failures can be tested", async () => {
    const mailer = new FakeMailer();
    await expect(
      mailer.send({ to: "x@bounce.invalid", subject: "1", text: "eins" }),
    ).rejects.toBeInstanceOf(MailerError);
    expect(mailer.outbox).toHaveLength(0);
  });
});

describe("PostmarkMailer", () => {
  it("posts to Postmark with the server token", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    const mailer = new PostmarkMailer("tok", "Rose <hi@rose.de>", fetchMock);
    await mailer.send({ to: "a@x.de", subject: "S", text: "T" });

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://api.postmarkapp.com/email");
    expect(
      (init.headers as Record<string, string>)["X-Postmark-Server-Token"],
    ).toBe("tok");
    expect(JSON.parse(init.body as string)).toMatchObject({
      From: "Rose <hi@rose.de>",
      To: "a@x.de",
      Subject: "S",
      TextBody: "T",
    });
  });

  it("passes a reply-to address to Postmark", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    const mailer = new PostmarkMailer("tok", "hi@rose.de", fetchMock);
    await mailer.send({
      to: "a@x.de",
      subject: "S",
      text: "T",
      replyTo: "b@y.de",
    });
    const [, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(JSON.parse(init.body as string).ReplyTo).toBe("b@y.de");
  });

  it("throws when Postmark rejects the request", async () => {
    const mailer = new PostmarkMailer(
      "tok",
      "hi@rose.de",
      async () => new Response("no", { status: 401 }),
    );
    await expect(
      mailer.send({ to: "a@x.de", subject: "S", text: "T" }),
    ).rejects.toThrow(/401/);
  });

  it("reports Postmark's error code and message without the recipient", async () => {
    const mailer = new PostmarkMailer(
      "tok",
      "hi@rose.de",
      async () =>
        new Response(
          JSON.stringify({
            ErrorCode: 412,
            Message:
              "While your account is pending approval, all recipients must share the same domain as the 'From' address. Recipient a@x.de is not allowed.",
          }),
          { status: 422 },
        ),
    );
    const error = await mailer
      .send({ to: "a@x.de", subject: "S", text: "T" })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(MailerError);
    expect((error as MailerError).providerCode).toBe(412);
    expect((error as Error).message).toMatch(
      /422.*ErrorCode 412.*pending approval/,
    );
    expect((error as Error).message).not.toContain("a@x.de");
  });
});
