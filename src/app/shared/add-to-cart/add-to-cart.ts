import { DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { MessageService } from 'primeng/api';
import { Product } from '../../core/models/product.models';
import { ProductVariant } from '../../core/models/product-variant.models';
import { KeycloakService } from '../../core/services/keycloak.service';
import { CartSessionService } from '../../core/services/cart-session.service';
import { getApiErrorMessage } from '../../core/services/api-error-message';

interface SizeOption {
  label: string;
  variantId: string | null;
  stock: number;
}

@Component({
  selector: 'app-add-to-cart',
  standalone: true,
  imports: [ButtonModule, DecimalPipe],
  templateUrl: './add-to-cart.html',
  styleUrl: './add-to-cart.css'
})
export class AddToCartComponent {
  readonly cartSession = inject(CartSessionService);
  private readonly keycloak = inject(KeycloakService);
  private readonly router = inject(Router);
  private readonly messageService = inject(MessageService);

  readonly product = input.required<Product>();
  readonly variants = input<ProductVariant[]>([]);
  readonly variantsLoading = input(false);
  readonly variantsError = input<string | null>(null);

  readonly selectedVariantId = signal<string | null>(null);
  readonly selectedColor = signal<string | null>(null);
  readonly quantity = signal(1);
  readonly saving = signal(false);
  readonly cartLoading = signal(false);
  readonly cartLoaded = signal(false);
  readonly cartOwnerId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly productVariants = computed(() => this.variants().filter((variant) =>
    variant.idProduct === this.product().idProduct
    && CartSessionService.isAvailableStatus(variant.status)
    && CartSessionService.isAvailableStatus(this.product().status)
  ));
  readonly availableVariants = computed(() =>
    this.productVariants().filter((variant) => variant.stock !== null && variant.stock > 0)
  );
  readonly availableColors = computed(() => Array.from(new Set(
    this.availableVariants().map((variant) => this.colorLabel(variant.color))
  )));
  readonly colorForSelection = computed(() => {
    const selected = this.selectedColor();
    return selected && this.availableColors().includes(selected)
      ? selected
      : this.availableColors()[0] ?? null;
  });
  readonly sizeOptions = computed<SizeOption[]>(() => {
    const variantsBySize = new Map<number | null, ProductVariant[]>();
    for (const variant of this.productVariants()) {
      if (this.colorLabel(variant.color) !== this.colorForSelection()) {
        continue;
      }
      const variants = variantsBySize.get(variant.size) ?? [];
      variants.push(variant);
      variantsBySize.set(variant.size, variants);
    }

    return Array.from(variantsBySize.entries())
      .sort(([left], [right]) =>
        (left ?? Number.MAX_SAFE_INTEGER) - (right ?? Number.MAX_SAFE_INTEGER))
      .map(([size, variants]) => {
        const available = variants.find((variant) => (variant.stock ?? 0) > 0);
        return {
          label: size === null ? 'Única' : String(size),
          variantId: available?.idProductVariant ?? null,
          stock: available?.stock ?? 0
        };
      });
  });
  readonly selectedVariant = computed(() =>
    this.availableVariants().find((variant) =>
      variant.idProductVariant === this.selectedVariantId()
    ) ?? null
  );
  readonly availableToAdd = computed(() =>
    Math.max(0, (this.selectedVariant()?.stock ?? 0) - this.existingQuantity())
  );
  readonly quantityError = computed(() => {
    const quantity = this.quantity();
    const available = this.availableToAdd();
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return 'Ingresa una cantidad entera mayor que cero.';
    }
    if (quantity > available) {
      return available === 0
        ? 'Ya tienes todo el stock disponible de esta variante en tu carrito.'
        : `Puedes agregar hasta ${available} unidad(es) más de esta variante.`;
    }
    return null;
  });
  readonly selectedSubtotal = computed(() => {
    const price = this.product().salePrice;
    const quantity = this.quantity();
    return price !== null && price !== undefined && Number.isInteger(quantity) && quantity > 0
      ? price * quantity
      : null;
  });
  readonly existingQuantity = computed(() => this.selectedVariant()
    ? this.cartSession.details().find((detail) =>
      detail.idProductVariant === this.selectedVariant()?.idProductVariant
    )?.quantity ?? 0
    : 0
  );
  readonly canAdd = computed(() => {
    const stock = this.selectedVariant()?.stock;
    return !this.saving()
      && Number.isInteger(this.quantity())
      && this.quantity() > 0
      && stock !== null
      && stock !== undefined
      && !this.cartLoading()
      && this.existingQuantity() + this.quantity() <= stock;
  });

  constructor() {
    effect(() => {
      if (this.keycloak.hasRole('CLIENTE')
        && this.cartOwnerId() !== this.keycloak.getUserId()
        && !this.cartLoading()) {
        void this.loadClientCart();
      }
    });
  }

  selectInlineColor(color: string): void {
    this.selectedColor.set(color);
    this.selectedVariantId.set(null);
    this.quantity.set(1);
    this.errorMessage.set(null);
  }

  selectInlineSize(variantId: string | null): void {
    if (!variantId) {
      return;
    }
    this.selectedVariantId.set(variantId);
    this.quantity.set(1);
    this.errorMessage.set(null);
  }

  colorSwatch(color: string): string {
    const normalized = color.trim().toLocaleLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const swatches: Record<string, string> = {
      beige: '#d8c5a5',
      blanco: '#f5f5f2',
      black: '#222222',
      blue: '#3465a4',
      celeste: '#78b9d1',
      gris: '#92989f',
      marron: '#815b3a',
      negro: '#222222',
      pink: '#df9bb1',
      rojo: '#ba3e3e',
      rosado: '#df9bb1',
      verde: '#2f7652',
      white: '#f5f5f2',
      amarillo: '#e4bd4c',
      azul: '#3465a4'
    };
    return swatches[normalized] ?? '#b36a2b';
  }

  private colorLabel(color: string | null): string {
    return color?.trim() || 'Sin color';
  }

  private async ensureClientCartLoaded(): Promise<boolean> {
    if (!this.keycloak.authenticated) {
      await this.router.navigate(['/login'], {
        queryParams: { returnUrl: this.router.url }
      });
      return false;
    }
    if (!this.keycloak.hasRole('CLIENTE')) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Carrito de clientes',
        detail: 'Cierra la sesión ADMIN e inicia sesión como CLIENTE para agregar productos.'
      });
      return false;
    }
    if (this.cartLoaded() && this.cartOwnerId() === this.keycloak.getUserId()) {
      return true;
    }

    this.cartLoaded.set(false);
    return this.loadClientCart();
  }

  private async loadClientCart(): Promise<boolean> {
    if (this.cartLoading()) {
      return false;
    }
    this.cartLoading.set(true);
    this.saving.set(true);
    this.errorMessage.set(null);
    const userId = this.keycloak.getUserId();
    try {
      await this.cartSession.load();
      this.cartLoaded.set(true);
      this.cartOwnerId.set(userId ?? null);
      return true;
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudo consultar tu carrito.'));
      return false;
    } finally {
      this.cartLoading.set(false);
      this.saving.set(false);
    }
  }

  updateQuantity(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.quantity.set(value === '' ? 0 : Number(value));
  }

  decreaseQuantity(): void {
    this.quantity.update((quantity) => Math.max(1, quantity - 1));
  }

  increaseQuantity(): void {
    this.quantity.update((quantity) => Math.min(this.availableToAdd(), quantity + 1));
  }

  async addToCart(): Promise<void> {
    if (!await this.ensureClientCartLoaded()) {
      return;
    }
    const selected = this.selectedVariant();
    if (!selected || !this.canAdd()) {
      this.errorMessage.set('Selecciona una variante y una cantidad dentro del stock disponible.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    try {
      await this.cartSession.addItem(selected.idProductVariant, this.quantity());
      this.messageService.add({
        severity: 'success',
        summary: 'Agregado al carrito',
        detail: `${this.product().name} se añadió a tu carrito.`
      });
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudo agregar el producto al carrito.'));
    } finally {
      this.saving.set(false);
    }
  }
}
