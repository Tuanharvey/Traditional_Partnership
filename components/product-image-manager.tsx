'use client'

import Cropper, { type Area } from 'react-easy-crop'
import { useEffect, useRef, useState } from 'react'
import { Crop, ImagePlus, X } from 'lucide-react'

export type ProductImageFile = {
  id: string
  file: File
}

type ProductImageManagerProps = {
  images: ProductImageFile[]
  onChange: (images: ProductImageFile[]) => void
  onNotice: (message: string, kind: 'error' | 'success') => void
  disabled?: boolean
}

const maximumImages = 6
const maximumImageSize = 5 * 1024 * 1024
const supportedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/bmp', 'image/heic', 'image/heif'])
const cropRatios = [
  { label: 'Vuông 1:1', value: 1 },
  { label: 'Ngang 4:3', value: 4 / 3 },
  { label: 'Dọc 3:4', value: 3 / 4 },
]

async function normalizeImageFile(file: File) {
  if (!/image\/(heic|heif)/i.test(file.type) && !/\.(heic|heif)$/i.test(file.name)) return file

  try {
    const { default: convertHeic } = await import('heic2any')
    const converted = await convertHeic({ blob: file, toType: 'image/jpeg', quality: 0.9 })
    const jpeg = Array.isArray(converted) ? converted[0] : converted
    if (!jpeg) throw new Error('HEIC conversion returned no image')
    const bitmap = await createImageBitmap(jpeg)
    const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Image conversion is unavailable')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const compressed = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error('JPEG compression failed')), 'image/jpeg', 0.88))
    return new File([compressed], file.name.replace(/\.(heic|heif)$/i, '.jpg'), { type: 'image/jpeg', lastModified: Date.now() })
  } catch {
    throw new Error('Không thể chuyển ảnh HEIC trên thiết bị này. Hãy xuất ảnh dưới dạng JPG rồi thử lại.')
  }
}

function createCroppedFile(source: string, area: Area, original: File) {
  return new Promise<File>((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      const scale = Math.min(1, 1800 / Math.max(area.width, area.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(area.width * scale))
      canvas.height = Math.max(1, Math.round(area.height * scale))
      const context = canvas.getContext('2d')
      if (!context) {
        reject(new Error('Trình duyệt chưa thể xử lý ảnh này.'))
        return
      }

      context.drawImage(
        image,
        area.x,
        area.y,
        area.width,
        area.height,
        0,
        0,
        canvas.width,
        canvas.height,
      )
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Chưa thể cắt ảnh. Vui lòng thử lại.'))
          return
        }
        resolve(new File([blob], original.name, { type: blob.type, lastModified: Date.now() }))
      }, original.type === 'image/jpeg' || original.type === 'image/webp' ? original.type : 'image/png', original.type === 'image/png' ? undefined : 0.92)
    }
    image.onerror = () => reject(new Error('Không thể đọc ảnh để cắt.'))
    image.src = source
  })
}

