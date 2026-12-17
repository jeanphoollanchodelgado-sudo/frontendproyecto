import { routes } from './app.routes';

describe('application routes', () => {
  it('defines client-protected and admin route groups with lazy components', () => {
    const adminRoute = routes.find((route) => route.path === 'admin');
    const storeRoute = routes.find((route) => route.path === '');
    const storeChildren = storeRoute?.children ?? [];
    const adminChildren = adminRoute?.children ?? [];

    expect(storeChildren.some((route) => route.path === 'carrito' && route.canActivate?.length)).toBe(true);
    expect(storeChildren.some((route) => route.path === 'checkout' && route.canActivate?.length)).toBe(true);
    expect(adminRoute?.canActivate?.length).toBe(1);
    expect(adminChildren.find((route) => route.path === 'marcas')?.data?.['catalogKind']).toBe('brand');
    expect(adminChildren.find((route) => route.path === 'categorias')?.data?.['catalogKind']).toBe('category');

    const lazyRoutes = routes.flatMap((route) => route.children ?? [route])
      .filter((route) => route.loadComponent);
    expect(lazyRoutes.length).toBeGreaterThan(10);
    expect(lazyRoutes.every((route) => typeof route.loadComponent === 'function')).toBe(true);
  });
});
