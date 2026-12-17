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
import { ProductVariant } from '../../core/models/product-variant.models';
import { StockMovementCreateRequest, StockMovementType } from '../../core/models/stock-movement.models';
import { UserReference } from '../../core/models/user.models';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { ProductVariantApiService } from '../../core/services/product-variant-api.service';
import { StockMovementApiService } from '../../core/services/stock-movement-api.service';
import { UserApiService } from '../../core/services/user-api.service';
import { confirmSaveAction } from '../../shared/confirm-save-action';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';

interface InventoryFormValue {
  idProductVariant: FormControl<string>;
  idUser: FormControl<string>;
  movementType: FormControl<StockMovementType>;
  quantity: FormControl<number | null>;
  description: FormControl<string>;
}

interface VariantOption {
  idProductVariant: string;
  label: string;
}

interface UserOption {
  idUser: string;
  label: string;
}

const positiveInteger: ValidatorFn = (control) =>
  typeof control.value === 'number' && Number.isInteger(control.value) && control.value > 0
    ? null
    : { positiveInteger: true };

@Component({
  selector: 'app-inventory-management-page',
  standalone: true,
  imports: [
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
  templateUrl: './inventory-management-page.html',
  styleUrl: './inventory-management-page.css'
})
export class InventoryManagementPageComponent implements OnInit {
  private readonly variantApi = inject(ProductVariantApiService);
  private readonly stockMovementApi = inject(StockMovementApiService);
  private readonly userApi = inject(UserApiService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  readonly variants = signal<ProductVariant[]>([]);
  readonly users = signal<UserReference[]>([]);
  readonly inventoryLoading = signal(true);
  readonly usersLoading = signal(true);
  readonly saving = signal(false);
  readonly inventoryError = signal<string | null>(null);
  readonly usersError = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly movementFormVisible = signal(false);
  readonly movementTypes: { label: string; value: StockMovementType }[] = [
    { label: 'Entrada', value: 'ENTRY' },
    { label: 'Salida', value: 'EXIT' },
    { label: 'Ajuste de stock', value: 'ADJUSTMENT' }
  ];
  readonly variantOptions = computed<VariantOption[]>(() =>
    this.variants().map((variant) => ({
      idProductVariant: variant.idProductVariant,
      label: `${variant.productName} · talla ${variant.size ?? '—'} · ${variant.color ?? '—'} · código ${variant.barcode || '—'} · stock ${variant.stock ?? '—'}`
    }))
  );
  readonly userOptions = computed<UserOption[]>(() =>
    this.users().map((user) => ({
      idUser: user.idUser,
      label: `${user.firstName} ${user.surName ?? ''} · ${user.email}`.trim()
    }))
  );
  readonly canRegisterMovement = computed(() =>
    !this.inventoryLoading() && !this.usersLoading() &&
    !this.inventoryError() && !this.usersError() &&
    this.variants().length > 0 && this.users().length > 0
  );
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
        variant.stock?.toString() ?? '',
        variant.status ?? ''
      ].join(' ').toLocaleLowerCase().includes(search)
    );
  });

  readonly movementForm = new FormGroup<InventoryFormValue>({
    idProductVariant: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    idUser: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    movementType: new FormControl<StockMovementType>('ENTRY', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    quantity: new FormControl<number | null>(null, [Validators.required, positiveInteger]),
    description: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(200)] })
  });

  get quantityLabel(): string {
    return this.movementForm.controls.movementType.value === 'ADJUSTMENT'
      ? 'Stock final'
      : 'Cantidad';
  }

  ngOnInit(): void {
    void this.loadInventory();
    void this.loadUsers();
  }

  async loadInventory(): Promise<void> {
    this.inventoryLoading.set(true);
    this.inventoryError.set(null);
    try {
      this.variants.set(await this.variantApi.getVariants());
    } catch (error: unknown) {
      this.inventoryError.set(getApiErrorMessage(error, 'No se pudo cargar el inventario.'));
    } finally {
      this.inventoryLoading.set(false);
    }
  }

  async loadUsers(): Promise<void> {
    this.usersLoading.set(true);
    this.usersError.set(null);
    try {
      this.users.set(await this.userApi.getUsers());
    } catch (error: unknown) {
      this.usersError.set(getApiErrorMessage(error, 'No se pudieron cargar los usuarios requeridos para registrar movimientos.'));
    } finally {
      this.usersLoading.set(false);
    }
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  openMovementForm(variant?: ProductVariant): void {
    if (!this.canRegisterMovement()) {
      return;
    }
    this.movementForm.reset({
      idProductVariant: variant?.idProductVariant ?? '',
      idUser: '',
      movementType: 'ENTRY',
      quantity: null,
      description: ''
    });
    this.movementFormVisible.set(true);
  }

  closeMovementForm(): void {
    if (!this.saving()) {
      this.movementFormVisible.set(false);
    }
  }

  async saveMovement(): Promise<void> {
    this.movementForm.markAllAsTouched();
    if (this.movementForm.invalid) {
      return;
    }
    const values = this.movementForm.getRawValue();
    if (values.quantity === null || !Number.isInteger(values.quantity)) {
      return;
    }

    const request: StockMovementCreateRequest = {
      idProductVariant: values.idProductVariant,
      idUser: values.idUser,
      movementType: values.movementType,
      quantity: values.quantity,
      description: values.description.trim() || null
    };
    const movementType = this.movementTypeLabel(request.movementType).toLocaleLowerCase();
    confirmSaveAction(
      this.confirmationService,
      `¿Confirmar el registro de ${movementType} de ${request.quantity} unidades?`,
      () => {
        void this.persistMovement(request);
      }
    );
  }

  private async persistMovement(request: StockMovementCreateRequest): Promise<void> {
    this.saving.set(true);

    try {
      const saved = await this.stockMovementApi.createMovement(request);
      this.movementFormVisible.set(false);
      this.messageService.add({
        severity: 'success',
        summary: 'Movimiento registrado',
        detail: `${this.movementTypeLabel(saved.movementType)} de ${saved.quantity ?? request.quantity} unidades registrada.`
      });
      void this.loadInventory();
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: 'No se pudo registrar el movimiento',
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.saving.set(false);
    }
  }

  movementTypeLabel(type: string): string {
    switch (type.toUpperCase()) {
      case 'ENTRY':
        return 'Entrada';
      case 'EXIT':
        return 'Salida';
      case 'ADJUSTMENT':
        return 'Ajuste de stock';
      case 'SALE':
        return 'Venta';
      default:
        return type;
    }
  }

  isActive(status: string | null): boolean {
    return ['activo', 'active'].includes(status?.toLocaleLowerCase() ?? '');
  }

  statusLabel(status: string | null): string {
    if (!status) {
      return 'Sin estado';
    }
    return this.isActive(status) ? 'Activo' : status;
  }

}
