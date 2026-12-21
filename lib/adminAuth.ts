// Place this file at: lib/adminAuth.ts
//
// Very small admin gate for write endpoints. The admin page sends the password
// in the `x-admin-password` header; it is compared with ADMIN_PASSWORD on the
// server. If ADMIN_PASSWORD is not configured, the admin page is open (no login).

import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';

function sha(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

/** Returns a ready-to-send error response when the caller is NOT an admin, otherwise null. */
export function requireAdmin(req: Request): NextResponse | null {
  const expected = process.env.ADMIN_PASSWORD;
  // No ADMIN_PASSWORD set -> the admin page is open (same as the original app).
  if (!expected) return null;

  const given = req.headers.get('x-admin-password') || '';
  if (!timingSafeEqual(sha(given), sha(expected))) {
    return NextResponse.json({ error: 'Wrong admin password.' }, { status: 401 });
  }
  return null;
}
