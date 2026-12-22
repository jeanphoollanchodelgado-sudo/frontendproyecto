import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, UrlTree } from '@angular/router';
import { KeycloakService } from '../services/keycloak.service';
import { clientCartGuard } from './client-cart.guard';

describe('clientCartGuard', () => {
  let authenticated = false;
  let roles: string[] = [];
  const login = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    authenticated = false;
    roles = [];
    login.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: KeycloakService,
          useValue: {
            get authenticated() { return authenticated; },
            login,
            hasRole: (role: string) => roles.includes(role)
          }
        }
      ]
    });
  });

  it('starts Keycloak login for an anonymous cart visitor', async () => {
    const result = await TestBed.runInInjectionContext(() =>
      clientCartGuard(
        {} as ActivatedRouteSnapshot,
        { url: '/carrito' } as RouterStateSnapshot
      )
    );
    expect(result).toBe(false);
    expect(login).toHaveBeenCalledWith(window.location.origin + '/carrito');
  });

  it('allows CLIENTE and redirects ADMIN', async () => {
    authenticated = true;
    roles = ['CLIENTE'];
    const clientResult = await TestBed.runInInjectionContext(() =>
      clientCartGuard({} as ActivatedRouteSnapshot, { url: '/carrito' } as RouterStateSnapshot)
    );
    expect(clientResult).toBe(true);

    roles = ['ADMIN'];
    const adminResult = await TestBed.runInInjectionContext(() =>
      clientCartGuard({} as ActivatedRouteSnapshot, { url: '/carrito' } as RouterStateSnapshot)
    );
    expect(adminResult instanceof UrlTree).toBe(true);
  });
});
