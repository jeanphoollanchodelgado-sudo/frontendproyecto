import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { KeycloakService } from '../../core/services/keycloak.service';

const navigationItems = [
  { label: 'Dashboard', icon: 'pi pi-th-large', path: '/admin/dashboard' },
  { label: 'Productos', icon: 'pi pi-tag', path: '/admin/productos' },
  { label: 'Categorías', icon: 'pi pi-list', path: '/admin/categorias' },
  { label: 'Marcas', icon: 'pi pi-bookmark', path: '/admin/marcas' },
  { label: 'Variantes', icon: 'pi pi-clone', path: '/admin/variantes' },
  { label: 'Clientes', icon: 'pi pi-users', path: '/admin/clientes' },
  { label: 'Pedidos', icon: 'pi pi-shopping-bag', path: '/admin/pedidos' },
  { label: 'Pagos', icon: 'pi pi-wallet', path: '/admin/pagos' },
  { label: 'Inventario', icon: 'pi pi-box', path: '/admin/inventario' },
  { label: 'Movimientos de stock', icon: 'pi pi-sync', path: '/admin/movimientos-stock' },
  { label: 'Comprobantes', icon: 'pi pi-receipt', path: '/admin/comprobantes' },
  { label: 'Usuarios', icon: 'pi pi-user', path: '/admin/usuarios' }
];

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.css'
})
export class AdminSidebarComponent {
  private readonly keycloak = inject(KeycloakService);

  @Input() collapsed = false;
  @Input() mobileOpen = false;
  @Output() navigationSelected = new EventEmitter<void>();

  readonly items = navigationItems;

  logout(): void {
    void this.keycloak.logout();
    this.navigationSelected.emit();
  }
}
