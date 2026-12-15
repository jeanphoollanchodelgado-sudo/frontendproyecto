import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { clientCartGuard } from './core/guards/client-cart.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./store/store-layout/store-layout').then((module) => module.StoreLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./store/home-page/home-page').then((module) => module.HomePageComponent)
      },
      {
        path: 'productos/:id',
        loadComponent: () => import('./store/product-detail-page/product-detail-page').then((module) => module.ProductDetailPageComponent)
      },
      {
        path: 'catalogo',
        loadComponent: () => import('./store/product-catalog-page/product-catalog-page').then((module) => module.ProductCatalogPageComponent)
      },
      {
        path: 'marcas',
        loadComponent: () => import('./store/brand-catalog-page/brand-catalog-page').then((module) => module.BrandCatalogPageComponent)
      },
      {
        path: 'login',
        loadComponent: () => import('./store/auth-page/auth-page').then((module) => module.AuthPageComponent)
      },
      {
        path: 'mi-cuenta',
        loadComponent: () => import('./store/auth-page/auth-page').then((module) => module.AuthPageComponent)
      },
      {
        path: 'carrito',
        canActivate: [clientCartGuard],
        loadComponent: () => import('./store/cart-page/cart-page').then((module) => module.CartPageComponent)
      },
      {
        path: 'checkout',
        canActivate: [clientCartGuard],
        loadComponent: () => import('./store/checkout-page/checkout-page').then((module) => module.CheckoutPageComponent)
      },
      {
        path: 'pedido-confirmado/:id',
        canActivate: [clientCartGuard],
        loadComponent: () => import('./store/order-detail-page/order-detail-page').then((module) => module.OrderDetailPageComponent),
        data: { confirmation: true }
      },
      {
        path: 'mis-pedidos/:id',
        canActivate: [clientCartGuard],
        loadComponent: () => import('./store/order-detail-page/order-detail-page').then((module) => module.OrderDetailPageComponent)
      },
      {
        path: 'mis-pedidos',
        canActivate: [clientCartGuard],
        loadComponent: () => import('./store/my-orders-page/my-orders-page').then((module) => module.MyOrdersPageComponent)
      }
    ]
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./admin/admin-layout/admin-layout').then((module) => module.AdminLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'productos/:id',
        loadComponent: () => import('./store/product-detail-page/product-detail-page').then((module) => module.ProductDetailPageComponent),
        data: { fromAdmin: true }
      },
      {
        path: 'productos',
        loadComponent: () => import('./admin/product-management-page/product-management-page').then((module) => module.ProductManagementPageComponent)
      },
      {
        path: 'marcas',
        loadComponent: () => import('./admin/reference-management-page/reference-management-page').then((module) => module.ReferenceManagementPageComponent),
        data: { catalogKind: 'brand' }
      },
      {
        path: 'categorias',
        loadComponent: () => import('./admin/reference-management-page/reference-management-page').then((module) => module.ReferenceManagementPageComponent),
        data: { catalogKind: 'category' }
      },
      {
        path: 'variantes',
        loadComponent: () => import('./admin/product-variant-management-page/product-variant-management-page').then((module) => module.ProductVariantManagementPageComponent)
      },
      {
        path: 'inventario',
        loadComponent: () => import('./admin/inventory-management-page/inventory-management-page').then((module) => module.InventoryManagementPageComponent)
      },
      {
        path: 'movimientos-stock',
        loadComponent: () => import('./admin/stock-movement-history-page/stock-movement-history-page').then((module) => module.StockMovementHistoryPageComponent)
      },
      {
        path: 'clientes',
        loadComponent: () => import('./admin/customer-management-page/customer-management-page').then((module) => module.CustomerManagementPageComponent)
      },
      {
        path: 'usuarios',
        loadComponent: () => import('./admin/user-management-page/user-management-page').then((module) => module.UserManagementPageComponent)
      },
      {
        path: 'pedidos',
        loadComponent: () => import('./admin/order-management-page/order-management-page').then((module) => module.OrderManagementPageComponent)
      },
      {
        path: 'pagos',
        loadComponent: () => import('./admin/payment-management-page/payment-management-page').then((module) => module.PaymentManagementPageComponent)
      },
      {
        path: 'comprobantes',
        loadComponent: () => import('./admin/receipt-management-page/receipt-management-page').then((module) => module.ReceiptManagementPageComponent)
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./admin/dashboard-page/dashboard-page').then((module) => module.DashboardPageComponent)
      },
    ]
  },
  {
    path: '**',
    loadComponent: () => import('./pages/not-found-page/not-found-page').then((module) => module.NotFoundPageComponent)
  }
];
