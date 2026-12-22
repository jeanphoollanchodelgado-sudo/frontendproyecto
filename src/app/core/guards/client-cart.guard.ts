import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { KeycloakService } from '../services/keycloak.service';

export const clientCartGuard: CanActivateFn = async (_route, state) => {
  const keycloak = inject(KeycloakService);
  const router = inject(Router);

  if (!keycloak.authenticated) {
    await keycloak.login(window.location.origin + state.url);
    return false;
  }

  return keycloak.hasRole('CLIENTE')
    ? true
    : router.createUrlTree(['/admin/dashboard']);
};
