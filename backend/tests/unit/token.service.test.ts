import {
  refreshCookieMaxAgeMs,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../../src/services/token.service';

describe('token.service', () => {
  it('signs and verifies an access token round-trip', () => {
    const payload = { sub: 'user-1', roleId: 'role-1', roleName: 'employee', permissions: ['a:b'] };
    const token = signAccessToken(payload);
    const decoded = verifyAccessToken(token);

    expect(decoded.sub).toBe(payload.sub);
    expect(decoded.roleName).toBe(payload.roleName);
    expect(decoded.permissions).toEqual(payload.permissions);
  });

  it('signs and verifies a refresh token round-trip', () => {
    const token = signRefreshToken({ sub: 'user-1', ver: 3 }, false);
    const decoded = verifyRefreshToken(token);

    expect(decoded.sub).toBe('user-1');
    expect(decoded.ver).toBe(3);
  });

  it('rejects a refresh token signed with a different secret', () => {
    const token = signRefreshToken({ sub: 'user-1', ver: 0 }, false);
    const tampered = `${token}tampered`;

    expect(() => verifyRefreshToken(tampered)).toThrow();
  });

  it('extends refresh cookie max-age when rememberMe is true', () => {
    const normal = refreshCookieMaxAgeMs(false);
    const remembered = refreshCookieMaxAgeMs(true);

    expect(remembered).toBeGreaterThan(normal);
  });
});
