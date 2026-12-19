import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Camera, ImagePlus, X } from 'lucide-react';
import CameraCapture from './CameraCapture';
import { compressImage } from '../../utils/compressImage';

/**
 * Generic multi-image picker supporting CameraCapture and Gallery selection,
 * client-side compression, thumbnail previews, and remove buttons.
 */
export default function ImagePicker({
  images = [],
  onChange,
  maxImages = 3,
  maxSizeMB = 5,
  disabled = false,
  label = 'Attach Photos',
}) {
  const fileInputRef = useRef(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [compressing, setCompressing] = useState(false);

  const processFiles = async (fileList) => {
    const remaining = maxImages - images.length;
    if (remaining <= 0) {
      toast.error(`Maximum ${maxImages} image(s) allowed.`);
      return;
    }

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const incoming = Array.from(fileList).slice(0, remaining);
    const nextItems = [];

    setCompressing(true);
    try {
      for (const rawFile of incoming) {
        if (!allowed.includes(rawFile.type)) {
          toast.error(`${rawFile.name}: Only JPG, PNG, or WEBP images are allowed.`);
          continue;
        }
        if (rawFile.size > maxSizeMB * 1024 * 1024) {
          toast.error(`${rawFile.name}: Max image size is ${maxSizeMB}MB.`);
          continue;
        }
        const compressed = await compressImage(rawFile, { isProfile: false });
        nextItems.push({
          file: compressed,
          previewUrl: URL.createObjectURL(compressed),
        });
      }
      if (nextItems.length > 0) {
        onChange?.([...images, ...nextItems]);
      }
    } catch {
      toast.error('Could not process selected image.');
    } finally {
      setCompressing(false);
    }
  };

  const handleRemove = (idx) => {
    const target = images[idx];
    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
    onChange?.(images.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium text-slate-700">
          {label}{' '}
          <span className="text-xs text-slate-400">
            (max {maxImages} · JPG/PNG/WEBP · compressed)
          </span>
        </span>
        <span className="text-xs font-semibold text-blue-600">
          {images.length} / {maxImages}
        </span>
      </div>

      {images.length < maxImages && (
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={disabled || compressing}
            onClick={() => setCameraOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-blue-200 bg-white/80 px-4 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 disabled:opacity-50"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Take Photo</span>
          </button>

          <button
            type="button"
            disabled={disabled || compressing}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-blue-200 bg-white/80 px-4 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50 disabled:opacity-50"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            <span>{compressing ? 'Optimizing...' : 'Choose from Gallery'}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple={maxImages - images.length > 1}
            onChange={(e) => {
              if (e.target.files?.length) void processFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </div>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-3 max-w-md">
          {images.map((img, idx) => (
            <div
              key={img.previewUrl}
              className="relative aspect-square overflow-hidden rounded-2xl border border-white bg-white shadow-sm"
            >
              <img
                src={img.previewUrl}
                alt={`Attachment ${idx + 1}`}
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label="Remove image"
                className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-rose-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <CameraCapture
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(file) => void processFiles([file])}
        onFallbackGallery={() => fileInputRef.current?.click()}
      />
    </div>
  );
}
