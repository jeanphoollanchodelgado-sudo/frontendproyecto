
import { Injectable } from '@angular/core';
import Keycloak from 'keycloak-js';

@Injectable({
  providedIn: 'root'
})
export class KeycloakService {

  private keycloak = new Keycloak({
    url: 'http://localhost:8180',
    realm: 'yan-chico-realm',
    clientId: 'yan-chico-angular'
  });

  async init(): Promise<boolean> {
    return await this.keycloak.init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      checkLoginIframe: false
    });
  }

  login(redirectUri?: string): Promise<void> {
  return this.keycloak.login({
    redirectUri: redirectUri ?? window.location.origin + '/login'
  });
}

  register(): Promise<void> {
    return this.keycloak.register({
      redirectUri: window.location.origin + '/login'
    });
  }

  logout(): Promise<void> {
    return this.keycloak.logout({
      redirectUri: window.location.origin
    });
  }

  get authenticated(): boolean {
    return this.keycloak.authenticated ?? false;
  }

  get token(): string | undefined {
    return this.keycloak.token;
  }

  get roles(): string[] {
    const token = this.keycloak.tokenParsed;
    const resourceAccess = token?.resource_access;
    const applicationRoles = [
      ...(resourceAccess?.['yan-chico-angular']?.roles ?? []),
      ...(resourceAccess?.['yan-chico-spring']?.roles ?? [])
    ];
    return [...new Set([...(token?.realm_access?.roles ?? []), ...applicationRoles])];
  }

  hasRole(role: string): boolean {
    const expectedRole = this.normalizeRole(role);
    return this.roles.some((assignedRole) => this.normalizeRole(assignedRole) === expectedRole);
  }

  private normalizeRole(role: string): string {
    const normalized = role.trim().toUpperCase();
    return normalized.startsWith('ROLE_') ? normalized.slice('ROLE_'.length) : normalized;
  }

  async updateToken(): Promise<string | undefined> {
    if (!this.authenticated) {
      return undefined;
    }

    await this.keycloak.updateToken(30);
    return this.keycloak.token;
  }

  getUsername(): string | undefined {
    return this.keycloak.tokenParsed?.['preferred_username'] as string | undefined;
  }

  getEmail(): string | undefined {
    return this.keycloak.tokenParsed?.['email'] as string | undefined;
  }

  getUserId(): string | undefined {
    return this.keycloak.tokenParsed?.sub;
  }

  getFirstName(): string | undefined {
    const givenName = this.keycloak.tokenParsed?.['given_name'];
    return typeof givenName === 'string' && givenName.trim()
      ? givenName.trim()
      : this.getUsername();
  }

  getFullName(): string | undefined {
    const givenName = this.keycloak.tokenParsed?.['given_name'];
    const familyName = this.keycloak.tokenParsed?.['family_name'];
    const name = [givenName, familyName]
      .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
      .join(' ')
      .trim();
    return name || this.getUsername();
  }
}
