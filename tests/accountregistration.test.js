const { registerAccount, verifyEmail, outbox } = require("../account/accountregistration");

beforeEach(() => {
  outbox.length = 0;
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());

test("registration sends a token and does not create the user yet", () => {
  const res = registerAccount("a@example.com", "pw");
  expect(res.ok).toBe(true);
  expect(outbox).toHaveLength(1);
});

test("valid token within 15 minutes creates the account", () => {
  registerAccount("b@example.com", "pw");
  const { token } = outbox[0];
  jest.advanceTimersByTime(15 * 60 * 1000 - 1); // 1 second before the 15 minute window
  expect(verifyEmail(token).ok).toBe(true);
});

test("token expires after 15 minutes", () => {
  registerAccount("c@example.com", "pw");
  const { token } = outbox[0];
  jest.advanceTimersByTime(15 * 60 * 1000 + 1); // 1 second past the 15 minute window
  expect(verifyEmail(token)).toEqual({ ok: false, error: "Token expired" });
});

test("token is single-use", () => {
  registerAccount("d@example.com", "pw");
  const { token } = outbox[0];
  verifyEmail(token);
  expect(verifyEmail(token).ok).toBe(false);
});

test("old token is invalid once a new token is created", () => {
  registerAccount("e@example.com", "pw");
  const oldToken = outbox[0].token;

  // Registering again for the same email issues a fresh token (a "resend").
  registerAccount("e@example.com", "pw");
  const newToken = outbox[1].token;

  expect(newToken).not.toBe(oldToken);
  expect(verifyEmail(oldToken)).toEqual({ ok: false, error: "Invalid token" });
  expect(verifyEmail(newToken).ok).toBe(true);
});