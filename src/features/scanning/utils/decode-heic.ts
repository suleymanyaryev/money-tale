/** A HEIC as an upright JPEG of the same size. In a worker, as a photo takes seconds. */
export function decodeHeic(file: Blob) {
  return new Promise<Blob>((resolve, reject) => {
    const worker = new Worker(new URL('heic-worker.ts', import.meta.url), { type: 'module' })
    const end = (jpeg?: Blob) => {
      worker.terminate()
      if (jpeg) {
        resolve(jpeg)
      } else {
        reject(new Error('The HEIC could not be decoded'))
      }
    }
    worker.addEventListener('message', ({ data }: MessageEvent<Blob | undefined>) => end(data))
    worker.addEventListener('error', () => end())
    worker.postMessage(file)
  })
}
