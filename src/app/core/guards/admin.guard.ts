
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KeycloakService } from '../services/keycloak.service';

export const adminGuard: CanActivateFn = async (_route, state) => {

  const keycloak = inject(KeycloakService);
  const router = inject(Router);

  // Comprobar si el usuario inició sesión
  if (!keycloak.authenticated) {
    await keycloak.login(window.location.origin + state.url);
    return false;
  }

  // Comprobar si tiene el rol ADMIN
  return keycloak.hasRole('ADMIN')
    ? true
    : router.createUrlTree(['/']);
};
