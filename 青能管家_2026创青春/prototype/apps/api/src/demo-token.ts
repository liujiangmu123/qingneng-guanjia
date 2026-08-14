import { createHmac, timingSafeEqual } from "node:crypto";
import type { DemoRole } from "./model.js";

/*
 * 演示令牌（Demo Token）
 *
 * 使用 Node 内置 crypto 的 HMAC-SHA256 在内存中签发，仅用于比赛演示的
 * 角色边界展示：
 * - 无真实账号与密码，不连接任何真实用户体系；
 * - 默认密钥为公开的演示常量，不提供生产级安全性；
 * - 令牌格式：demo1.<base64url(payload)>.<base64url(hmac)>。
 */

export const DEMO_TOKEN_PREFIX = "demo1";
/** 演示令牌默认有效期：12 小时（足够覆盖一次路演）。 */
export const DEMO_TOKEN_DEFAULT_TTL_SECONDS = 12 * 60 * 60;

const DEMO_USER_ID_REGEX = /^[a-zA-Z0-9_-]{3,64}$/;

export interface DemoTokenPayload {
  v: 1;
  typ: "demo";
  role: DemoRole;
  userId: string;
  /** 签发时间（Unix 秒）。 */
  iat: number;
  /** 过期时间（Unix 秒）。 */
  exp: number;
}

export interface IssuedDemoToken {
  token: string;
  role: DemoRole;
  userId: string;
  issuedAt: string;
  expiresAt: string;
  expiresInSeconds: number;
}

export type DemoTokenVerification =
  | { ok: true; payload: DemoTokenPayload }
  | { ok: false; reason: "malformed" | "signature" | "expired" };

function demoSecret(): string {
  const configured = process.env.DEMO_TOKEN_SECRET;
  return configured === undefined || configured === ""
    ? "qingneng-guanjia-demo-secret"
    : configured;
}

function sign(payloadSegment: string): string {
  return createHmac("sha256", demoSecret())
    .update(payloadSegment)
    .digest("base64url");
}

export function issueDemoToken(input: {
  role: DemoRole;
  userId: string;
  ttlSeconds?: number;
  nowMs?: number;
}): IssuedDemoToken {
  const ttlSeconds = input.ttlSeconds ?? DEMO_TOKEN_DEFAULT_TTL_SECONDS;
  const issuedAtSeconds = Math.floor((input.nowMs ?? Date.now()) / 1000);
  const payload: DemoTokenPayload = {
    v: 1,
    typ: "demo",
    role: input.role,
    userId: input.userId,
    iat: issuedAtSeconds,
    exp: issuedAtSeconds + ttlSeconds,
  };
  const payloadSegment = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  return {
    token: `${DEMO_TOKEN_PREFIX}.${payloadSegment}.${sign(payloadSegment)}`,
    role: input.role,
    userId: input.userId,
    issuedAt: new Date(issuedAtSeconds * 1000).toISOString(),
    expiresAt: new Date(payload.exp * 1000).toISOString(),
    expiresInSeconds: ttlSeconds,
  };
}

function isDemoTokenPayload(value: unknown): value is DemoTokenPayload {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    candidate.v === 1 &&
    candidate.typ === "demo" &&
    (candidate.role === "student" || candidate.role === "admin") &&
    typeof candidate.userId === "string" &&
    DEMO_USER_ID_REGEX.test(candidate.userId) &&
    typeof candidate.iat === "number" &&
    Number.isFinite(candidate.iat) &&
    typeof candidate.exp === "number" &&
    Number.isFinite(candidate.exp)
  );
}

export function verifyDemoToken(
  token: string,
  nowMs = Date.now(),
): DemoTokenVerification {
  const parts = token.split(".");
  const prefix = parts[0];
  const payloadSegment = parts[1];
  const signatureSegment = parts[2];
  if (
    parts.length !== 3 ||
    prefix !== DEMO_TOKEN_PREFIX ||
    payloadSegment === undefined ||
    payloadSegment === "" ||
    signatureSegment === undefined ||
    signatureSegment === ""
  ) {
    return { ok: false, reason: "malformed" };
  }

  const expected = Buffer.from(sign(payloadSegment), "utf8");
  const provided = Buffer.from(signatureSegment, "utf8");
  if (
    expected.length !== provided.length ||
    !timingSafeEqual(expected, provided)
  ) {
    return { ok: false, reason: "signature" };
  }

  let payload: unknown;
  try {
    payload = JSON.parse(
      Buffer.from(payloadSegment, "base64url").toString("utf8"),
    );
  } catch {
    return { ok: false, reason: "malformed" };
  }
  if (!isDemoTokenPayload(payload)) {
    return { ok: false, reason: "malformed" };
  }
  if (payload.exp * 1000 <= nowMs) {
    return { ok: false, reason: "expired" };
  }
  return { ok: true, payload };
}
