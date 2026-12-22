import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { KeycloakService } from '../services/keycloak.service';
import { adminGuard } from './admin.guard';

describe('adminGuard', () => {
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

  it('redirects anonymous visitors to login with a return URL', async () => {
    const result = TestBed.runInInjectionContext(() =>
      adminGuard(
        {} as ActivatedRouteSnapshot,
        { url: '/admin/productos' } as RouterStateSnapshot
      )
    );
    expect(await result).toBe(false);
    expect(login).toHaveBeenCalledWith(
      window.location.origin + '/admin/productos'
    );
  });

  it('allows ADMIN and redirects CLIENTE to the storefront', async () => {
    authenticated = true;
    roles = ['ADMIN'];
    const adminResult = TestBed.runInInjectionContext(() =>
      adminGuard(
        {} as ActivatedRouteSnapshot,
        { url: '/admin/productos' } as RouterStateSnapshot
      )
    );
    expect(await adminResult).toBe(true);

    roles = ['CLIENTE'];
    const clientResult = TestBed.runInInjectionContext(() =>
      adminGuard(
        {} as ActivatedRouteSnapshot,
        { url: '/admin/productos' } as RouterStateSnapshot
      )
    );
    expect(clientResult instanceof Promise).toBe(true);
    const resolved = await clientResult;
    expect(resolved instanceof UrlTree).toBe(true);
    expect(TestBed.inject(Router).serializeUrl(resolved as UrlTree)).toBe('/');
  });
});
