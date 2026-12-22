import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { KeycloakService } from '../../core/services/keycloak.service';
import { AdminSidebarComponent } from './admin-sidebar';

describe('AdminSidebarComponent', () => {
  let fixture: ComponentFixture<AdminSidebarComponent>;
  const logout = vi.fn();

  beforeEach(async () => {
    logout.mockClear();
    await TestBed.configureTestingModule({
      imports: [AdminSidebarComponent],
      providers: [
        provideRouter([]),
        { provide: KeycloakService, useValue: { logout } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminSidebarComponent);
    fixture.detectChanges();
  });

  it('logs out through Keycloak when the sidebar button is clicked', () => {
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('.sidebar-bottom button');

    expect(button.disabled).toBe(false);
    button.click();

    expect(logout).toHaveBeenCalledOnce();
  });
});
