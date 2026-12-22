import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { CartDetailResponse } from '../../core/models/cart.models';
import { CartSessionService } from '../../core/services/cart-session.service';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';
import { getProductImageSource, useProductImageFallback } from '../../shared/product-image';

@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [
    PenCurrencyPipe,
    RouterLink,
    ButtonModule,
    InputTextModule,
    LoadingIndicatorComponent,
    PageContainerComponent
  ],
  templateUrl: './cart-page.html',
  styleUrls: ['./cart-page.css', './cart-page-drawer.css']
})
export class CartPageComponent implements OnInit {
  readonly cartSession = inject(CartSessionService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  readonly drawerMode = input(false);
  readonly closeDrawer = output<void>();
  readonly lines = this.cartSession.details;
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly total = computed(() => this.cartSession.total());
  readonly itemCount = computed(() => this.cartSession.itemCount());

  ngOnInit(): void {
    void this.loadCart();
  }

  async loadCart(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      await this.cartSession.load();
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudo consultar el carrito.'));
    } finally {
      this.loading.set(false);
    }
  }

  retry(): void {
    void this.loadCart();
  }

  async changeQuantity(line: CartDetailResponse, event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const quantity = Number(input.value);
    try {
      await this.cartSession.updateQuantity(line.idCartDetail, quantity);
    } catch (error: unknown) {
      input.value = String(line.quantity);
      this.messageService.add({
        severity: 'warn',
        summary: 'No se pudo actualizar',
        detail: getApiErrorMessage(error, 'Comprueba la cantidad y el stock disponible.')
      });
    }
  }

  confirmRemove(line: CartDetailResponse): void {
    this.confirmationService.confirm({
      message: `¿Quieres quitar ${line.productName} del carrito?`,
      header: 'Quitar artículo',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Quitar',
      rejectLabel: 'Conservar',
      accept: () => void this.removeItem(line)
    });
  }

  confirmClear(): void {
    this.confirmationService.confirm({
      message: '¿Quieres quitar todos los artículos de tu carrito?',
      header: 'Vaciar carrito',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Vaciar',
      rejectLabel: 'Conservar',
      accept: () => void this.clearCart()
    });
  }

  imageSource(imageUrl: string | null): string {
    return getProductImageSource(imageUrl);
  }

  replaceBrokenImage(event: Event): void {
    useProductImageFallback(event);
  }

  private async removeItem(line: CartDetailResponse): Promise<void> {
    try {
      await this.cartSession.removeItem(line.idCartDetail);
      this.messageService.add({
        severity: 'success',
        summary: 'Artículo quitado',
        detail: 'Se actualizó tu carrito.'
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo quitar el artículo',
        detail: getApiErrorMessage(error, 'No fue posible actualizar tu carrito.')
      });
    }
  }

  private async clearCart(): Promise<void> {
    try {
      await this.cartSession.clear();
      this.messageService.add({
        severity: 'success',
        summary: 'Carrito vacío',
        detail: 'Se quitaron todos los artículos de tu carrito.'
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo vaciar el carrito',
        detail: getApiErrorMessage(error, 'No fue posible actualizar tu carrito.')
      });
    }
  }
}
