import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category } from '../../core/models/category.models';
import { Product } from '../../core/models/product.models';
import { CategoryApiService } from '../../core/services/category-api.service';
import { ProductApiService } from '../../core/services/product-api.service';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { getProductImageSource, useProductImageFallback } from '../../shared/product-image';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';

const categoryTones = ['rose', 'sand', 'blue', 'green'];
const categoryIcons = ['pi pi-heart', 'pi pi-user', 'pi pi-bolt', 'pi pi-star'];

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [PenCurrencyPipe, RouterLink, PageContainerComponent],
  templateUrl: './home-page.html',
  styleUrls: [
    './home-page.css',
    './home-page-sections.css',
    './home-page-showcase.css',
    './home-page-responsive.css'
  ]
})
export class HomePageComponent implements OnInit {
  private readonly categoryApi = inject(CategoryApiService);
  private readonly productApi = inject(ProductApiService);

  readonly categories = signal<Category[]>([]);
  readonly categoriesLoading = signal(true);
  readonly categoriesError = signal<string | null>(null);
  readonly products = signal<Product[]>([]);
  readonly productsLoading = signal(true);
  readonly productsError = signal<string | null>(null);
  readonly searchText = signal('');
  readonly selectedCategoryId = signal('');

  readonly filteredProducts = computed(() => {
    const text = this.searchText().trim().toLocaleLowerCase();
    const categoryId = this.selectedCategoryId();

    return this.products().filter((product) => {
      const matchesCategory = !categoryId
        || product.idCategory === categoryId
        || product.parentCategory?.idCategory === categoryId;

      const matchesSearch = !text
        || product.name.toLocaleLowerCase().includes(text)
        || (product.brandName ?? product.parentBrand?.name ?? '').toLocaleLowerCase().includes(text);

      return matchesCategory && matchesSearch;
    });
  });

  ngOnInit(): void {
    void this.loadCategories();
    void this.loadProducts();
  }

  async loadCategories(): Promise<void> {
    this.categoriesLoading.set(true);
    this.categoriesError.set(null);
    try {
      this.categories.set(await this.categoryApi.getCategories());
    } catch (error: unknown) {
      this.categoriesError.set(getApiErrorMessage(error, 'No se pudieron cargar las categorías.'));
    } finally {
      this.categoriesLoading.set(false);
    }
  }

  async loadProducts(): Promise<void> {
    this.productsLoading.set(true);
    this.productsError.set(null);
    try {
      this.products.set(await this.productApi.getProducts());
    } catch (error: unknown) {
      this.productsError.set(getApiErrorMessage(error, 'No se pudieron cargar los productos.'));
    } finally {
      this.productsLoading.set(false);
    }
  }

  updateSearch(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
  }

  selectCategory(idCategory: string): void {
    this.selectedCategoryId.set(idCategory);
  }

  imageSource(imageUrl: string | null): string {
    return getProductImageSource(imageUrl);
  }

  replaceBrokenImage(event: Event): void {
    useProductImageFallback(event);
  }

  categoryTone(index: number): string {
    return categoryTones[index % categoryTones.length];
  }

  categoryIcon(index: number): string {
    return categoryIcons[index % categoryIcons.length];
  }
}
