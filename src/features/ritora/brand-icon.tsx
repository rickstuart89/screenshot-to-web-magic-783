import appIcon from '@/assets/milestobooks-app-icon.png.asset.json';

/** Decorative beside a product name or a labelled heading. */
export function BrandIcon({ className = '', lazy = false }: { className?: string; lazy?: boolean }) {
  return <img src={appIcon.url} alt="" width={40} height={40} loading={lazy ? 'lazy' : 'eager'} className={`shrink-0 rounded-lg object-contain ${className}`} />;
}