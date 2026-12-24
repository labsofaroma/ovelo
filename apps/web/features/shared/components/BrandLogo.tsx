import { cn } from "@ovelo/ui";
import { BRANDS, brandsIn, type BrandId } from "../brands";

/**
 * A service's logo beside its printed name. Decorative (empty alt): the text next to it always
 * carries the name, so screen readers do not hear it twice.
 */
export function BrandLogo({
  brand,
  size = 16,
  className,
}: {
  brand: BrandId;
  size?: number;
  className?: string;
}) {
  return (
    // Tiny local files, served as they are: next/image would only add its script.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={BRANDS[brand].src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      data-brand={brand}
      className={cn("inline-block shrink-0 rounded-[22%]", className)}
    />
  );
}

/** The logos of every known service named in `text`; nothing when it names none. */
export function BrandLogos({
  text,
  size,
  className,
}: {
  text: string | null | undefined;
  size?: number;
  className?: string;
}) {
  return brandsIn(text).map((brand) => (
    <BrandLogo key={brand} brand={brand} size={size} className={className} />
  ));
}
