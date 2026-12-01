import crypto from "node:crypto";

const SESSION_HOURS = 8;
const DEVELOPMENT_SECRET = "beeba-boys-development-secret-change-me";
const DEFAULT_PASSWORD = "beebaboys2026";

export const SESSION_COOKIE = "beeba_admin_session";

export function validateProductionConfig(env = process.env) {
  if (env.NODE_ENV !== "production") return;

  const problems = [];
  const secret = String(env.ADMIN_SESSION_SECRET || "");

  if (!secret || secret === DEVELOPMENT_SECRET || secret.length < 32) {
    problems.push(
      "ADMIN_SESSION_SECRET must be a unique value of at least 32 characters.",
    );
  }

  const hasHash = Boolean(env.ADMIN_PASSWORD_HASH);
  const hasSafePassword =
    Boolean(env.ADMIN_PASSWORD) && env.ADMIN_PASSWORD !== DEFAULT_PASSWORD;

  if (!hasHash && !hasSafePassword) {
    problems.push(
      "ADMIN_PASSWORD_HASH (or a non-default ADMIN_PASSWORD) must be set in production.",
    );
  }

  if (problems.length) {
    throw new Error(
      `Invalid production configuration:\n- ${problems.join("\n- ")}`,
    );
  }
}

const config = () => ({
  username: process.env.ADMIN_USERNAME || "admin",
  password: process.env.ADMIN_PASSWORD || "beebaboys2026",
  passwordHash: process.env.ADMIN_PASSWORD_HASH || "",
  secret:
    process.env.ADMIN_SESSION_SECRET ||
    "beeba-boys-development-secret-change-me",
});

const signature = (payload, secret) =>
  crypto.createHmac("sha256", secret).update(payload).digest("base64url");

const safeEqual = (left, right) => {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("base64url");
  const hash = crypto.scryptSync(String(password), salt, 64).toString(
    "base64url",
  );

  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password) {
  const { password: plain, passwordHash } = config();

  if (passwordHash) {
    const [scheme, salt, hash] = passwordHash.split("$");
    if (scheme !== "scrypt" || !salt || !hash) return false;

    const candidate = crypto
      .scryptSync(String(password), salt, 64)
      .toString("base64url");

    return safeEqual(candidate, hash);
  }

  return safeEqual(String(password ?? ""), plain);
}

export function createToken(username) {
  const { secret } = config();
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      exp: Date.now() + SESSION_HOURS * 60 * 60 * 1000,
    }),
  ).toString("base64url");

  return `${payload}.${signature(payload, secret)}`;
}

export function verifyToken(token) {
  if (typeof token !== "string") return null;

  const [payload, provided] = token.split(".");
  if (!payload || !provided) return null;

  const { secret } = config();
  const expected = signature(payload, secret);

  if (!safeEqual(provided, expected)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );

    if (!decoded.sub || !decoded.exp || decoded.exp < Date.now()) return null;

    return decoded;
  } catch {
    return null;
  }
}

export function checkCredentials(username, password) {
  const expected = config();

  const userMatch = safeEqual(username ?? "", expected.username);
  const passMatch = verifyPassword(password);

  return userMatch && passMatch;
}

export function parseCookies(header = "") {
  const cookies = {};

  for (const part of String(header).split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;

    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!key) continue;

    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }

  return cookies;
}

const cookieSecure = () =>
  process.env.NODE_ENV === "production" || process.env.COOKIE_SECURE === "true";

export function setSessionCookie(res, token) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/",
    `Max-Age=${SESSION_HOURS * 60 * 60}`,
    "HttpOnly",
    "SameSite=Lax",
  ];

  if (cookieSecure()) parts.push("Secure");

  res.append("Set-Cookie", parts.join("; "));
}

export function clearSessionCookie(res) {
  const parts = [
    `${SESSION_COOKIE}=`,
    "Path=/",
    "Max-Age=0",
    "HttpOnly",
    "SameSite=Lax",
  ];

  if (cookieSecure()) parts.push("Secure");

  res.append("Set-Cookie", parts.join("; "));
}

export function readSessionToken(req) {
  const header = req.get("authorization") || "";
  if (header.startsWith("Bearer ")) return header.slice(7);

  const cookies = parseCookies(req.get("cookie") || "");
  return cookies[SESSION_COOKIE] || null;
}

export function requireAuth(req, res, next) {
  const session = verifyToken(readSessionToken(req));

  if (!session) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  req.admin = session;
  return next();
}
