import { vi } from 'vitest';

const keycloakClient = vi.hoisted(() => ({
  init: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  updateToken: vi.fn(),
  authenticated: undefined as boolean | undefined,
  token: undefined as string | undefined,
  tokenParsed: undefined as {
    sub?: string;
    preferred_username?: string;
    email?: string;
    given_name?: string;
    family_name?: string;
    realm_access?: { roles?: string[] };
    resource_access?: Record<string, { roles?: string[] }>;
  } | undefined
}));

vi.mock('keycloak-js', () => ({
  default: class MockKeycloakClient {
    init = keycloakClient.init;
    login = keycloakClient.login;
    register = keycloakClient.register;
    logout = keycloakClient.logout;
    updateToken = keycloakClient.updateToken;

    get authenticated(): boolean | undefined {
      return keycloakClient.authenticated;
    }

    get token(): string | undefined {
      return keycloakClient.token;
    }

    get tokenParsed(): typeof keycloakClient.tokenParsed {
      return keycloakClient.tokenParsed;
    }
  }
}));

import { KeycloakService } from './keycloak.service';

describe('KeycloakService', () => {
  let service: KeycloakService;

  beforeEach(() => {
    vi.clearAllMocks();
    keycloakClient.authenticated = undefined;
    keycloakClient.token = undefined;
    keycloakClient.tokenParsed = undefined;
    service = new KeycloakService();
  });

  it('initializes Keycloak with the configured browser flow', async () => {
    keycloakClient.init.mockResolvedValueOnce(true);
    await expect(service.init()).resolves.toBe(true);
    expect(keycloakClient.init).toHaveBeenCalledWith({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      checkLoginIframe: false
    });

    keycloakClient.init.mockResolvedValueOnce(false);
    await expect(service.init()).resolves.toBe(false);
  });

  it('delegates authentication actions with explicit and default redirect URIs', async () => {
    keycloakClient.login.mockResolvedValue(undefined);
    keycloakClient.register.mockResolvedValue(undefined);
    keycloakClient.logout.mockResolvedValue(undefined);

    await service.login('/catalogo');
    await service.login();
    await service.register();
    await service.logout();

    expect(keycloakClient.login).toHaveBeenNthCalledWith(1, { redirectUri: '/catalogo' });
    expect(keycloakClient.login).toHaveBeenNthCalledWith(2, {
      redirectUri: `${window.location.origin}/login`
    });
    expect(keycloakClient.register).toHaveBeenCalledWith({
      redirectUri: `${window.location.origin}/login`
    });
    expect(keycloakClient.logout).toHaveBeenCalledWith({
      redirectUri: window.location.origin
    });
  });

  it('combines realm and client roles and compares normalized role names', () => {
    keycloakClient.tokenParsed = {
      realm_access: { roles: ['ROLE_ADMIN', 'offline_access'] },
      resource_access: {
        'yan-chico-angular': { roles: ['CLIENTE', 'ROLE_ADMIN'] },
        'yan-chico-spring': { roles: ['ROLE_MANAGER'] }
      }
    };

    expect(service.roles).toEqual(['ROLE_ADMIN', 'offline_access', 'CLIENTE', 'ROLE_MANAGER']);
    expect(service.hasRole(' admin ')).toBe(true);
    expect(service.hasRole('ROLE_CLIENTE')).toBe(true);
    expect(service.hasRole('manager')).toBe(true);
    expect(service.hasRole('unknown')).toBe(false);
    expect(service.roles).toHaveLength(4);
  });

  it('returns empty authentication data safely when no token is present', () => {
    expect(service.authenticated).toBe(false);
    expect(service.token).toBeUndefined();
    expect(service.roles).toEqual([]);
    expect(service.hasRole('ADMIN')).toBe(false);
    expect(service.getUsername()).toBeUndefined();
    expect(service.getEmail()).toBeUndefined();
    expect(service.getUserId()).toBeUndefined();
    expect(service.getFullName()).toBeUndefined();
  });

  it('refreshes authenticated tokens and prefers a real name over the username', async () => {
    keycloakClient.authenticated = true;
    keycloakClient.token = 'access-token';
    keycloakClient.tokenParsed = {
      sub: 'user-1',
      preferred_username: 'jane',
      email: 'jane@example.com',
      given_name: 'Jane',
      family_name: 'Doe'
    };
    keycloakClient.updateToken.mockResolvedValue(true);

    expect(service.authenticated).toBe(true);
    expect(await service.updateToken()).toBe('access-token');
    expect(keycloakClient.updateToken).toHaveBeenCalledWith(30);
    expect(service.getUsername()).toBe('jane');
    expect(service.getEmail()).toBe('jane@example.com');
    expect(service.getUserId()).toBe('user-1');
    expect(service.getFirstName()).toBe('Jane');
    expect(service.getFullName()).toBe('Jane Doe');
  });

  it('skips token refresh when unauthenticated and falls back to username for a missing name', async () => {
    await expect(service.updateToken()).resolves.toBeUndefined();
    expect(keycloakClient.updateToken).not.toHaveBeenCalled();

    keycloakClient.tokenParsed = {
      preferred_username: 'jane',
      given_name: ' ',
      family_name: ''
    };
    expect(service.getFirstName()).toBe('jane');
    expect(service.getFullName()).toBe('jane');
  });
});
