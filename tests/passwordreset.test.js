const { resetStore, requestReset, resetPassword, login } = require("../account/passwordreset.js");

const EMAIL = "example@gmail.com";
const OLD_PASSWORD = "oldpassword";
const NEW_PASSWORD = "newpassword";

beforeEach(() => resetStore()); // fresh state for every test

test("Log in with new password", () => {
  // Request a reset for an existing account -> a token is returned
  const { token } = requestReset(EMAIL);

  // A valid token and a password of 8+ characters should reset successfully
  expect(resetPassword(token, NEW_PASSWORD).ok).toBe(true);

  // After the reset, the new password should log in successfully
  expect(login(EMAIL, NEW_PASSWORD).ok).toBe(true);

  // The old password should no longer work
  expect(login(EMAIL, OLD_PASSWORD).ok).toBe(false);
});

test("unknown email gets the same response but no token", () => {
  // Request a reset for an unknown account -> no token is returned 
  const result = requestReset("nobody@example.com");
  expect(result.token).toBeUndefined();
});

test("token can only be used once", () => {
  // Request a reset for an existing account -> a token is returned 
  const { token } = requestReset(EMAIL);

  expect(resetPassword(token, NEW_PASSWORD).ok).toBe(true); // Token first use passes

  expect(resetPassword(token, "differentNewPassword").ok).toBe(false); // Token second use fails
});

test("invalid token is rejected", () => {
  // Invalid token is rejected for password reset
  expect(resetPassword("invalidToken", NEW_PASSWORD).error).toBe("invalid_or_expired_token");
});

test("weak password is rejected and old password still works", () => {
  const { token } = requestReset(EMAIL);
  expect(resetPassword(token, "shortPW").error).toBe("weak_password");
  expect(login(EMAIL, OLD_PASSWORD).ok).toBe(true);
});

test("expired token is rejected", () => {
  jest.useFakeTimers();
  const { token } = requestReset(EMAIL);
  jest.advanceTimersByTime(15 * 60 * 1000 + 1); // 1 second past the 15 minute window
  expect(resetPassword(token, NEW_PASSWORD).ok).toBe(false); // Token is expired
  jest.useRealTimers();
});