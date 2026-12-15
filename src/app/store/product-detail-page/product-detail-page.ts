import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TagModule } from 'primeng/tag';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { ProductApiService } from '../../core/services/product-api.service';
import { ProductVariantApiService } from '../../core/services/product-variant-api.service';
import { Product } from '../../core/models/product.models';
import { ProductVariant } from '../../core/models/product-variant.models';
import { AddToCartComponent } from '../../shared/add-to-cart/add-to-cart';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { getProductImageSource, useProductImageFallback } from '../../shared/product-image';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';

@Component({
  selector: 'app-product-detail-page',
  standalone: true,
  imports: [PenCurrencyPipe, RouterLink, TagModule, LoadingIndicatorComponent, PageContainerComponent, AddToCartComponent],
  templateUrl: './product-detail-page.html',
  styleUrl: './product-detail-page.css'
})
export class ProductDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly productApi = inject(ProductApiService);
  private readonly variantApi = inject(ProductVariantApiService);

  readonly product = signal<Product | null>(null);
  readonly variants = signal<ProductVariant[]>([]);
  readonly variantsLoading = signal(true);
  readonly variantsError = signal<string | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly backUrl = this.route.snapshot.data['fromAdmin'] === true ? '/admin/productos' : '/catalogo';
  readonly backLabel = this.route.snapshot.data['fromAdmin'] === true ? 'Volver a productos' : 'Volver al catálogo';

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loading.set(false);
      this.errorMessage.set('La ruta no contiene un identificador de producto.');
      return;
    }

    void this.loadProduct(id);
    void this.loadVariants(id);
  }

  async loadVariants(productId: string): Promise<void> {
    this.variantsLoading.set(true);
    this.variantsError.set(null);

    try {
      const variants = await this.variantApi.getVariants();
      this.variants.set(variants.filter((variant) => variant.idProduct === productId));
    } catch (error: unknown) {
      this.variantsError.set(getApiErrorMessage(error, 'No se pudieron cargar las variantes.'));
    } finally {
      this.variantsLoading.set(false);
    }
  }

  retryVariants(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      void this.loadVariants(id);
    }
  }

  async loadProduct(id: string): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.product.set(null);

    try {
      this.product.set(await this.productApi.getProductById(id));
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudo consultar el producto.'));
    } finally {
      this.loading.set(false);
    }
  }

  retry(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      void this.loadProduct(id);
    }
  }

  imageSource(imageUrl: string | null): string {
    return getProductImageSource(imageUrl);
  }

  replaceBrokenImage(event: Event): void {
    useProductImageFallback(event);
  }

  statusLabel(status: string | null): string {
    if (!status) {
      return 'Estado no informado';
    }
    return status.toUpperCase() === 'ACTIVE' ? 'Disponible' : status;
  }

  statusSeverity(status: string | null): 'success' | 'secondary' {
    return status?.toUpperCase() === 'ACTIVE' ? 'success' : 'secondary';
  }
}
