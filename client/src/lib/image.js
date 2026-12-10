// Shrinks an uploaded image to a sensible size and returns a data URL.
export function compressImage(file, { maxSize = 1280, quality = 0.82 } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`))
    reader.onload = () => {
      // SVGs and GIFs are kept as-is (resizing would break them).
      if (/image\/(svg\+xml|gif)/.test(file.type)) return resolve(reader.result)

      const img = new Image()
      img.onerror = () => reject(new Error(`${file.name} is not a valid image`))
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
        resolve(canvas.toDataURL(type, quality))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}
