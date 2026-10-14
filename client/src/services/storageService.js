/**
 * Image Storage Service Client for LnF LDCE
 * 
 * Target Architecture:
 * React Frontend -> Express Backend (/api/upload) -> MongoDB GridFS (fs.files / fs.chunks) -> imageId -> MongoDB Documents
 * Images streamed via: GET /api/images/:imageId
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];

export const getImageUrl = (imageId) => {
  if (!imageId) return null;
  const baseUrl = API_BASE_URL.replace(/\/api\/?$/, '');
  return `${baseUrl}/api/images/${imageId}`;
};

export const storageService = {
  /**
   * Validate image file size and type on client before upload
   */
  validateImage: (file) => {
    if (!file) {
      return { isValid: false, error: 'No file selected.' };
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type?.toLowerCase())) {
      return { 
        isValid: false, 
        error: 'Invalid file type. Only JPEG, PNG, and WebP images are supported.' 
      };
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return { 
        isValid: false, 
        error: 'File size exceeds 5MB limit. Please upload a smaller photo.' 
      };
    }

    return { isValid: true };
  },

  /**
   * Upload image file to backend GridFS endpoint (/api/upload)
   * Stores binary directly in MongoDB GridFS and returns GridFS file ID and streaming URL.
   */
  uploadImage: async (file) => {
    const validation = storageService.validateImage(file);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    const formData = new FormData();
    formData.append('image', file);

    const token = localStorage.getItem('lnf_ldce_token');
    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE_URL}/upload`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || `Upload failed with status ${res.status}`);
    }

    const baseUrl = API_BASE_URL.replace(/\/api\/?$/, '');
    const streamUrl = data.url?.startsWith('http') ? data.url : `${baseUrl}${data.url}`;

    return {
      imageId: data.imageId,
      url: streamUrl,
      streamPath: data.url,
      fileName: data.filename || file.name,
      size: data.size || file.size,
      mimeType: data.mimeType || file.type,
    };
  },

  getImageUrl,
};

export default storageService;
