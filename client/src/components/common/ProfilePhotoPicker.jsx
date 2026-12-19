import { useCallback, useRef, useState } from 'react';
import Cropper from 'react-easy-crop';
import toast from 'react-hot-toast';
import { Camera, ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import { Avatar, Button, Modal } from '../ui';
import CameraCapture from './CameraCapture';
import { compressImage, getCroppedImageFile } from '../../utils/compressImage';

/**
 * Circular avatar picker with camera badge.
 * Opens a modal/bottom-sheet with: Take Photo, Choose from Gallery (with square crop/zoom), Remove.
 */
export default function ProfilePhotoPicker({
  name = '',
  photoUrl = '',
  onUploadFile,
  onRemove,
  allowRemove = false,
  uploading = false,
  progress = 0,
  error = '',
  size = 'xl',
  className = '',
}) {
  const galleryRef = useRef(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);

  // Gallery crop state
  const [cropSrc, setCropSrc] = useState('');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [cropping, setCropping] = useState(false);

  const onCropComplete = useCallback((_area, pixels) => {
    setCroppedAreaPixels(pixels);
  }, []);

  const handleGalleryFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      toast.error('Please select a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Please select an image smaller than 5MB.');
      return;
    }

    const url = URL.createObjectURL(file);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCropSrc(url);
  };

  const handleApplyCrop = async () => {
    if (!cropSrc || !croppedAreaPixels) return;
    setCropping(true);
    try {
      const croppedFile = await getCroppedImageFile(cropSrc, croppedAreaPixels, 512);
      const compressed = await compressImage(croppedFile, { isProfile: true });
      URL.revokeObjectURL(cropSrc);
      setCropSrc('');
      await onUploadFile?.(compressed);
    } catch {
      toast.error('Could not crop or compress photo.');
    } finally {
      setCropping(false);
    }
  };

  const handleCameraCapture = async (file) => {
    try {
      const compressed = await compressImage(file, { isProfile: true });
      await onUploadFile?.(compressed);
    } catch {
      toast.error('Could not process captured photo.');
    }
  };

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <div className="relative inline-flex">
        <button
          type="button"
          onClick={() => !uploading && setSheetOpen(true)}
          aria-label="Change profile photo"
          className="group relative rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Avatar
            name={name || 'You'}
            src={photoUrl || undefined}
            size={size}
            className="h-24 w-24 text-2xl sm:h-28 sm:w-28 sm:text-3xl transition-opacity group-hover:opacity-90"
          />

          {/* Camera Badge */}
          <span className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-md transition-transform group-hover:scale-105">
            {uploading ? (
              <UploadCloud className="h-4 w-4 animate-pulse" />
            ) : (
              <Camera className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </button>
      </div>

      {uploading && (
        <div className="w-40 space-y-1 text-center">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] font-semibold text-blue-600">Uploading {progress}%</p>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600 text-center">
          {error}
        </p>
      )}

      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleGalleryFile}
        className="sr-only"
      />

      {/* Action Sheet Modal */}
      <Modal
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Profile Photo"
        subtitle="Take a clear photo of your face or pick from gallery."
        size="sm"
      >
        <div className="space-y-2.5">
          <Button
            fullWidth
            icon={Camera}
            onClick={() => {
              setSheetOpen(false);
              setCameraOpen(true);
            }}
          >
            Take Photo
          </Button>
          <Button
            fullWidth
            variant="outline"
            icon={ImagePlus}
            onClick={() => {
              setSheetOpen(false);
              galleryRef.current?.click();
            }}
          >
            Choose from Gallery
          </Button>
          {allowRemove && photoUrl && onRemove && (
            <Button
              fullWidth
              variant="ghost"
              icon={Trash2}
              className="text-rose-600 hover:bg-rose-50"
              onClick={() => {
                setSheetOpen(false);
                onRemove();
              }}
            >
              Remove Photo
            </Button>
          )}
        </div>
      </Modal>

      {/* Camera Modal */}
      <CameraCapture
        isOpen={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={handleCameraCapture}
        onFallbackGallery={() => galleryRef.current?.click()}
        profileGuide
      />

      {/* Square Crop / Zoom Modal for Gallery Images */}
      <Modal
        isOpen={Boolean(cropSrc)}
        onClose={() => {
          if (cropSrc) URL.revokeObjectURL(cropSrc);
          setCropSrc('');
        }}
        title="Adjust Photo"
        subtitle="Drag and zoom to center your face."
        size="sm"
      >
        {cropSrc && (
          <div className="space-y-4">
            <div className="relative h-72 w-full overflow-hidden rounded-2xl bg-slate-900">
              <Cropper
                image={cropSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Zoom</label>
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div className="flex gap-2.5">
              <Button
                variant="secondary"
                fullWidth
                onClick={() => {
                  URL.revokeObjectURL(cropSrc);
                  setCropSrc('');
                }}
              >
                Cancel
              </Button>
              <Button fullWidth loading={cropping} onClick={handleApplyCrop}>
                Use Photo
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
