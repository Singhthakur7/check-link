import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CloudUpload,
  Link2,
  Settings2,
  Star,
  Trash2,
} from 'lucide-react';
import { SafeImage } from '../../components/ui/CommonUI';
import { useToast } from '../../context/ToastContext';
import {
  deleteCloudinaryImage,
  extractCloudinaryPublicId,
  getCloudinaryStatus,
  uploadImageToCloudinary,
  type CloudinaryStatus,
} from '../../services/cloudinaryService';
import { isSafeUrl } from '../../utils/format';

interface ImageUploaderProps {
  images: string[];
  onChange: (nextImages: string[]) => void;
  folder?: string;
  multiple?: boolean;
  label?: string;
}

const LOCAL_CLOUDINARY_PREFS_KEY = 'krona_cloudinary_public_prefs';

export function ImageUploader({
  images,
  onChange,
  folder = 'krona-store/products',
  multiple = true,
  label = 'Product Images (Cloudinary)',
}: ImageUploaderProps) {
  const { showToast } = useToast();
  const [status, setStatus] = useState<CloudinaryStatus | null>(null);
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [showConfig, setShowConfig] = useState(false);

  const [overrideCloudName, setOverrideCloudName] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_CLOUDINARY_PREFS_KEY) || '{}').cloudName || '';
    } catch {
      return '';
    }
  });
  const [overridePreset, setOverridePreset] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(LOCAL_CLOUDINARY_PREFS_KEY) || '{}').uploadPreset || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    getCloudinaryStatus().then(setStatus).catch(() => {});
  }, []);

  const savePublicCloudinaryConfig = () => {
    try {
      localStorage.setItem(
        LOCAL_CLOUDINARY_PREFS_KEY,
        JSON.stringify({
          cloudName: overrideCloudName.trim(),
          uploadPreset: overridePreset.trim(),
        })
      );
      showToast('Saved public Cloudinary preset configuration', 'success');
      setShowConfig(false);
    } catch {
      showToast('Failed to save configuration', 'error');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const res = await uploadImageToCloudinary(file, {
          folder,
          overrideCloudName: overrideCloudName.trim() || undefined,
          overrideUploadPreset: overridePreset.trim() || undefined,
        });
        uploadedUrls.push(res.url);
      }

      if (multiple) {
        onChange([...images, ...uploadedUrls].slice(0, 12));
      } else {
        onChange([uploadedUrls[0]]);
      }
      showToast(`Uploaded ${uploadedUrls.length} image(s) to Cloudinary`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cloudinary upload failed', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed || !isSafeUrl(trimmed)) {
      showToast('Enter a valid https:// or local /src/assets/... image URL', 'error');
      return;
    }
    if (multiple) {
      onChange([...images, trimmed].slice(0, 12));
    } else {
      onChange([trimmed]);
    }
    setUrlInput('');
  };

  const handleRemove = async (idx: number) => {
    const target = images[idx];
    const publicId = extractCloudinaryPublicId(target);
    if (publicId && status?.signedUploadReady) {
      try {
        await deleteCloudinaryImage(publicId);
      } catch {
        // Still allow removing reference from product
      }
    }
    onChange(images.filter((_, i) => i !== idx));
  };

  const setPrimary = (idx: number) => {
    if (idx === 0) return;
    const next = [...images];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    onChange(next);
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  return (
    <div className="space-y-3 border border-zinc-200 rounded-xl p-4 bg-[#F8F8F7]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#0A0A0B]">{label}</p>
          <p className="text-[11px] text-zinc-500">
            {status?.signedUploadReady
              ? `Server-signed Cloudinary ready (${status.cloudName})`
              : overrideCloudName && overridePreset
              ? `Unsigned Cloudinary preset ready (${overrideCloudName})`
              : 'Configure Cloudinary Secrets (CLOUDINARY_CLOUD_NAME, API_KEY, API_SECRET) or a public upload preset'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowConfig((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50"
        >
          <Settings2 className="w-3.5 h-3.5" />
          Cloudinary Setup
        </button>
      </div>

      {showConfig && (
        <div className="p-3.5 rounded-lg bg-white border border-zinc-200 space-y-3 text-xs">
          <p className="text-zinc-600 leading-relaxed">
            For production signed uploads, add <code className="font-mono">CLOUDINARY_CLOUD_NAME</code>,{' '}
            <code className="font-mono">CLOUDINARY_API_KEY</code>, and{' '}
            <code className="font-mono">CLOUDINARY_API_SECRET</code> in server Secrets (API secret never leaves the server). Alternatively, enter a public Cloud Name + Unsigned Upload Preset below:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={overrideCloudName}
              onChange={(e) => setOverrideCloudName(e.target.value)}
              placeholder="Cloud Name (e.g. my-store)"
              className="px-3 py-2 border border-zinc-300 rounded-lg"
            />
            <input
              type="text"
              value={overridePreset}
              onChange={(e) => setOverridePreset(e.target.value)}
              placeholder="Unsigned Upload Preset"
              className="px-3 py-2 border border-zinc-300 rounded-lg"
            />
          </div>
          <button
            type="button"
            onClick={savePublicCloudinaryConfig}
            className="px-3.5 py-1.5 bg-[#0A0A0B] text-white font-semibold rounded-lg"
          >
            Save Public Preset
          </button>
        </div>
      )}

      {/* Upload File Trigger + Paste Image URL */}
      <div className="flex flex-col sm:flex-row gap-2">
        <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#0A0A0B] text-white text-xs font-semibold rounded-lg hover:bg-zinc-800 cursor-pointer shrink-0">
          <CloudUpload className="w-4 h-4" />
          {uploading ? 'Uploading...' : multiple ? 'Upload Images' : 'Upload Image'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple={multiple}
            disabled={uploading}
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <div className="flex-1 flex gap-2">
          <div className="relative flex-1">
            <Link2 className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Or paste Cloudinary / image URL..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg focus:outline-none focus:border-[#0A0A0B]"
            />
          </div>
          <button
            type="button"
            onClick={handleAddUrl}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-zinc-300 rounded-lg hover:bg-zinc-50 shrink-0"
          >
            Add URL
          </button>
        </div>
      </div>

      {/* Image Preview Grid with Reorder & Primary Selector */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {images.map((img, idx) => (
            <div
              key={`${img}_${idx}`}
              className={`bg-white rounded-lg border overflow-hidden ${
                idx === 0 ? 'border-[#0A0A0B] ring-1 ring-[#0A0A0B]' : 'border-zinc-200'
              }`}
            >
              <div className="aspect-square bg-[#F6F6F4] relative">
                <SafeImage
                  src={img}
                  alt={`Image ${idx + 1}`}
                  optimizeWidth={240}
                  className="w-full h-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute top-1.5 left-1.5 bg-[#0A0A0B] text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                    Primary
                  </span>
                )}
              </div>
              <div className="p-1.5 flex items-center justify-between gap-1 border-t border-zinc-100">
                <div className="flex items-center gap-0.5">
                  {multiple && idx > 0 && (
                    <button
                      type="button"
                      onClick={() => moveImage(idx, -1)}
                      title="Move left"
                      className="p-1 text-zinc-500 hover:text-[#0A0A0B]"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {multiple && idx < images.length - 1 && (
                    <button
                      type="button"
                      onClick={() => moveImage(idx, 1)}
                      title="Move right"
                      className="p-1 text-zinc-500 hover:text-[#0A0A0B]"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {multiple && idx > 0 && (
                    <button
                      type="button"
                      onClick={() => setPrimary(idx)}
                      title="Set as primary image"
                      className="p-1 text-zinc-500 hover:text-amber-600"
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  title="Delete image"
                  className="p-1 text-zinc-400 hover:text-red-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
