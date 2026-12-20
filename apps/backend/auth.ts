import { randomBytes } from "node:crypto";
import { argon2id, argon2Verify } from "hash-wasm";
import jwt from "jsonwebtoken";
import type { CookieOptions, Request, Response, NextFunction } from "express";

const JWT_SECRET = process.env.JWT_SECRET!;

export const COOKIE_NAME = "interview_session";

export const cookieOptions: CookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
};

export function hashPassword(password: string) {
    // Same algorithm and settings as Bun.password.hash, so older accounts keep working
    return argon2id({
        password,
        salt: randomBytes(16),
        parallelism: 1,
        iterations: 2,
        memorySize: 65536,
        hashLength: 32,
        outputType: "encoded",
    });
}

export function verifyPassword(password: string, hash: string) {
    return argon2Verify({ password, hash });
}

// Used to keep login's timing similar whether or not the account exists,
// so response time doesn't leak which branch was taken.
export const DUMMY_HASH = await hashPassword("dummy-password-for-timing");

type TokenPayload = { sub: string; email: string };

export function signToken(payload: TokenPayload) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): TokenPayload | null {
    try {
        return jwt.verify(token, JWT_SECRET) as TokenPayload;
    } catch {
        return null;
    }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
    const token = req.cookies?.[COOKIE_NAME];
    const payload = token ? verifyToken(token) : null;

    if (!payload) {
        res.status(401).json({ message: "Unauthorized" });
        return;
    }

    req.userId = payload.sub;
    next();
}
