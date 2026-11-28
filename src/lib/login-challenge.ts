/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';

import { type NextRequest, NextResponse } from 'next/server';

import { TurnstileService } from '@/lib/services/TurnstileService';

/** Where the challenge lives, where a failed one lands, and the page it protects. */
export const LOGIN_CHALLENGE_PATH = '/login-challenge';
export const LOGIN_CHALLENGE_FAILED_PATH = '/login-challenge/failed';
export const ADMIN_LOGIN_PATH = '/admin/login';

/**
 * The signed pass a solved challenge sets. The proxy checks it on the login
 * page, and the Users collection on every login (`requireLoginChallenge`).
 */
export const LOGIN_CHALLENGE_COOKIE = 'login-challenge';
export const LOGIN_CHALLENGE_TTL_SECONDS = 10 * 60;

/** A fresh Turnstile token in place of the cookie, for a client with no browser session (the e2e run). */
export const TURNSTILE_TOKEN_HEADER = 'x-turnstile-token';

/** What a login without the challenge is told; the admin's login form shows it. */
export const LOGIN_CHALLENGE_REQUIRED = `Complete the login challenge at ${LOGIN_CHALLENGE_PATH} first.`;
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
 * Whether the caller has passed the challenge: it holds the pass, or carries a
 * Turnstile token Cloudflare accepts. This is the one answer for every login,
 * whichever API it arrives by. The pass is looked at first, so a token is
 * only spent when it is needed: Cloudflare redeems each one once.
 */
export const hasPassedLoginChallenge = async (headers: Headers): Promise<boolean> =>
  isValidLoginPass(cookieValue(headers.get('cookie'), LOGIN_CHALLENGE_COOKIE)) ||
  TurnstileService.verifySubmission(headers.get(TURNSTILE_TOKEN_HEADER) ?? undefined, headers);

/**
 * Sends the admin's login page to the challenge until the pass is held.
 * `null` lets the request through. Only the page is decided here, by its
 * path; the login itself is refused in Payload, where REST, GraphQL and any
 * other route to it meet.
 */
export const guardAdminLoginPage = (request: NextRequest): NextResponse | null => {
  const isLoginPage = request.method === 'GET' && request.nextUrl.pathname === ADMIN_LOGIN_PATH;

  if (!isLoginPage || isValidLoginPass(cookieValue(request.headers.get('cookie'), LOGIN_CHALLENGE_COOKIE))) {
    return null;
  }

  return NextResponse.redirect(new URL(LOGIN_CHALLENGE_PATH, request.url));
};
