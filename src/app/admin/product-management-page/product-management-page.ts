import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { BrandApiService } from '../../core/services/brand-api.service';
import { CategoryApiService } from '../../core/services/category-api.service';
import { ProductApiService } from '../../core/services/product-api.service';
import { Brand } from '../../core/models/brand.models';
import { Category } from '../../core/models/category.models';
import { Product, ProductUpsertRequest } from '../../core/models/product.models';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { PenCurrencyPipe } from '../../shared/pen-currency.pipe';
import { confirmSaveAction } from '../../shared/confirm-save-action';
import { getProductImageSource, useProductImageFallback } from '../../shared/product-image';

const nonBlank: ValidatorFn = (control) =>
  typeof control.value === 'string' && control.value.trim().length === 0
    ? { required: true }
    : null;

interface ProductFormValue {
  name: FormControl<string>;
  description: FormControl<string>;
  purchasePrice: FormControl<number | null>;
  salePrice: FormControl<number | null>;
  imageUrl: FormControl<string>;
  idCategory: FormControl<string>;
  idBrand: FormControl<string>;
}

@Component({
  selector: 'app-product-management-page',
  standalone: true,
  imports: [
    PenCurrencyPipe,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    DialogModule,
    InputTextModule,
    SelectModule,
    TableModule,
    TagModule,
    TextareaModule,
    LoadingIndicatorComponent,
    PageContainerComponent
  ],
  templateUrl: './product-management-page.html',
  styleUrls: ['./product-management-page.css', './product-management-page-responsive.css']
})
export class ProductManagementPageComponent implements OnInit {
  private readonly productApi = inject(ProductApiService);
  private readonly brandApi = inject(BrandApiService);
  private readonly categoryApi = inject(CategoryApiService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly brands = signal<Brand[]>([]);
  readonly loading = signal(true);
  readonly referencesLoading = signal(true);
  readonly saving = signal(false);
  readonly deletingId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly referenceError = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly formVisible = signal(false);
  readonly editingProduct = signal<Product | null>(null);
  readonly filteredProducts = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    if (!search) {
      return this.products();
    }

    return this.products().filter((product) =>
      [
        product.name,
        product.idProduct,
        product.parentBrand?.name ?? '',
        product.parentCategory?.name ?? ''
      ].join(' ').toLocaleLowerCase().includes(search)
    );
  });

  readonly canManageProducts = computed(() =>
    !this.referencesLoading() &&
    !this.referenceError() &&
    this.categories().length > 0 &&
    this.brands().length > 0
  );

  readonly productForm = new FormGroup<ProductFormValue>({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, nonBlank] }),
    description: new FormControl('', { nonNullable: true }),
    purchasePrice: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
    salePrice: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
    imageUrl: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^(https?:\/\/|\/)\S+$/i)]
    }),
    idCategory: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    idBrand: new FormControl('', { nonNullable: true, validators: [Validators.required] })
  });

  ngOnInit(): void {
    void this.loadProducts();
    void this.loadReferences();
  }

  async loadProducts(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      this.products.set(await this.productApi.getAdminProducts());
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudieron cargar los productos.'));
    } finally {
      this.loading.set(false);
    }
  }

  async loadReferences(): Promise<void> {
    this.referencesLoading.set(true);
    this.referenceError.set(null);

    try {
      const [categories, brands] = await Promise.all([
        this.categoryApi.getCategories(),
        this.brandApi.getBrands()
      ]);
      this.categories.set(categories);
      this.brands.set(brands);
    } catch (error: unknown) {
      this.referenceError.set(
        getApiErrorMessage(error, 'No se pudieron cargar las categorías y marcas necesarias para guardar productos.')
      );
    } finally {
      this.referencesLoading.set(false);
    }
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  openCreateForm(): void {
    if (!this.canManageProducts()) {
      return;
    }

    this.editingProduct.set(null);
    this.productForm.reset({
      name: '',
      description: '',
      purchasePrice: null,
      salePrice: null,
      imageUrl: '',
      idCategory: '',
      idBrand: ''
    });
    this.formVisible.set(true);
  }

  openEditForm(product: Product): void {
    if (!this.canManageProducts()) {
      return;
    }

    this.editingProduct.set(product);
    this.productForm.reset({
      name: product.name,
      description: product.description ?? '',
      purchasePrice: product.purchasePrice ?? null,
      salePrice: product.salePrice,
      imageUrl: product.imageUrl ?? '',
      idCategory: product.parentCategory?.idCategory ?? '',
      idBrand: product.parentBrand?.idBrand ?? ''
    });
    this.formVisible.set(true);
  }

  closeForm(): void {
    if (this.saving()) {
      return;
    }
    this.formVisible.set(false);
    this.editingProduct.set(null);
  }

  async saveProduct(): Promise<void> {
    this.productForm.markAllAsTouched();
    if (this.productForm.invalid) {
      return;
    }

    const values = this.productForm.getRawValue();
    if (values.purchasePrice === null || values.salePrice === null) {
      return;
    }

    const request: ProductUpsertRequest = {
      name: values.name.trim(),
      description: values.description.trim() || null,
      purchasePrice: values.purchasePrice,
      salePrice: values.salePrice,
      imageUrl: values.imageUrl.trim() || null,
      idCategory: values.idCategory,
      idBrand: values.idBrand
    };

    const productBeingEdited = this.editingProduct();
    confirmSaveAction(
      this.confirmationService,
      productBeingEdited
        ? `¿Confirmar los cambios del producto "${request.name}"?`
        : `¿Confirmar el registro de "${request.name}"?`,
      () => {
        void this.persistProduct(request, productBeingEdited);
      }
    );
  }

  private async persistProduct(
    request: ProductUpsertRequest,
    productBeingEdited: Product | null
  ): Promise<void> {
    this.saving.set(true);

    try {
      const savedProduct = productBeingEdited
        ? await this.productApi.updateProduct(productBeingEdited.idProduct, request)
        : await this.productApi.createProduct(request);

      this.products.update((products) => productBeingEdited
        ? products.map((product) => product.idProduct === savedProduct.idProduct ? savedProduct : product)
        : [savedProduct, ...products]
      );
      this.formVisible.set(false);
      this.editingProduct.set(null);
      this.messageService.add({
        severity: 'success',
        summary: productBeingEdited ? 'Producto actualizado' : 'Producto registrado',
        detail: `${savedProduct.name} se guardó correctamente.`
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo guardar el producto',
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.saving.set(false);
    }
  }

  confirmDelete(product: Product): void {
    this.confirmationService.confirm({
      header: 'Eliminar producto',
      message: `¿Quieres eliminar “${product.name}”? Esta acción se enviará al backend.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        void this.deleteProduct(product);
      }
    });
  }

  async deleteProduct(product: Product): Promise<void> {
    this.deletingId.set(product.idProduct);

    try {
      await this.productApi.deleteProduct(product.idProduct);
      this.products.update((products) => products.filter((item) => item.idProduct !== product.idProduct));
      this.messageService.add({
        severity: 'success',
        summary: 'Producto eliminado',
        detail: `${product.name} se eliminó correctamente.`
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo eliminar el producto',
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.deletingId.set(null);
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
      return 'Sin estado';
    }
    return status.toUpperCase() === 'ACTIVE' ? 'Activo' : status;
  }

  statusSeverity(status: string | null): 'success' | 'secondary' {
    return status?.toUpperCase() === 'ACTIVE' ? 'success' : 'secondary';
  }
}
