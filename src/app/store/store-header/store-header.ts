import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { MessageService } from 'primeng/api';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { KeycloakService } from '../../core/services/keycloak.service';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { CartSessionService } from '../../core/services/cart-session.service';
import { CartPageComponent } from '../cart-page/cart-page';

@Component({
  selector: 'app-store-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, CartPageComponent],
  templateUrl: './store-header.html',
  styleUrls: ['./store-header.css', './profile-menu.css', './cart-drawer.css']
})
export class StoreHeaderComponent {
  private readonly cartSession = inject(CartSessionService);
  private readonly keycloak = inject(KeycloakService);
  private readonly messageService = inject(MessageService);
  private readonly router = inject(Router);
  private loadedUserId: string | null = null;

  readonly menuOpen = signal(false);
  readonly cartDrawerOpen = signal(false);
  readonly profileMenuOpen = signal(false);
  readonly isAuthenticated = computed(() => this.keycloak.authenticated);
  readonly isClient = computed(() => this.keycloak.hasRole('CLIENTE'));
  readonly profileName = computed(() => {
    return this.keycloak.getFirstName()
      || this.keycloak.getEmail()?.split('@')[0]
      || this.keycloak.getUsername()
      || 'Mi perfil';
  });
  readonly profileInitials = computed(() => this.profileName()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join(''));
  readonly cartItemCount = this.cartSession.itemCount;

  constructor() {
    effect(() => {
      const userId = this.keycloak.hasRole('CLIENTE')
        ? this.keycloak.getUserId() ?? null
        : null;
      if (!userId) {
        this.loadedUserId = null;
        this.cartSession.reset();
        return;
      }
      if (userId === this.loadedUserId) {
        return;
      }

      this.loadedUserId = userId;
      void this.loadCartForUser(userId);
    });
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  toggleProfileMenu(): void {
    this.profileMenuOpen.update((open) => !open);
  }

  closeProfileMenu(): void {
    this.profileMenuOpen.set(false);
  }

  logout(): void {
    void this.keycloak.logout();
    this.closeMenu();
    this.closeProfileMenu();
    this.closeCartDrawer();
  }

  openCart(): void {
    this.closeMenu();
    if (!this.isClient()) {
      void this.router.navigateByUrl('/carrito');
      return;
    }

    this.cartDrawerOpen.set(true);
  }

  closeCartDrawer(): void {
    this.cartDrawerOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  closeOverlaysOnEscape(): void {
    this.closeProfileMenu();
    if (this.cartDrawerOpen()) {
      this.closeCartDrawer();
    }
  }

  @HostListener('document:click', ['$event'])
  closeProfileMenuOnOutsideClick(event: MouseEvent): void {
    const target = event.target;
    if (target instanceof Element && !target.closest('.profile-menu-container')) {
      this.closeProfileMenu();
    }
  }

  private async loadCartForUser(userId: string): Promise<void> {
    try {
      await this.cartSession.load();
    } catch (error: unknown) {
      if (this.keycloak.getUserId() !== userId) {
        return;
      }
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo sincronizar el carrito',
        detail: getApiErrorMessage(error, 'No se pudo consultar tu carrito.')
      });
    }
  }
}
