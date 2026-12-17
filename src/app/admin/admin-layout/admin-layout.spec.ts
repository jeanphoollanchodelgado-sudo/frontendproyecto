import { AdminLayoutComponent } from './admin-layout';
import { vi } from 'vitest';

describe('AdminLayoutComponent', () => {
  it('toggles the mobile menu or collapses the desktop sidebar', () => {
    const previousMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');
    const matchMedia = vi.fn().mockReturnValue({ matches: true });
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: matchMedia });
    const component = new AdminLayoutComponent();

    component.toggleMenu();
    expect(component.mobileMenuOpen()).toBe(true);
    expect(component.sidebarCollapsed()).toBe(false);
    component.closeMobileMenu();
    expect(component.mobileMenuOpen()).toBe(false);

    matchMedia.mockReturnValue({ matches: false });
    component.toggleMenu();
    expect(component.sidebarCollapsed()).toBe(true);
    component.toggleMenu();
    expect(component.sidebarCollapsed()).toBe(false);
    if (previousMatchMedia) {
      Object.defineProperty(window, 'matchMedia', previousMatchMedia);
    } else {
      delete (window as Partial<Window>).matchMedia;
    }
  });
});
