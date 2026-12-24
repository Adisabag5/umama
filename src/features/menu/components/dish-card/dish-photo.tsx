import Image from "next/image";

type Props = {
  src: string | null;
  alt: string;
  soldOut: boolean;
  soldOutLabel: string;
  eager: boolean;
};

// The dish's photo, or an empty space; gray with a badge when sold out.
export function DishPhoto({ src, alt, soldOut, soldOutLabel, eager }: Props) {
  return (
    <div className="relative aspect-[16/10] bg-surface-soft">
      {src && (
        <Image
          src={src}
          alt={alt}
          fill
          loading={eager ? "eager" : "lazy"}
          sizes="(max-width: 448px) 100vw, 448px"
          className={`object-cover ${soldOut ? "grayscale" : ""}`}
        />
      )}
      {soldOut && (
        <span className="absolute start-3 top-3 rounded-lg bg-bar px-3 py-1 text-xs font-medium text-bar-ink">
          {soldOutLabel}
        </span>
      )}
    </div>
  );
}
