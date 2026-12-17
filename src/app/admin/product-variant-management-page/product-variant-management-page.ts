import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { Product } from '../../core/models/product.models';
import { ProductVariant, ProductVariantUpsertRequest } from '../../core/models/product-variant.models';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { ProductApiService } from '../../core/services/product-api.service';
import { ProductVariantApiService } from '../../core/services/product-variant-api.service';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';
import { confirmSaveAction } from '../../shared/confirm-save-action';
import { VariantDetailPanelComponent } from './variant-detail-panel';

interface VariantFormValue {
  idProduct: FormControl<string>;
  size: FormControl<number | null>;
  color: FormControl<string>;
  barcode: FormControl<string>;
}

const nonBlank: ValidatorFn = (control) =>
  typeof control.value === 'string' && control.value.trim().length === 0
    ? { required: true }
    : null;

const positiveInteger: ValidatorFn = (control) =>
  typeof control.value === 'number' && Number.isInteger(control.value) && control.value > 0
    ? null
    : { positiveInteger: true };

@Component({
  selector: 'app-product-variant-management-page',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    SelectModule,
    TableModule,
    TagModule,
    LoadingIndicatorComponent,
    PageContainerComponent,
    VariantDetailPanelComponent
  ],
  templateUrl: './product-variant-management-page.html',
  styleUrl: './product-variant-management-page.css'
})
export class ProductVariantManagementPageComponent implements OnInit {
  private readonly variantApi = inject(ProductVariantApiService);
  private readonly productApi = inject(ProductApiService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  readonly variants = signal<ProductVariant[]>([]);
  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly productsLoading = signal(true);
  readonly saving = signal(false);
  readonly processingVariantId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly productsError = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly formVisible = signal(false);
  readonly editingVariant = signal<ProductVariant | null>(null);
  readonly detailsVisible = signal(false);
  readonly detailsLoading = signal(false);
  readonly detailsError = signal<string | null>(null);
  readonly detailsVariant = signal<ProductVariant | null>(null);
  readonly filteredVariants = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    if (!search) {
      return this.variants();
    }

    return this.variants().filter((variant) =>
      [
        variant.productName,
        variant.idProductVariant,
        variant.idProduct,
        variant.size?.toString() ?? '',
        variant.color ?? '',
        variant.barcode ?? '',
        variant.status ?? ''
      ].join(' ').toLocaleLowerCase().includes(search)
    );
  });
  readonly canManageVariants = computed(() =>
    !this.productsLoading() && !this.productsError() && this.products().length > 0
  );

  readonly variantForm = new FormGroup<VariantFormValue>({
    idProduct: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    size: new FormControl<number | null>(null, [Validators.required, positiveInteger]),
    color: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, nonBlank, Validators.maxLength(50)]
    }),
    barcode: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(50)] })
  });

  ngOnInit(): void {
    void this.loadVariants();
    void this.loadProducts();
  }

  async loadVariants(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      this.variants.set(await this.variantApi.getVariants());
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, 'No se pudieron cargar las variantes.'));
    } finally {
      this.loading.set(false);
    }
  }

  async loadProducts(): Promise<void> {
    this.productsLoading.set(true);
    this.productsError.set(null);
    try {
      this.products.set(await this.productApi.getProducts());
    } catch (error: unknown) {
      this.productsError.set(getApiErrorMessage(error, 'No se pudieron cargar los productos para el selector.'));
    } finally {
      this.productsLoading.set(false);
    }
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  openCreateForm(): void {
    if (!this.canManageVariants()) {
      return;
    }
    this.editingVariant.set(null);
    this.variantForm.reset({ idProduct: '', size: null, color: '', barcode: '' });
    this.formVisible.set(true);
  }

  openEditForm(variant: ProductVariant): void {
    if (!this.canManageVariants()) {
      return;
    }
    this.editingVariant.set(variant);
    this.variantForm.reset({
      idProduct: variant.idProduct,
      size: variant.size,
      color: variant.color ?? '',
      barcode: variant.barcode ?? ''
    });
    this.formVisible.set(true);
  }

  closeForm(): void {
    if (this.saving()) {
      return;
    }
    this.formVisible.set(false);
    this.editingVariant.set(null);
  }

  async saveVariant(): Promise<void> {
    this.variantForm.markAllAsTouched();
    if (this.variantForm.invalid) {
      return;
    }
    const values = this.variantForm.getRawValue();
    if (values.size === null || !Number.isInteger(values.size)) {
      return;
    }

    const request: ProductVariantUpsertRequest = {
      idProduct: values.idProduct,
      size: values.size,
      color: values.color.trim(),
      barcode: values.barcode.trim() || null
    };
    const editing = this.editingVariant();
    const productName = this.products().find((product) => product.idProduct === request.idProduct)?.name
      ?? editing?.productName
      ?? 'el producto seleccionado';
    confirmSaveAction(
      this.confirmationService,
      editing
        ? `¿Confirmar los cambios de la variante de "${productName}", talla ${request.size}?`
        : `¿Confirmar el registro de la variante para "${productName}", talla ${request.size}?`,
      () => {
        void this.persistVariant(request, editing);
      }
    );
  }

  private async persistVariant(
    request: ProductVariantUpsertRequest,
    editing: ProductVariant | null
  ): Promise<void> {
    this.saving.set(true);

    try {
      const saved = editing
        ? await this.variantApi.updateVariant(editing.idProductVariant, request)
        : await this.variantApi.createVariant(request);
      this.variants.update((variants) => editing
        ? variants.map((variant) =>
          variant.idProductVariant === saved.idProductVariant ? saved : variant
        )
        : [saved, ...variants]
      );
      this.formVisible.set(false);
      this.editingVariant.set(null);
      this.messageService.add({
        severity: 'success',
        summary: editing ? 'Variante actualizada' : 'Variante registrada',
        detail: `${saved.productName}, talla ${saved.size ?? '—'} ${saved.color ?? ''} se guardó correctamente.`
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo guardar la variante',
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.saving.set(false);
    }
  }

  async showDetails(variant: ProductVariant): Promise<void> {
    this.detailsVisible.set(true);
    this.detailsLoading.set(true);
    this.detailsError.set(null);
    this.detailsVariant.set(null);

    try {
      this.detailsVariant.set(await this.variantApi.getVariantById(variant.idProductVariant));
    } catch (error: unknown) {
      this.detailsError.set(getApiErrorMessage(error, 'No se pudo consultar la variante.'));
    } finally {
      this.detailsLoading.set(false);
    }
  }

  confirmDeactivate(variant: ProductVariant): void {
    this.confirmationService.confirm({
      header: 'Desactivar variante',
      message: `¿Quieres desactivar la variante de ${variant.productName}, talla ${variant.size ?? '—'} ${variant.color ?? ''}? El registro se conservará en el historial.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Desactivar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        void this.setVariantActive(variant, false);
      }
    });
  }

  confirmReactivate(variant: ProductVariant): void {
    this.confirmationService.confirm({
      header: 'Reactivar variante',
      message: `¿Quieres reactivar la variante de ${variant.productName}, talla ${variant.size ?? '—'} ${variant.color ?? ''}? Su estado cambiará a Activo y conservará el stock actual.`,
      icon: 'pi pi-check-circle',
      acceptLabel: 'Reactivar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-success',
      accept: () => {
        void this.setVariantActive(variant, true);
      }
    });
  }

  isInactive(status: string | null): boolean {
    return status?.toLocaleLowerCase() === 'inactivo' || status?.toLocaleLowerCase() === 'inactive';
  }

  statusLabel(status: string | null): string {
    if (!status) {
      return 'Sin estado';
    }
    return ['activo', 'active'].includes(status.toLocaleLowerCase()) ? 'Activo' : status;
  }

  statusSeverity(status: string | null): 'success' | 'secondary' {
    return ['activo', 'active'].includes(status?.toLocaleLowerCase() ?? '') ? 'success' : 'secondary';
  }

  private async setVariantActive(variant: ProductVariant, active: boolean): Promise<void> {
    this.processingVariantId.set(variant.idProductVariant);
    try {
      if (active) {
        const updated = await this.variantApi.activateVariant(variant.idProductVariant);
        this.variants.update((variants) => variants.map((item) =>
          item.idProductVariant === updated.idProductVariant ? updated : item
        ));
      } else {
        await this.variantApi.deactivateVariant(variant.idProductVariant);
        await this.loadVariants();
      }
      this.messageService.add({
        severity: 'success',
        summary: active ? 'Variante reactivada' : 'Variante desactivada',
        detail: `${variant.productName}, talla ${variant.size ?? '—'} ${variant.color ?? ''} se ${active ? 'reactivó' : 'desactivó'} correctamente.`
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: active ? 'No se pudo reactivar la variante' : 'No se pudo desactivar la variante',
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.processingVariantId.set(null);
    }
  }
}
