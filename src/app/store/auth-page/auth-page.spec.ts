import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { KeycloakService } from '../../core/services/keycloak.service';
import { environment } from '../../../environments/environment';
import { AuthPageComponent } from './auth-page';
import { vi } from 'vitest';

describe('AuthPageComponent', () => {
  let fixture: ComponentFixture<AuthPageComponent>;
  let component: AuthPageComponent;
  let http: HttpTestingController;
  let router: Router;
  let keycloak: {
    authenticated: boolean;
    getEmail: ReturnType<typeof vi.fn>;
    getUsername: ReturnType<typeof vi.fn>;
    hasRole: ReturnType<typeof vi.fn>;
    login: ReturnType<typeof vi.fn>;
    register: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let returnUrl: string | null;

  beforeEach(async () => {
    returnUrl = null;
    keycloak = {
      authenticated: false,
      getEmail: vi.fn().mockReturnValue('jane@example.com'),
      getUsername: vi.fn().mockReturnValue('jane'),
      hasRole: vi.fn().mockReturnValue(false),
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn()
    };
    await TestBed.configureTestingModule({
      imports: [AuthPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => returnUrl } } }
        },
        { provide: KeycloakService, useValue: keycloak }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(AuthPageComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => http.verify());

  it('exposes identity details and delegates login, registration, and logout', () => {
    keycloak.authenticated = true;
    keycloak.hasRole.mockImplementation((role: string) => role === 'ADMIN' || role === 'CLIENTE');
    returnUrl = '/catalogo';

    expect(component.authenticated).toBe(true);
    expect(component.email).toBe('jane@example.com');
    expect(component.username).toBe('jane');
    expect(component.role).toBe('ADMIN');

    component.login();
    component.register();
    component.logout();

    expect(keycloak.login).toHaveBeenCalledWith(`${window.location.origin}/catalogo`);
    expect(keycloak.register).toHaveBeenCalledOnce();
    expect(keycloak.logout).toHaveBeenCalledOnce();
  });

  it('uses a safe login destination and rejects external or relative return URLs', () => {
    returnUrl = '//outside.example/path';
    component.login();
    expect(keycloak.login).toHaveBeenLastCalledWith(`${window.location.origin}/login`);

    returnUrl = '/admin/users';
    component.login();
    expect(keycloak.login).toHaveBeenLastCalledWith(`${window.location.origin}/admin/users`);

    returnUrl = 'relative/path';
    component.login();
    expect(keycloak.login).toHaveBeenLastCalledWith(`${window.location.origin}/login`);
  });

  it('loads the profile and returns an authenticated client to a safe destination', async () => {
    keycloak.authenticated = true;
    keycloak.hasRole.mockImplementation((role: string) => role === 'CLIENTE');
    returnUrl = '/producto/product-1';
    fixture.detectChanges();

    const request = http.expectOne(`${environment.apiUrl}/api/auth/me`);
    request.flush({
      idUser: 'user-1',
      username: 'jane',
      email: 'jane@example.com',
      firstName: 'Jane',
      surName: 'Doe',
      role: 'CLIENTE',
      customerProfile: true
    });
    await fixture.whenStable();

    expect(component.profile()?.idUser).toBe('user-1');
    expect(component.profileLoading()).toBe(false);
    expect(component.profileError()).toBeNull();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/producto/product-1');
  });

  it('routes admins to the dashboard and clients to the catalog by default', async () => {
    keycloak.authenticated = true;
    keycloak.hasRole.mockImplementation((role: string) => role === 'ADMIN');
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/api/auth/me`).flush({});
    await fixture.whenStable();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/admin/dashboard');
  });

  it('falls back to the catalog for an authenticated client and reports profile errors', async () => {
    keycloak.authenticated = true;
    keycloak.hasRole.mockImplementation((role: string) => role === 'CLIENTE');
    returnUrl = '/admin/dashboard';
    fixture.detectChanges();
    http.expectOne(`${environment.apiUrl}/api/auth/me`).flush({}, {
      status: 500,
      statusText: 'Server Error'
    });
    await fixture.whenStable();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/catalogo');
    expect(component.profileError()).toBe('No se pudo consultar tu perfil.');
    expect(component.profileLoading()).toBe(false);
  });
});
