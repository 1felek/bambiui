import { brand } from "../studio/brand";

/** The logo with its full outline, as in the app icon. */
export const Mark = ({ className }: { className?: string }) => <svg className={className} viewBox="-12 -12 600 584" fill="none" stroke="currentColor" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <path stroke="none" fill="currentColor" fillRule="evenodd" d={`${brand.head} ${brand.face} ${brand.eye}`} />
  <path d={brand.head} />
</svg>;
