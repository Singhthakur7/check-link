import { auth } from '../firebase/config';

export interface CloudinaryStatus {
  configured: boolean;
  signedUploadReady: boolean;
  unsignedPresetReady: boolean;
  cloudName: string;
  uploadPreset: string;
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8MB

export async function getCloudinaryStatus(): Promise<CloudinaryStatus> {
  const res = await fetch('/api/cloudinary/status');
  if (!res.ok) {
    return {
      configured: false,
      signedUploadReady: false,
      unsignedPresetReady: false,
      cloudName: '',
      uploadPreset: '',
    };
  }
  return (await res.json()) as CloudinaryStatus;
}

export async function uploadImageToCloudinary(
  file: File,
  options?: {
    folder?: string;
    overrideCloudName?: string;
    overrideUploadPreset?: string;
  }
): Promise<CloudinaryUploadResult> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, WebP, and AVIF images are supported.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Image size must be 8 MB or smaller.');
  }

  const folder = options?.folder || 'krona-store/products';
  const status = await getCloudinaryStatus();

  // Preferred path: Secure Server-Signed Upload (API secret stays on server)
  if (status.signedUploadReady && auth.currentUser) {
    const idToken = await auth.currentUser.getIdToken();
    const signRes = await fetch('/api/cloudinary/sign', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ folder }),
    });

    if (!signRes.ok) {
      const errData = (await signRes.json().catch(() => ({}))) as { error?: string };
      throw new Error(errData.error || 'Failed to obtain server upload signature.');
    }

    const signed = (await signRes.json()) as {
      cloudName: string;
      apiKey: string;
      timestamp: number;
      folder: string;
      signature: string;
    };

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', signed.apiKey);
    formData.append('timestamp', String(signed.timestamp));
    formData.append('folder', signed.folder);
    formData.append('signature', signed.signature);

    const uploadRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/image/upload`,
      { method: 'POST', body: formData }
    );
    const data = (await uploadRes.json()) as {
      secure_url?: string;
      public_id?: string;
      width?: number;
      height?: number;
      error?: { message?: string };
    };
    if (!uploadRes.ok || !data.secure_url) {
      throw new Error(data.error?.message || 'Cloudinary signed upload failed.');
    }
    return {
      url: data.secure_url,
      publicId: data.public_id || '',
      width: data.width,
      height: data.height,
    };
  }

  // Fallback path: Configured Unsigned Upload Preset (strictly public preset, no secret in frontend)
  const cloudName =
    options?.overrideCloudName ||
    status.cloudName ||
    (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string) ||
    '';
  const uploadPreset =
    options?.overrideUploadPreset ||
    status.uploadPreset ||
    (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string) ||
    '';

  if (!cloudName || !uploadPreset) {
    throw new Error(
      'Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in Secrets (or configure a Cloud Name + Unsigned Upload Preset in the uploader).'
    );
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', folder);

  const uploadRes = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    { method: 'POST', body: formData }
  );
  const data = (await uploadRes.json()) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    error?: { message?: string };
  };
  if (!uploadRes.ok || !data.secure_url) {
    throw new Error(data.error?.message || 'Cloudinary upload failed.');
  }
  return {
    url: data.secure_url,
    publicId: data.public_id || '',
    width: data.width,
    height: data.height,
  };
}

export async function deleteCloudinaryImage(publicId: string): Promise<void> {
  if (!publicId || !auth.currentUser) return;
  const idToken = await auth.currentUser.getIdToken();
  const res = await fetch('/api/cloudinary/delete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ publicId }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Failed to delete image from Cloudinary.');
  }
}

export function extractCloudinaryPublicId(url: string): string | null {
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return null;
  const afterUpload = url.split('/upload/')[1];
  if (!afterUpload) return null;
  const withoutVersion = afterUpload.replace(/^(?:[^/]+,[^/]+\/)?v\d+\//, '');
  return withoutVersion.replace(/\.[^/.]+$/, '');
}
