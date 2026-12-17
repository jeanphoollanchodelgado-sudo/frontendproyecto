import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Brand } from '../../core/models/brand.models';
import { Category } from '../../core/models/category.models';
import { Product } from '../../core/models/product.models';
import { BrandApiService } from '../../core/services/brand-api.service';
import { CategoryApiService } from '../../core/services/category-api.service';
import { ProductApiService } from '../../core/services/product-api.service';
import { ProductManagementPageComponent } from './product-management-page';
import { vi } from 'vitest';

const category: Category = {
  idCategory: 'category-1',
  name: 'Running',
  description: null,
  status: 'ACTIVE',
  createdAt: null,
  updatedAt: null
};

const brand: Brand = {
  idBrand: 'brand-1',
  name: 'North',
  description: null,
  logoUrl: null,
  status: 'ACTIVE',
  createdAt: null,
  updatedAt: null
};

const product: Product = {
  idProduct: 'product-1',
  name: 'Runner',
  description: 'Light shoe',
  purchasePrice: 40,
  salePrice: 70,
  imageUrl: null,
  status: 'ACTIVE',
  parentBrand: brand,
  parentCategory: category
};

describe('ProductManagementPageComponent', () => {
  let fixture: ComponentFixture<ProductManagementPageComponent>;
  let component: ProductManagementPageComponent;
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let confirmations: Array<Parameters<ConfirmationService['confirm']>[0]>;
  let addMessage: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    api = {
      getAdminProducts: vi.fn().mockResolvedValue([product]),
      getCategories: vi.fn().mockResolvedValue([category]),
      getBrands: vi.fn().mockResolvedValue([brand]),
      createProduct: vi.fn().mockResolvedValue({ ...product, idProduct: 'product-2' }),
      updateProduct: vi.fn().mockResolvedValue(product),
      deleteProduct: vi.fn().mockResolvedValue(undefined)
    };
    confirmations = [];
    addMessage = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ProductManagementPageComponent],
      providers: [
        provideRouter([]),
        { provide: ProductApiService, useValue: api },
        { provide: CategoryApiService, useValue: api },
        { provide: BrandApiService, useValue: api },
        {
          provide: ConfirmationService,
          useValue: { confirm: (options: Parameters<ConfirmationService['confirm']>[0]) => confirmations.push(options) }
        },
        { provide: MessageService, useValue: { add: addMessage } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(ProductManagementPageComponent);
    component = fixture.componentInstance;
  });

  it('loads products and references, and filters by name, brand, and category', async () => {
    await Promise.all([component.loadProducts(), component.loadReferences()]);
    expect(component.canManageProducts()).toBe(true);
    expect(component.products()).toEqual([product]);

    component.updateSearch({ target: { value: 'north' } } as unknown as Event);
    expect(component.filteredProducts()).toEqual([product]);
    component.updateSearch({ target: { value: 'running' } } as unknown as Event);
    expect(component.filteredProducts()).toEqual([product]);
    component.updateSearch({ target: { value: 'unknown' } } as unknown as Event);
    expect(component.filteredProducts()).toEqual([]);
    component.updateSearch({ target: { value: '' } } as unknown as Event);
    expect(component.filteredProducts()).toEqual([product]);
  });

  it('creates and updates products with normalized form values', async () => {
    await Promise.all([component.loadProducts(), component.loadReferences()]);
    component.openCreateForm();
    component.productForm.setValue({
      name: ' Runner 2 ',
      description: ' ',
      purchasePrice: 30,
      salePrice: 60,
      imageUrl: '',
      idCategory: 'category-1',
      idBrand: 'brand-1'
    });

    await component.saveProduct();

    expect(api['createProduct']).not.toHaveBeenCalled();
    expect(confirmations[0]).toEqual(expect.objectContaining({
      header: 'Confirmación',
      message: '¿Confirmar el registro de "Runner 2"?',
      acceptLabel: 'Aceptar',
      rejectLabel: 'Cancelar'
    }));
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(api['createProduct']).toHaveBeenCalled());

    expect(api['createProduct']).toHaveBeenCalledWith({
      name: 'Runner 2',
      description: null,
      purchasePrice: 30,
      salePrice: 60,
      imageUrl: null,
      idCategory: 'category-1',
      idBrand: 'brand-1'
    });
    expect(component.products()[0].idProduct).toBe('product-2');

    component.openEditForm(product);
    component.productForm.controls.salePrice.setValue(75);
    await component.saveProduct();
    expect(api['updateProduct']).not.toHaveBeenCalled();
    expect(confirmations[1].message).toContain('Confirmar los cambios del producto');
    await confirmations[1].accept?.();
    expect(api['updateProduct']).toHaveBeenCalledWith('product-1', expect.objectContaining({ salePrice: 75 }));
    expect(component.products().map((savedProduct) => savedProduct.idProduct))
      .toEqual(['product-2', 'product-1']);
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }));
  });

  it('rejects invalid values and handles load, save, and delete errors', async () => {
    component.openCreateForm();
    await component.saveProduct();
    expect(api['createProduct']).not.toHaveBeenCalled();

    api['getAdminProducts'].mockRejectedValueOnce(new Error('products offline'));
    api['getCategories'].mockRejectedValueOnce(new Error('references offline'));
    await Promise.all([component.loadProducts(), component.loadReferences()]);
    expect(component.errorMessage()).toContain('products offline');
    expect(component.referenceError()).toContain('references offline');
    expect(component.canManageProducts()).toBe(false);
    component.openCreateForm();
    expect(component.formVisible()).toBe(false);

    component.referencesLoading.set(false);
    component.referenceError.set(null);
    component.categories.set([category]);
    component.brands.set([brand]);
    component.openCreateForm();
    component.productForm.setValue({
      name: 'New product',
      description: '',
      purchasePrice: 20,
      salePrice: 30,
      imageUrl: '',
      idCategory: 'category-1',
      idBrand: 'brand-1'
    });
    api['createProduct'].mockRejectedValueOnce(new Error('save failed'));
    await component.saveProduct();
    confirmations[0].accept?.();
    await vi.waitFor(() =>
      expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }))
    );

    api['deleteProduct'].mockRejectedValueOnce(new Error('delete failed'));
    await component.deleteProduct(product);
    expect(component.deletingId()).toBeNull();
    expect(addMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error' }));
  });

  it('confirms deletion and formats status and image fields', async () => {
    component.products.set([product]);
    component.confirmDelete(product);
    confirmations[0].accept?.();
    await vi.waitFor(() => expect(api['deleteProduct']).toHaveBeenCalledWith('product-1'));
    expect(component.products()).toEqual([]);

    expect(component.imageSource(null)).toBe('/shoe-hero.svg');
    expect(component.statusLabel('ACTIVE')).toBe('Activo');
    expect(component.statusLabel('INACTIVE')).toBe('INACTIVE');
    expect(component.statusLabel(null)).toBe('Sin estado');
    expect(component.statusSeverity('ACTIVE')).toBe('success');
    expect(component.statusSeverity(null)).toBe('secondary');
  });
});
