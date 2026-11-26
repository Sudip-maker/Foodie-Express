import db from "../database/database.js";

// Password security settings
const ITERATIONS = 310000;

// Convert bytes into a safe text format
function encodeBase64(bytes) {
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

// Create a secure password hash
async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: ITERATIONS,
      hash: "SHA-256"
    },
    key,
    256
  );

  return `pbkdf2$${ITERATIONS}$${encodeBase64(salt)}$${encodeBase64(new Uint8Array(hash))}`;
}

// Check whether a password is correct
async function verifyPassword(password, storedHash) {
  const [algorithm, iterations, saltText, originalHash] =
    storedHash.split("$");

  if (algorithm !== "pbkdf2") return false;

  const decode = (value) => {
    const base64 = value
      .replaceAll("-", "+")
      .replaceAll("_", "/");

    const binary = atob(
      base64 + "=".repeat((4 - base64.length % 4) % 4)
    );

    return Uint8Array.from(binary, char => char.charCodeAt(0));
  };

  const salt = decode(saltText);

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const result = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: Number(iterations),
      hash: "SHA-256"
    },
    key,
    256
  );

  return encodeBase64(new Uint8Array(result)) === originalHash;
}

// Create a user account
export async function createUser(username, password, role = "customer") {
  if (!username || !password || password.length < 8) {
    throw new Error("Username and password are required. Password must be at least 8 characters.");
  }

  if (!["admin", "customer"].includes(role)) {
    throw new Error("Invalid user role.");
  }

  const passwordHash = await hashPassword(password);

  db.prepare(`
    INSERT INTO users (username, password_hash, role)
    VALUES (?, ?, ?)
  `).run(username.trim(), passwordHash, role);

  return true;
}

// Check login details
export async function authenticateUser(username, password) {
  const user = db.prepare(`
    SELECT * FROM users WHERE username = ?
  `).get(username.trim());

  if (!user) return null;

  const valid = await verifyPassword(password, user.password_hash);

  if (!valid) return null;

  return {
    user_id: user.user_id,
    username: user.username,
    role: user.role
  };
}

// Create a login session
export async function createSession(userId) {
  const token = encodeBase64(
    crypto.getRandomValues(new Uint8Array(32))
  );

  const tokenHash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token)
  );

  const hashText = encodeBase64(new Uint8Array(tokenHash));

  const expiresAt = new Date(
    Date.now() + 24 * 60 * 60 * 1000
  ).toISOString();

  db.prepare(`
    INSERT INTO sessions (user_id, token_hash, expires_at)
    VALUES (?, ?, ?)
  `).run(userId, hashText, expiresAt);

  return token;
}

// Find a logged-in user
export async function getUserFromSession(token) {
  if (!token) return null;

  const tokenHash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token)
  );

  const hashText = encodeBase64(new Uint8Array(tokenHash));

  const user = db.prepare(`
    SELECT users.user_id, users.username, users.role
    FROM sessions
    JOIN users ON sessions.user_id = users.user_id
    WHERE sessions.token_hash = ?
    AND sessions.expires_at > ?
  `).get(hashText, new Date().toISOString());

  return user || null;
}

// Log out and remove a session
export async function deleteSession(token) {
  if (!token) return;

  const tokenHash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token)
  );

  const hashText = encodeBase64(new Uint8Array(tokenHash));

  db.prepare(`
    DELETE FROM sessions WHERE token_hash = ?
  `).run(hashText);
}