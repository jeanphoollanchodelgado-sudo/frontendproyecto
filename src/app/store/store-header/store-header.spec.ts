import { ComponentFixture, TestBed } from '@angular/core/testing';
import { computed, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { KeycloakService } from '../../core/services/keycloak.service';
import { CartSessionService } from '../../core/services/cart-session.service';
import { StoreHeaderComponent } from './store-header';

describe('StoreHeaderComponent', () => {
  let fixture: ComponentFixture<StoreHeaderComponent>;
  let authenticated = true;
  const logout = vi.fn(() => { authenticated = false; });

  beforeEach(async () => {
    authenticated = true;
    logout.mockClear();
    await TestBed.configureTestingModule({
      imports: [StoreHeaderComponent],
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        {
          provide: KeycloakService,
          useValue: {
            get authenticated() { return authenticated; },
            getUserId: () => 'client-1',
            getFirstName: () => 'Ana',
            getEmail: () => 'ana@example.test',
            getUsername: () => 'ana',
            hasRole: (role: string) => role === 'CLIENTE',
            logout
          }
        },
        {
          provide: CartSessionService,
          useValue: {
            details: signal([]),
            itemCount: computed(() => 0),
            total: computed(() => 0),
            load: vi.fn().mockResolvedValue(undefined),
            reset: vi.fn()
          }
        },
        { provide: ConfirmationService, useValue: { confirm: vi.fn() } },
        { provide: MessageService, useValue: { add: vi.fn() } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(StoreHeaderComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('opens the current cart in a side drawer from the header', async () => {
    const cartButton = fixture.nativeElement.querySelector('.store-cart-link') as HTMLButtonElement;
    cartButton.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')?.textContent).toContain('Tu carrito (0)');
    expect(fixture.nativeElement.querySelector('.cart-empty')?.textContent).toContain('Tu carrito está vacío');

    (fixture.nativeElement.querySelector('.cart-drawer-close') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('shows the signed-in name and logs out from the profile menu', async () => {
    const profileTrigger = fixture.nativeElement.querySelector('.profile-trigger') as HTMLButtonElement;
    expect(profileTrigger.textContent).toContain('Ana');
    expect(profileTrigger.textContent).not.toContain('Pérez');
    expect(fixture.nativeElement.querySelector('.profile-avatar')?.textContent?.trim()).toBe('A');

    profileTrigger.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="menu"]')?.textContent).toContain('Mi perfil');

    (fixture.nativeElement.querySelector('[role="menu"] button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(logout).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelector('[role="menu"]')).toBeNull();
  });
});
