import { describe, it, expect } from 'vitest';
import { isPrivateOrReservedIp, validatePublicHttpUrl } from '@/lib/security/ssrf';
import { checkRateLimit, checkDistributedRateLimit } from '@/lib/security/rate-limit';
import { signSessionToken, verifySignedSessionToken } from '@/lib/auth/session';

describe('SSRF Guard', () => {
  it('detects private and reserved IPv4/IPv6 addresses', () => {
    expect(isPrivateOrReservedIp('127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('10.0.0.5')).toBe(true);
    expect(isPrivateOrReservedIp('172.16.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('192.168.1.10')).toBe(true);
    expect(isPrivateOrReservedIp('169.254.169.254')).toBe(true);
    expect(isPrivateOrReservedIp('::1')).toBe(true);
    expect(isPrivateOrReservedIp('::ffff:127.0.0.1')).toBe(true);
    expect(isPrivateOrReservedIp('8.8.8.8')).toBe(false);
  });

  it('blocks localhost, internal hostnames, non-http protocols, and credentials', async () => {
    await expect(validatePublicHttpUrl('http://localhost:3000')).rejects.toThrow();
    await expect(validatePublicHttpUrl('http://127.0.0.1/admin')).rejects.toThrow();
    await expect(validatePublicHttpUrl('http://169.254.169.254/latest/meta-data')).rejects.toThrow();
    await expect(validatePublicHttpUrl('ftp://example.com/file')).rejects.toThrow();
    await expect(validatePublicHttpUrl('https://user:pass@example.com')).rejects.toThrow();
    await expect(validatePublicHttpUrl('http://metadata.google.internal')).rejects.toThrow();
  });
});

describe('Rate Limiter', () => {
  it('allows up to limit and blocks excess requests', () => {
    const key = `test-key-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const third = checkRateLimit(key, 2, 60_000);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });

  it('falls back to memory backend when Upstash credentials are missing', async () => {
    const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
    const prevToken = process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;

    const res = await checkDistributedRateLimit(`dist-${Date.now()}`, 5, 60_000);
    expect(res.allowed).toBe(true);
    expect(res.backend).toBe('memory');

    if (prevUrl) process.env.UPSTASH_REDIS_REST_URL = prevUrl;
    if (prevToken) process.env.UPSTASH_REDIS_REST_TOKEN = prevToken;
  });
});

describe('Session Token Signing', () => {
  it('signs and verifies valid session tokens and rejects tampered ones', () => {
    const token = signSessionToken({
      uid: 'user-123',
      email: 'alex@example.com',
      displayName: 'Alex',
      authMode: 'demo',
    });
    const verified = verifySignedSessionToken(token);
    expect(verified?.uid).toBe('user-123');
    expect(verified?.email).toBe('alex@example.com');

    const tampered = `${token.slice(0, -4)}xxxx`;
    expect(verifySignedSessionToken(tampered)).toBeNull();
  });
});
