import { useEffect, useRef, useState } from 'react'
import { showablePhoto } from '@/features/scanning'

/** For the `img` that shows the file of a photo. Its address is let go when it leaves the page. */
export function usePhotoImage(file: File) {
  const imageRef = useRef<HTMLImageElement>(null)
  const [cannotShow, setCannotShow] = useState(false)
  useEffect(() => {
    let url: string | undefined
    let hasLeft = false
    const show = async () => {
      try {
        const photo = await showablePhoto(file)
        if (!hasLeft) {
          url = URL.createObjectURL(photo)
          imageRef.current!.src = url
        }
      } catch {
        setCannotShow(true)
      }
    }
    void show()
    return () => {
      hasLeft = true
      if (url) {
        URL.revokeObjectURL(url)
      }
    }
  }, [file])

  return {
    cannotShow,
    image: { ref: imageRef, hidden: cannotShow, onError: () => setCannotShow(true) },
  }
}
