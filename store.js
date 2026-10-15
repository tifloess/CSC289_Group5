const users = new Map();   // email -> { password, ...profile fields }
const tokens = new Map();  // token -> { email, expiresAt }

const TokenTTL = 15 * 60 * 1000; // reset tokens last 15 minutes

function resetStore() {
  users.clear();
  tokens.clear();
  users.set("example@gmail.com", { password: "oldpassword" });
}

// --- account helpers ---
function getUser(email) {
  return users.get(email);
}

function hasUser(email) {
  return users.has(email);
}

function addUser(email, data) {
  users.set(email, data);
}

function updateUser(email, changes) {
  const user = users.get(email);
  if (!user) return false;
  Object.assign(user, changes);
  return true;
}

// --- token helpers ---
function addToken(token, email, extra = {}) {
  tokens.set(token, { email, expiresAt: Date.now() + TokenTTL, ...extra });
}

function getToken(token) {
  return tokens.get(token);
}

function deleteToken(token) {
  tokens.delete(token);
}

function renameUser(oldEmail, newEmail) {
  const user = users.get(oldEmail);
  if (!user || users.has(newEmail)) return false;
  users.delete(oldEmail);
  user.email = newEmail;
  users.set(newEmail, user);
  for (const [token, entry] of tokens) {
    if (entry.email === oldEmail) tokens.delete(token);
  }
  return true;
}

module.exports = {
  resetStore,
  getUser, hasUser, addUser, updateUser, renameUser,
  addToken, getToken, deleteToken,
};