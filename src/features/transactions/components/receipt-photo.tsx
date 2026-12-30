import { usePhotoImage } from '../hooks/use-photo-image'

interface ReceiptPhotoProps {
  file: File
  /** From 1. */
  number: number
  count: number
}

export function ReceiptPhoto({ file, number, count }: ReceiptPhotoProps) {
  const { cannotShow, image } = usePhotoImage(file)
  return (
    <li className="relative">
      <img
        {...image}
        alt={count > 1 ? `Photo ${number} of the receipt` : 'The receipt'}
        className="w-full rounded-sm shadow"
      />
      {cannotShow && (
        <p className="rounded-ui border border-edge bg-surface px-4 py-10 text-center text-muted">
          This photo cannot be shown here.
        </p>
      )}
      {count > 1 && (
        <span className="absolute top-1 right-1 rounded-sm border border-edge bg-surface px-1 text-[11px]">
          {number} of {count}
        </span>
      )}
    </li>
  )
}
