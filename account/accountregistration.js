const store = require("../store");

const TOKEN_TTL_MS = 15 * 60 * 1000; // Token expires in 15 minutes

// token -> { email, password, expiresAt }
const pending = new Map();

// Simulated mailer
// The outbox lets tests read the "sent" token
const outbox = [];
function sendVerificationEmail(email, token) {
  outbox.push({email, token });
}

// Step 1: start registration and send the verification email.
function registerAccount(email, password) {
  if (store.hasUser(email)) {
    return { ok: false, error: "User already exists" };
  }

  // Delete older pending tokens for this email so only the newest link is valid
  for (const [t, p] of pending) {
    if (p.email === email) pending.delete(t);
  }

  const token = Math.random().toString(16);
  pending.set(token, {
    email,
    password,
    expiresAt: Date.now() + TOKEN_TTL_MS,
  });

  sendVerificationEmail(email, token);
  return { ok: true, pendingVerification: true };
}

// Step 2: the user clicks the link; the account is created.
function verifyEmail(token) {
  const entry = pending.get(token);
  if (!entry) {
    return { ok: false, error: "Invalid token" };
  }

  // Tokens are single-use, so remove it 
  pending.delete(token);

  if (Date.now() > entry.expiresAt) {
    return { ok: false, error: "Token expired" };
  }
  if (store.hasUser(entry.email)) {
    return { ok: false, error: "User already exists" };
  }

  store.addUser(entry.email, entry.password);
  return { ok: true };
}

module.exports = { registerAccount, verifyEmail, outbox };