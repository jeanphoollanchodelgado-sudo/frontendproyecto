import { ComponentFixture, TestBed } from '@angular/core/testing';
import { KeycloakService } from '../../core/services/keycloak.service';
import { AdminHeaderComponent } from './admin-header';

describe('AdminHeaderComponent', () => {
  let fixture: ComponentFixture<AdminHeaderComponent>;
  let identity: { authenticated: boolean; email: string; admin: boolean };

  beforeEach(async () => {
    identity = { authenticated: false, email: 'admin@example.com', admin: true };
    await TestBed.configureTestingModule({
      imports: [AdminHeaderComponent],
      providers: [{
        provide: KeycloakService,
        useValue: {
          get authenticated() { return identity.authenticated; },
          getEmail: () => identity.email,
          hasRole: (role: string) => role === 'ADMIN' && identity.admin
        }
      }]
    }).compileComponents();
    fixture = TestBed.createComponent(AdminHeaderComponent);
  });

  it('exposes no session when unauthenticated', () => {
    const component = fixture.componentInstance;
    expect(component.session()).toBeNull();
  });

  it('maps authenticated sessions to admin and client roles', () => {
    const component = fixture.componentInstance;
    identity.authenticated = true;
    expect(component.session()).toEqual({ email: 'admin@example.com', role: 'ADMIN' });
  });

  it('falls back to the client role for an authenticated non-admin', () => {
    identity.authenticated = true;
    identity.admin = false;
    expect(fixture.componentInstance.session()).toEqual({ email: 'admin@example.com', role: 'CLIENTE' });
  });
});
