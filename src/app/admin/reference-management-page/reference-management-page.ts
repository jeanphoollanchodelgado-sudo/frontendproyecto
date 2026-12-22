import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { Brand } from '../../core/models/brand.models';
import { Category } from '../../core/models/category.models';
import { getApiErrorMessage } from '../../core/services/api-error-message';
import { BrandApiService } from '../../core/services/brand-api.service';
import { CategoryApiService } from '../../core/services/category-api.service';
import { confirmSaveAction } from '../../shared/confirm-save-action';
import { LoadingIndicatorComponent } from '../../shared/loading-indicator/loading-indicator';
import { PageContainerComponent } from '../../shared/page-container/page-container';

type CatalogKind = 'brand' | 'category';

interface CatalogRecord {
  id: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  status: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

interface CatalogFormValue {
  name: FormControl<string>;
  description: FormControl<string>;
  logoUrl: FormControl<string>;
}

interface CatalogUpsertRequest {
  name: string;
  description: string | null;
  logoUrl?: string | null;
}

const nonBlank: ValidatorFn = (control) =>
  typeof control.value === 'string' && control.value.trim().length === 0
    ? { required: true }
    : null;

@Component({
  selector: 'app-reference-management-page',
  standalone: true,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    TableModule,
    TagModule,
    TextareaModule,
    LoadingIndicatorComponent,
    PageContainerComponent
  ],
  templateUrl: './reference-management-page.html',
  styleUrls: ['./reference-management-page.css', './reference-detail.css']
})
export class ReferenceManagementPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly brandApi = inject(BrandApiService);
  private readonly categoryApi = inject(CategoryApiService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly messageService = inject(MessageService);

  readonly catalogKind = this.readCatalogKind();
  readonly title = this.catalogKind === 'brand' ? 'Marcas' : 'Categorías';
  readonly singularTitle = this.catalogKind === 'brand' ? 'marca' : 'categoría';
  readonly singularTitleCapitalized = this.catalogKind === 'brand' ? 'Marca' : 'Categoría';
  readonly records = signal<CatalogRecord[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly formVisible = signal(false);
  readonly editingRecord = signal<CatalogRecord | null>(null);
  readonly deletingId = signal<string | null>(null);
  readonly detailsVisible = signal(false);
  readonly detailsLoading = signal(false);
  readonly detailsError = signal<string | null>(null);
  readonly detailsRecord = signal<CatalogRecord | null>(null);
  readonly filteredRecords = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    if (!search) {
      return this.records();
    }

    return this.records().filter((record) =>
      [record.id, record.name, record.description ?? '', record.status ?? '']
        .join(' ')
        .toLocaleLowerCase()
        .includes(search)
    );
  });

  readonly recordForm = new FormGroup<CatalogFormValue>({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, nonBlank] }),
    description: new FormControl('', { nonNullable: true }),
    logoUrl: new FormControl('', {
      nonNullable: true,
      validators: [Validators.pattern(/^(https?:\/\/\S+|\/(?!\/)[^\s]*)?$/i)]
    })
  });

  ngOnInit(): void {
    void this.loadRecords();
  }

  async loadRecords(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    try {
      if (this.catalogKind === 'brand') {
        this.records.set((await this.brandApi.getBrands()).map((brand) => this.fromBrand(brand)));
      } else {
        this.records.set((await this.categoryApi.getCategories()).map((category) => this.fromCategory(category)));
      }
    } catch (error: unknown) {
      this.errorMessage.set(getApiErrorMessage(error, `No se pudieron cargar ${this.title.toLocaleLowerCase()}.`));
    } finally {
      this.loading.set(false);
    }
  }

  updateSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  openCreateForm(): void {
    this.editingRecord.set(null);
    this.recordForm.reset({ name: '', description: '', logoUrl: '' });
    this.formVisible.set(true);
  }

  openEditForm(record: CatalogRecord): void {
    this.editingRecord.set(record);
    this.recordForm.reset({
      name: record.name,
      description: record.description ?? '',
      logoUrl: record.logoUrl ?? ''
    });
    this.formVisible.set(true);
  }

  closeForm(): void {
    if (this.saving()) {
      return;
    }
    this.formVisible.set(false);
    this.editingRecord.set(null);
  }

  async saveRecord(): Promise<void> {
    this.recordForm.markAllAsTouched();
    if (this.recordForm.invalid) {
      return;
    }

    const values = this.recordForm.getRawValue();
    const request: CatalogUpsertRequest = {
      name: values.name.trim(),
      description: values.description.trim() || null,
      ...(this.catalogKind === 'brand' ? { logoUrl: values.logoUrl.trim() || null } : {})
    };
    const editing = this.editingRecord();
    confirmSaveAction(
      this.confirmationService,
      editing
        ? `¿Confirmar los cambios de la ${this.singularTitle} "${request.name}"?`
        : `¿Confirmar el registro de la ${this.singularTitle} "${request.name}"?`,
      () => this.persistAndUpdate(editing, request)
    );
  }

  private async persistAndUpdate(
    editing: CatalogRecord | null,
    request: CatalogUpsertRequest
  ): Promise<void> {
    this.saving.set(true);

    try {
      const saved = await this.persistRecord(editing?.id ?? null, request);
      this.records.update((records) => editing
        ? records.map((record) => record.id === saved.id ? saved : record)
        : [saved, ...records]
      );
      this.formVisible.set(false);
      this.editingRecord.set(null);
      this.messageService.add({
        severity: 'success',
        summary: editing
          ? `${this.singularTitleCapitalized} actualizada`
          : `${this.singularTitleCapitalized} registrada`,
        detail: `${saved.name} se guardó correctamente.`
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: `No se pudo guardar ${this.singularTitle}`,
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.saving.set(false);
    }
  }

  async showDetails(record: CatalogRecord): Promise<void> {
    this.detailsVisible.set(true);
    this.detailsLoading.set(true);
    this.detailsError.set(null);
    this.detailsRecord.set(null);

    try {
      const result = this.catalogKind === 'brand'
        ? this.fromBrand(await this.brandApi.getBrandById(record.id))
        : this.fromCategory(await this.categoryApi.getCategoryById(record.id));
      this.detailsRecord.set(result);
    } catch (error: unknown) {
      this.detailsError.set(getApiErrorMessage(error, `No se pudo consultar la ${this.singularTitle}.`));
    } finally {
      this.detailsLoading.set(false);
    }
  }

  confirmDelete(record: CatalogRecord): void {
    this.confirmationService.confirm({
      header: `Eliminar ${this.singularTitle}`,
      message: `¿Quieres eliminar “${record.name}”? Esta acción se enviará al backend.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Eliminar',
      rejectLabel: 'Cancelar',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        void this.deleteRecord(record);
      }
    });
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

  private readCatalogKind(): CatalogKind {
    const value: unknown = this.route.snapshot.data['catalogKind'];
    if (value !== 'brand' && value !== 'category') {
      throw new Error('La ruta de administración requiere un tipo de catálogo válido.');
    }
    return value;
  }

  private async persistRecord(id: string | null, request: CatalogUpsertRequest): Promise<CatalogRecord> {
    if (this.catalogKind === 'brand') {
      const saved = id
        ? await this.brandApi.updateBrand(id, request)
        : await this.brandApi.createBrand(request);
      return this.fromBrand(saved);
    }

    const saved = id
      ? await this.categoryApi.updateCategory(id, request)
      : await this.categoryApi.createCategory(request);
    return this.fromCategory(saved);
  }

  private async deleteRecord(record: CatalogRecord): Promise<void> {
    this.deletingId.set(record.id);

    try {
      if (this.catalogKind === 'brand') {
        await this.brandApi.deleteBrand(record.id);
      } else {
        await this.categoryApi.deleteCategory(record.id);
      }
      this.records.update((records) => records.filter((item) => item.id !== record.id));
      this.messageService.add({
        severity: 'success',
        summary: `${this.singularTitleCapitalized} eliminada`,
        detail: `${record.name} se eliminó correctamente.`
      });
    } catch (error: unknown) {
      this.messageService.add({
        severity: 'error',
        summary: `No se pudo eliminar ${this.singularTitle}`,
        detail: getApiErrorMessage(error, 'La solicitud al backend no se completó.')
      });
    } finally {
      this.deletingId.set(null);
    }
  }

  private fromBrand(brand: Brand): CatalogRecord {
    return {
      id: brand.idBrand,
      name: brand.name,
      description: brand.description,
      logoUrl: brand.logoUrl ?? null,
      status: brand.status,
      createdAt: brand.createdAt,
      updatedAt: brand.updatedAt
    };
  }

  private fromCategory(category: Category): CatalogRecord {
    return {
      id: category.idCategory,
      name: category.name,
      description: category.description,
      logoUrl: null,
      status: category.status,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt
    };
  }
}
