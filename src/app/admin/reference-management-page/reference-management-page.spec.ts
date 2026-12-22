import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Brand } from '../../core/models/brand.models';
import { Category } from '../../core/models/category.models';
import { BrandApiService } from '../../core/services/brand-api.service';
import { CategoryApiService } from '../../core/services/category-api.service';
import { ReferenceManagementPageComponent } from './reference-management-page';
import { vi } from 'vitest';

const brand: Brand = {
  idBrand: 'brand-1',
  name: 'North',
  description: 'Outdoor shoes',
  logoUrl: 'https://example.com/north.svg',
  status: 'ACTIVE',
  createdAt: null,
  updatedAt: null
};

const category: Category = {
  idCategory: 'category-1',
  name: 'Running',
  description: 'Running shoes',
  status: 'ACTIVE',
  createdAt: null,
  updatedAt: null
};

describe('ReferenceManagementPageComponent for brands', () => {
  let fixture: ComponentFixture<ReferenceManagementPageComponent>;
  let component: ReferenceManagementPageComponent;
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let confirmations: Array<Parameters<ConfirmationService['confirm']>[0]>;
  let addMessage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    api = {
      getBrands: vi.fn().mockResolvedValue([brand]),
      getBrandById: vi.fn().mockResolvedValue(brand),
      createBrand: vi.fn().mockResolvedValue({ ...brand, idBrand: 'brand-2' }),
      updateBrand: vi.fn().mockResolvedValue(brand),
      deleteBrand: vi.fn().mockResolvedValue(undefined),
      getCategories: vi.fn().mockResolvedValue([category]),
      getCategoryById: vi.fn().mockResolvedValue(category),
      createCategory: vi.fn().mockResolvedValue({ ...category, idCategory: 'category-2' }),
      updateCategory: vi.fn().mockResolvedValue(category),
      deleteCategory: vi.fn().mockResolvedValue(undefined)
    };
    confirmations = [];
    addMessage = vi.fn();
    await configureTestModule('brand');
    fixture = TestBed.createComponent(ReferenceManagementPageComponent);
    component = fixture.componentInstance;
  });

  async function configureTestModule(kind: 'brand' | 'category'): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [ReferenceManagementPageComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: { catalogKind: kind } } } },
        { provide: BrandApiService, useValue: api },
        { provide: CategoryApiService, useValue: api },
        {
          provide: ConfirmationService,
          useValue: { confirm: (options: Parameters<ConfirmationService['confirm']>[0]) => confirmations.push(options) }
        },
        { provide: MessageService, useValue: { add: addMessage } }
      ]
    }).compileComponents();
  }

  it('loads, searches, creates, edits, and displays brand details', async () => {
    await component.loadRecords();
    expect(component.title).toBe('Marcas');
    expect(component.records()[0].logoUrl).toBe(brand.logoUrl);

    component.updateSearch({ target: { value: 'outdoor' } } as unknown as Event);
    expect(component.filteredRecords()).toHaveLength(1);
    component.updateSearch({ target: { value: 'missing' } } as unknown as Event);
    expect(component.filteredRecords()).toHaveLength(0);
    component.updateSearch({ target: { value: '' } } as unknown as Event);

    component.openCreateForm();
    component.recordForm.setValue({
      name: ' New brand ',
      description: ' ',
      logoUrl: 'https://example.com/logo.svg'
    });
    await component.saveRecord();
    expect(api['createBrand']).not.toHaveBeenCalled();
    await confirmations[0].accept?.();
    expect(api['createBrand']).toHaveBeenCalledWith({
      name: 'New brand',
      description: null,
      logoUrl: 'https://example.com/logo.svg'
    });
    await vi.waitFor(() => expect(component.records()[0].id).toBe('brand-2'));

    const saved = component.records()[0];
    component.openEditForm(saved);
    component.recordForm.controls.name.setValue('Updated brand');
    await component.saveRecord();
    expect(api['updateBrand']).not.toHaveBeenCalled();
    expect(confirmations[1].message).toContain('Confirmar los cambios de la marca');
    await confirmations[1].accept?.();
    expect(api['updateBrand']).toHaveBeenCalledWith('brand-2', expect.objectContaining({ name: 'Updated brand' }));

    await component.showDetails(component.records()[0]);
    expect(api['getBrandById']).toHaveBeenCalledWith('brand-2');
    expect(component.detailsRecord()?.logoUrl).toBe(brand.logoUrl);
  });

  it('reports brand load, save, detail, and delete errors and maps status labels', async () => {
    api['getBrands'].mockRejectedValueOnce(new Error('brands offline'));
    await component.loadRecords();
    expect(component.errorMessage()).toContain('brands offline');
    expect(component.loading()).toBe(false);

    component.openCreateForm();
    await component.saveRecord();
    expect(api['createBrand']).not.toHaveBeenCalled();

    component.recordForm.setValue({ name: 'North', description: '', logoUrl: '' });
    api['createBrand'].mockRejectedValueOnce(new Error('save failed'));
    await component.saveRecord();
    confirmations[0].accept?.();
    await vi.waitFor(() =>
      expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
    );

    api['getBrandById'].mockRejectedValueOnce(new Error('details failed'));
    await component.showDetails(component.records()[0] ?? {
      id: 'brand-1',
      name: 'North',
      description: null,
      logoUrl: null,
      status: null,
      createdAt: null,
      updatedAt: null
    });
    expect(component.detailsError()).toContain('details failed');

    component.records.set([{
      id: brand.idBrand,
      name: brand.name,
      description: brand.description,
      logoUrl: brand.logoUrl,
      status: brand.status,
      createdAt: brand.createdAt,
      updatedAt: brand.updatedAt
    }]);
    component.confirmDelete(component.records()[0]);
    api['deleteBrand'].mockRejectedValueOnce(new Error('delete failed'));
    confirmations[1].accept?.();
    await vi.waitFor(() => expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' })));

    expect(component.statusLabel('ACTIVE')).toBe('Activo');
    expect(component.statusLabel(null)).toBe('Sin estado');
    expect(component.statusSeverity('ACTIVE')).toBe('success');
    expect(component.statusSeverity('INACTIVE')).toBe('secondary');
  });
});

