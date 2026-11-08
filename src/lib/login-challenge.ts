import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';

import { type NextRequest, NextResponse } from 'next/server';

import { clientIp } from '@/lib/client-ip';
import { TurnstileService } from '@/lib/services/TurnstileService';

/** Where the challenge lives, where a failed one lands, and what it protects. */
export const LOGIN_CHALLENGE_PATH = '/login-challenge';
export const LOGIN_CHALLENGE_FAILED_PATH = '/login-challenge/failed';
export const ADMIN_LOGIN_PATH = '/admin/login';
export const ADMIN_LOGIN_API_PATH = '/api/users/login';

/** The signed pass a solved challenge sets. The proxy checks it on the login page and the login request. */
export const LOGIN_CHALLENGE_COOKIE = 'login-challenge';
export const LOGIN_CHALLENGE_TTL_SECONDS = 10 * 60;

/** A fresh Turnstile token in place of the cookie, for a client with no browser session (the e2e run). */
export const TURNSTILE_TOKEN_HEADER = 'x-turnstile-token';

const LOGIN_CHALLENGE_REQUIRED = `Complete the login challenge at ${LOGIN_CHALLENGE_PATH} first.`;
const PASS = /^(\d+)\.([a-f0-9]{64})$/;

const sign = (expiresAt: number, secret: string): string =>
  createHmac('sha256', secret).update(String(expiresAt)).digest('hex');

/**
 * `<expiry in ms>.<hmac of the expiry>`, signed with Payload's secret. `null`
 * without a secret, so nothing ever passes unsigned.
 */
export const issueLoginPass = (now: number = Date.now()): string | null => {
  const secret = process.env.PAYLOAD_SECRET;

  if (!secret) {
    return null;
  }

  const expiresAt = now + LOGIN_CHALLENGE_TTL_SECONDS * 1000;

  return `${expiresAt}.${sign(expiresAt, secret)}`;
};

/** True for a pass this server issued that has not expired. Signatures compare in constant time. */
export const isValidLoginPass = (value: string | undefined, now: number = Date.now()): boolean => {
  const secret = process.env.PAYLOAD_SECRET;
  const match = value === undefined ? null : PASS.exec(value);

  if (!secret || match === null) {
    return false;
  }

  const [, expiry = '', signature = ''] = match;
  const expiresAt = Number(expiry);

  if (!(expiresAt > now)) {
    return false;
  }

  return timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(sign(expiresAt, secret), 'hex'));
};

/** One cookie's value from a `Cookie` header. */
const cookieValue = (header: string | null, name: string): string | undefined =>
  header
    ?.split(';')
    .map((pair) => pair.trim())
    .find((pair) => pair.startsWith(`${name}=`))
    ?.slice(name.length + 1);

/**
 * Keeps the admin login behind the challenge. Without a pass, the login page
 * is sent to the challenge and the login request is refused, unless it carries
 * a Turnstile token Cloudflare accepts. `null` lets the request through.
 */
export const guardAdminLogin = async (request: NextRequest): Promise<NextResponse | null> => {
  const { pathname } = request.nextUrl;
  const isLoginPage = request.method === 'GET' && pathname === ADMIN_LOGIN_PATH;
  const isLoginRequest = request.method === 'POST' && pathname === ADMIN_LOGIN_API_PATH;

  if (!isLoginPage && !isLoginRequest) {
    return null;
  }

  if (isValidLoginPass(cookieValue(request.headers.get('cookie'), LOGIN_CHALLENGE_COOKIE))) {
    return null;
  }

  if (isLoginPage) {
    return NextResponse.redirect(new URL(LOGIN_CHALLENGE_PATH, request.url));
  }

  const token = request.headers.get(TURNSTILE_TOKEN_HEADER);

  if (token && (await TurnstileService.verify(token, clientIp(request.headers)))) {
    return null;
  }

  // The shape Payload's login form reads its error message from.
  return NextResponse.json({ errors: [{ message: LOGIN_CHALLENGE_REQUIRED }] }, { status: 403 });
};
