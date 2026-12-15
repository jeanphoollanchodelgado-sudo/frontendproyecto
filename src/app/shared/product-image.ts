export const productFallbackImage = '/shoe-hero.svg';

export function getProductImageSource(imageUrl: string | null): string {
  const value = imageUrl?.trim();
  if (!value) {
    return productFallbackImage;
  }

  if (/^https?:\/\/\S+$/i.test(value) || (value.startsWith('/') && !value.startsWith('//'))) {
    return value;
  }

  return productFallbackImage;
}

export function useProductImageFallback(event: Event): void {
  const image = event.currentTarget;
  if (image instanceof HTMLImageElement && image.dataset['fallback'] !== 'true') {
    image.dataset['fallback'] = 'true';
    image.src = productFallbackImage;
  }
}
