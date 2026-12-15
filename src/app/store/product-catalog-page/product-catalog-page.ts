import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TagModule } from 'primeng/tag';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { ProductApiService } from '../../core/services/product-api.service';
import { Product, ProductSearchRequest } from '../../core/models/product.models';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { getProductImageSource, useProductImageFallback } from '../../shared/product-image';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';

@Component({
  selector: 'app-product-catalog-page',
  standalone: true,
  imports: [
    PenCurrencyPipe,
    RouterLink,
    ButtonModule,
    InputTextModule,
    TagModule,
    LoadingIndicatorComponent,
    PageContainerComponent
  ],
  templateUrl: './product-catalog-page.html',
  styleUrls: [
    './product-catalog-toolbar.css',
    './product-catalog-page.css',
    './product-catalog-hero.css'
  ]
})
export class ProductCatalogPageComponent implements OnInit, OnDestroy {
  private readonly productApi = inject(ProductApiService);
  private searchTimeout: ReturnType<typeof setTimeout> | null = null;
  private activeSearch = 0;

  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly page = signal(0);
  readonly totalElements = signal(0);
  readonly totalPages = signal(0);
  readonly pageSize = 20;

  ngOnInit(): void {
    void this.loadProducts();
  }

  ngOnDestroy(): void {
    if (this.searchTimeout !== null) {
      clearTimeout(this.searchTimeout);
    }
  }

  async loadProducts(page = this.page(), name = this.searchTerm()): Promise<void> {
    const requestId = ++this.activeSearch;
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      const request: ProductSearchRequest = {
        name: name.trim() || undefined,
        page,
        size: this.pageSize
      };
      const result = await this.productApi.searchCatalog(request);
      if (requestId !== this.activeSearch) {
        return;
      }
      this.products.set(result.items);
      this.page.set(result.page);
      this.totalElements.set(result.totalElements);
      this.totalPages.set(result.totalPages);
    } catch (error: unknown) {
      if (requestId === this.activeSearch) {
        this.errorMessage.set(getApiErrorMessage(error, 'No se pudieron cargar los productos.'));
      }
    } finally {
      if (requestId === this.activeSearch) {
        this.loading.set(false);
      }
    }
  }

  updateSearch(event: Event): void {
    const name = (event.target as HTMLInputElement).value;
    this.searchTerm.set(name);
    this.page.set(0);
    this.activeSearch++;
    this.loading.set(true);
    this.errorMessage.set(null);
    if (this.searchTimeout !== null) {
      clearTimeout(this.searchTimeout);
    }
    this.searchTimeout = setTimeout(() => {
      this.searchTimeout = null;
      void this.loadProducts(0, name);
    }, 250);
  }

  changePage(page: number): void {
    if (page >= 0 && page < this.totalPages() && page !== this.page()) {
      void this.loadProducts(page);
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
