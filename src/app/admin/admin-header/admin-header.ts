import { Component, EventEmitter, Input, Output, computed, inject } from '@angular/core';
import { KeycloakService } from '../../core/services/keycloak.service';

@Component({
  selector: 'app-admin-header',
  standalone: true,
  templateUrl: './admin-header.html',
  styleUrl: './admin-header.css'
})
export class AdminHeaderComponent {
  private readonly keycloak = inject(KeycloakService);

  @Input() sidebarCollapsed = false;
  @Input() mobileMenuOpen = false;
  @Output() menuToggle = new EventEmitter<void>();

  readonly session = computed(() => this.keycloak.authenticated ? ({
    email: this.keycloak.getEmail(),
    role: this.keycloak.hasRole('ADMIN') ? 'ADMIN' : 'CLIENTE'
  }) : null);
}
