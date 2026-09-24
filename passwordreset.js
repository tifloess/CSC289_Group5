const users = new Map();   // email -> { password }
const tokens = new Map();  // token -> { email, expiresAt }

const TokenTTL = 15 * 60 * 1000; // Token lasts 15 minutes

function resetStore() {
  users.clear();
  tokens.clear();
  users.set("example@gmail.com", { password: "oldpassword" });
}

// Request a password reset for an email address, returns a token if the account exists
function requestReset(email) {
  if (users.has(email)) {
    const token = Math.random().toString(16);
    tokens.set(token, { email, expiresAt: Date.now() + TokenTTL });
    return { ok: true, token }; 
  }
  return { ok: true };
}

// Reset the password using a token. Returns ok: true if successful, or an error code if not
function resetPassword(token, newPassword) {
  const entry = tokens.get(token);
  if (!entry || entry.expiresAt < Date.now()) {
    return { ok: false, error: "invalid_or_expired_token" };
  }
  if (newPassword.length < 8) {
    return { ok: false, error: "weak_password" };
  }
  users.get(entry.email).password = newPassword;
  tokens.delete(token); // single use
  return { ok: true };
}

// Log in with email and password. Returns ok: true if succesful, false otherwise
function login(email, password) {
  const user = users.get(email);
  return { ok: !!user && user.password === password };
}

module.exports = { resetStore, requestReset, resetPassword, login };