describe('ReferenceManagementPageComponent for categories', () => {
  let fixture: ComponentFixture<ReferenceManagementPageComponent>;
  let component: ReferenceManagementPageComponent;
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let confirmations: Array<Parameters<ConfirmationService['confirm']>[0]>;

  beforeEach(async () => {
    confirmations = [];
    api = {
      getBrands: vi.fn().mockResolvedValue([brand]),
      getBrandById: vi.fn().mockResolvedValue(brand),
      createBrand: vi.fn().mockResolvedValue(brand),
      updateBrand: vi.fn().mockResolvedValue(brand),
      deleteBrand: vi.fn().mockResolvedValue(undefined),
      getCategories: vi.fn().mockResolvedValue([category]),
      getCategoryById: vi.fn().mockResolvedValue(category),
      createCategory: vi.fn().mockResolvedValue({
        ...category,
        idCategory: 'category-2',
        name: 'Boots',
        description: 'winter'
      }),
      updateCategory: vi.fn().mockResolvedValue(category),
      deleteCategory: vi.fn().mockResolvedValue(undefined)
    };
    await TestBed.configureTestingModule({
      imports: [ReferenceManagementPageComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { snapshot: { data: { catalogKind: 'category' } } } },
        { provide: BrandApiService, useValue: api },
        { provide: CategoryApiService, useValue: api },
        {
          provide: ConfirmationService,
          useValue: { confirm: (options: Parameters<ConfirmationService['confirm']>[0]) => confirmations.push(options) }
        },
        { provide: MessageService, useValue: { add: vi.fn() } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(ReferenceManagementPageComponent);
    component = fixture.componentInstance;
  });

  it('persists and loads category records without brand-only logo data', async () => {
    await component.loadRecords();
    expect(component.title).toBe('Categorías');
    expect(component.records()[0].logoUrl).toBeNull();
    await component.showDetails(component.records()[0]);
    expect(api['getCategoryById']).toHaveBeenCalledWith('category-1');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.record-detail__intro h2').textContent.trim())
      .toBe('Running');
    expect(fixture.nativeElement.querySelector('.record-detail__item code').textContent.trim())
      .toBe('category-1');
    expect(fixture.nativeElement.querySelector('.record-detail__actions button').textContent)
      .toContain('Cerrar');

    component.openCreateForm();
    component.recordForm.setValue({ name: ' Boots ', description: ' winter ', logoUrl: '' });
    await component.saveRecord();
    expect(api['createCategory']).not.toHaveBeenCalled();
    await confirmations[0].accept?.();
    expect(api['createCategory']).toHaveBeenCalledWith({ name: 'Boots', description: 'winter' });
    await vi.waitFor(() => expect(component.records()[0].id).toBe('category-2'));

    component.openEditForm(component.records()[0]);
    await component.saveRecord();
    expect(api['updateCategory']).not.toHaveBeenCalled();
    expect(confirmations[1].message).toContain('Confirmar los cambios de la categoría');
    await confirmations[1].accept?.();
    expect(api['updateCategory']).toHaveBeenCalledWith('category-2', expect.objectContaining({ name: 'Boots' }));
  });
});
