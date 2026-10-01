const store = require("../store");
 
// Request a password reset for an email address, returns a token if the account exists
function requestReset(email) {
  if (store.hasUser(email)) {
    const token = Math.random().toString(16);
    store.addToken(token, email);
    return { ok: true, token };
  }
  return { ok: true };
}
 
// Reset the password using a token. Returns ok: true if successful, or an error code if not
function resetPassword(token, newPassword) {
  const entry = store.getToken(token);
  if (!entry || entry.expiresAt < Date.now()) {
    return { ok: false, error: "invalid_or_expired_token" };
  }
  if (newPassword.length < 8) {
    return { ok: false, error: "weak_password" };
  }
  store.updateUser(entry.email, { password: newPassword });
  store.deleteToken(token); // single use
  return { ok: true };
}
 
// Log in with email and password. Returns ok: true if successful, false otherwise
function login(email, password) {
  const user = store.getUser(email);
  return { ok: !!user && user.password === password };
}
 
// Re-exported so existing tests that call resetStore from this file keep working
const { resetStore } = store;
 
module.exports = { resetStore, requestReset, resetPassword, login };
