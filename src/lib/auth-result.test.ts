import { describe, expect, it } from "vitest";

import { authErrorFromUrl } from "./auth-result";

describe("authErrorFromUrl", () => {
  it("returns the Auth.js error type", () => {
    expect(
      authErrorFromUrl("https://roses-gallery.app/login?error=EmailSignin"),
    ).toBe("EmailSignin");
    expect(authErrorFromUrl("/api/auth/error?error=Configuration")).toBe(
      "Configuration",
    );
  });

  it("returns null for a successful sign-in", () => {
    expect(
      authErrorFromUrl(
        "https://roses-gallery.app/api/auth/verify-request?provider=email&type=email",
      ),
    ).toBeNull();
    expect(authErrorFromUrl(undefined)).toBeNull();
  });
});
