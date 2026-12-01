import { Router } from "express";

import {
  checkCredentials,
  clearSessionCookie,
  createToken,
  requireAuth,
  setSessionCookie,
} from "../auth.js";

const router = Router();
const attempts = new Map();

const cleanAttempts = () => {
  const now = Date.now();
  for (const [key, value] of attempts) {
    if (now - value.first > 15 * 60 * 1000) attempts.delete(key);
  }
};

router.post("/login", (req, res) => {
  cleanAttempts();

  const ip = req.ip || "unknown";
  const attempt = attempts.get(ip) || { count: 0, first: Date.now() };

  if (attempt.count >= 8) {
    return res
      .status(429)
      .json({ error: "Too many login attempts. Try again in 15 minutes." });
  }

  const { username, password } = req.body || {};

  if (!checkCredentials(username, password)) {
    attempt.count += 1;
    attempts.set(ip, attempt);

    return res.status(401).json({ error: "Invalid username or password." });
  }

  attempts.delete(ip);

  const token = createToken(username);
  setSessionCookie(res, token);

  return res.json({
    token,
    admin: { username },
  });
});

router.post("/logout", (req, res) => {
  clearSessionCookie(res);
  res.json({ message: "Signed out." });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ admin: { username: req.admin.sub } });
});

export default router;