export function ProductImageManager({ images, onChange, onNotice, disabled = false }: ProductImageManagerProps) {
  const [previews, setPreviews] = useState<{ id: string; url: string }[]>([])
  const [viewingImageId, setViewingImageId] = useState<string | null>(null)
  const [croppingImageId, setCroppingImageId] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [aspect, setAspect] = useState(1)
  const [croppedArea, setCroppedArea] = useState<Area | null>(null)
  const [cropPending, setCropPending] = useState(false)
  const [processingFiles, setProcessingFiles] = useState(false)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const previewDialogRef = useRef<HTMLDialogElement>(null)
  const cropDialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const nextPreviews = images.map(({ id, file }) => ({ id, url: URL.createObjectURL(file) }))
    setPreviews(nextPreviews)
    return () => nextPreviews.forEach(({ url }) => URL.revokeObjectURL(url))
  }, [images])

  useEffect(() => {
    const dialog = previewDialogRef.current
    if (!dialog) return
    if (viewingImageId && !dialog.open) dialog.showModal()
    if (!viewingImageId && dialog.open) dialog.close()
  }, [viewingImageId])

  useEffect(() => {
    const dialog = cropDialogRef.current
    if (!dialog) return
    if (croppingImageId && !dialog.open) dialog.showModal()
    if (!croppingImageId && dialog.open) dialog.close()
  }, [croppingImageId])

  const viewingImage = images.find(({ id }) => id === viewingImageId)
  const viewingPreview = previews.find(({ id }) => id === viewingImageId)
  const croppingImage = images.find(({ id }) => id === croppingImageId)
  const croppingPreview = previews.find(({ id }) => id === croppingImageId)

  async function handleFilesChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const selected = Array.from(input.files ?? [])
    input.value = ''
    const isHeic = (file: File) => /image\/(heic|heif)/i.test(file.type) || /\.(heic|heif)$/i.test(file.name)
    const accepted = selected.filter((file) => (supportedTypes.has(file.type) || isHeic(file)) && file.size > 0 && file.size <= maximumImageSize)
    const remaining = Math.max(0, maximumImages - images.length)
    const candidates = accepted.slice(0, remaining)
    const messages: string[] = []

    if (accepted.length !== selected.length) messages.push('Bỏ qua ảnh không đúng định dạng hoặc lớn hơn 5 MB.')
    if (accepted.length > remaining) messages.push(`Mỗi sản phẩm có tối đa ${maximumImages} ảnh.`)

    setProcessingFiles(true)
    try {
      const normalized = await Promise.all(candidates.map(async (file) => ({ id: crypto.randomUUID(), file: await normalizeImageFile(file) })))
      onChange([...images, ...normalized])
      if (messages.length) onNotice(messages.join(' '), 'error')
    } catch (error) {
      onNotice(error instanceof Error ? error.message : 'Chưa thể đọc ảnh đã chọn.', 'error')
    } finally {
      setProcessingFiles(false)
    }
  }

  function removeImage(id: string) {
    onChange(images.filter((image) => image.id !== id))
    if (viewingImageId === id) setViewingImageId(null)
    if (croppingImageId === id) setCroppingImageId(null)
    onNotice('Ảnh đã được xóa khỏi danh sách sản phẩm.', 'success')
  }

  function openCropper(id: string) {
    setCrop({ x: 0, y: 0 })
    setZoom(1)
    setAspect(1)
    setCroppedArea(null)
    setCroppingImageId(id)
  }

  async function saveCrop() {
    if (!croppingImage || !croppingPreview || !croppedArea) {
      onNotice('Hãy điều chỉnh vùng cắt trước khi lưu ảnh.', 'error')
      return
    }

    setCropPending(true)
    try {
      const file = await createCroppedFile(croppingPreview.url, croppedArea, croppingImage.file)
      onChange(images.map((image) => image.id === croppingImage.id ? { ...image, file } : image))
      setCroppingImageId(null)
      onNotice('Ảnh đã được cắt và cập nhật.', 'success')
    } catch (error) {
      onNotice(error instanceof Error ? error.message : 'Chưa thể cắt ảnh.', 'error')
    } finally {
      setCropPending(false)
    }
  }

  return (
    <div className="product-image-manager">
      <input
        ref={imageInputRef}
        id="product-images"
        className="sr-only"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/bmp,image/heic,image/heif,.heic,.heif"
        multiple
        onChange={handleFilesChange}
        disabled={disabled || processingFiles || images.length >= maximumImages}
      />
      <div className="image-manager-heading">
        <p>Chọn tối đa 6 ảnh · JPG, PNG, WebP, GIF, AVIF, BMP hoặc HEIC · tối đa 5 MB/ảnh. HEIC tự chuyển sang JPG.</p>
        <span>{images.length}/{maximumImages} ảnh</span>
      </div>
      <div className="image-preview-grid">
        {images.map((image, index) => {
          const preview = previews.find(({ id }) => id === image.id)
          if (!preview) return null
          return (
            <article className="image-preview-card" key={image.id}>
              <button
                className="image-preview-trigger"
                type="button"
                onClick={() => setViewingImageId(image.id)}
                aria-label={`Phóng to ảnh ${index + 1}: ${image.file.name}`}
                disabled={disabled}
              >
                <img src={preview.url} alt={`Ảnh sản phẩm ${index + 1}`} />
                <span className="image-preview-zoom">Phóng to</span>
              </button>
              <span className="image-preview-index">{index === 0 ? 'Ảnh bìa' : `Ảnh ${index + 1}`}</span>
              <div className="image-preview-actions">
                <button type="button" onClick={() => openCropper(image.id)} aria-label={`Cắt ảnh ${index + 1}`} disabled={disabled}>
                  <Crop aria-hidden="true" />
                  <span>Cắt</span>
                </button>
                <button type="button" onClick={() => removeImage(image.id)} aria-label={`Xóa ảnh ${index + 1}`} disabled={disabled}>
                  <X aria-hidden="true" />
                  <span>Xóa</span>
                </button>
              </div>
            </article>
          )
        })}
        {images.length < maximumImages ? (
          <button className="image-add-card" type="button" onClick={() => imageInputRef.current?.click()} disabled={disabled || processingFiles}>
            <ImagePlus aria-hidden="true" />
            <strong>{processingFiles ? 'Đang xử lý ảnh…' : 'Thêm ảnh'}</strong>
            <span>{processingFiles ? 'Vui lòng chờ' : 'Chọn thêm từ thiết bị'}</span>
          </button>
        ) : null}
      </div>
      <p className="image-manager-hint">Ảnh vẫn được giữ khi bạn chọn thêm. Nhấn vào ảnh để xem lớn, hoặc cắt và xóa từng ảnh trước khi lưu.</p>

      <dialog
        ref={previewDialogRef}
        className="product-image-dialog"
        aria-labelledby="product-image-preview-title"
        onClose={() => setViewingImageId(null)}
      >
        <div className="image-dialog-topbar">
          <h3 id="product-image-preview-title">Xem ảnh sản phẩm</h3>
          <button className="image-dialog-close" type="button" onClick={() => setViewingImageId(null)} aria-label="Đóng ảnh xem trước">
            <X aria-hidden="true" />
          </button>
        </div>
        {viewingImage && viewingPreview ? <img className="product-image-large" src={viewingPreview.url} alt={`Ảnh sản phẩm: ${viewingImage.file.name}`} /> : null}
        <p className="image-dialog-caption">{viewingImage?.file.name}</p>
      </dialog>

      <dialog
        ref={cropDialogRef}
        className="product-crop-dialog"
        aria-labelledby="product-crop-title"
        onClose={() => setCroppingImageId(null)}
      >
        <div className="image-dialog-topbar">
          <div>
            <p className="eyebrow">CHỈNH SỬA ẢNH</p>
            <h3 id="product-crop-title">Cắt ảnh sản phẩm</h3>
          </div>
          <button className="image-dialog-close" type="button" onClick={() => setCroppingImageId(null)} aria-label="Đóng công cụ cắt ảnh">
            <X aria-hidden="true" />
          </button>
        </div>
        {croppingPreview ? (
          <>
            <div className="product-crop-stage">
              <Cropper
                key={`${croppingImageId}-${aspect}`}
                image={croppingPreview.url}
                crop={crop}
                zoom={zoom}
                aspect={aspect}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setCroppedArea(pixels)}
              />
            </div>
            <div className="crop-controls">
              <div className="crop-ratio-options" role="group" aria-label="Tỷ lệ ảnh sau khi cắt">
                {cropRatios.map((ratio) => (
                  <button key={ratio.label} type="button" className={aspect === ratio.value ? 'active' : ''} aria-pressed={aspect === ratio.value} onClick={() => setAspect(ratio.value)}>
                    {ratio.label}
                  </button>
                ))}
              </div>
              <label className="crop-zoom-control" htmlFor="product-image-zoom">
                <span>Thu phóng</span>
                <input id="product-image-zoom" type="range" min="1" max="3" step="0.05" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
              </label>
            </div>
          </>
        ) : null}
        <div className="image-dialog-footer">
          <button className="button button-quiet" type="button" onClick={() => setCroppingImageId(null)} disabled={cropPending}>Hủy</button>
          <button className="button button-primary" type="button" onClick={saveCrop} disabled={cropPending || !croppedArea}>
            {cropPending ? 'Đang xử lý…' : 'Lưu ảnh đã cắt'}
          </button>
        </div>
      </dialog>
    </div>
  )
}
