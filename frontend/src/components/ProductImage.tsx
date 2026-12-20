interface ProductImageProps {
  image?: string;
  alt: string;
  typeLabel?: string;
  variantClass?: string;
}

export function ProductImage({
  image,
  alt,
  typeLabel,
  variantClass,
}: ProductImageProps) {
  const cls = variantClass ? `ph ${variantClass}` : "ph";

  if (image) {
    return (
      <div className={cls}>
        <img className="full" src={image} alt={alt} />
      </div>
    );
  }

  return (
    <div className={cls}>
      <img className="ic" src="/images/monogram.png" alt="" />
      {typeLabel ? <span>{typeLabel}</span> : null}
    </div>
  );
}
