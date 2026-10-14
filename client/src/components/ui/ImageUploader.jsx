import React, { useRef, useState } from 'react';
import { UploadCloud, RefreshCw, Trash2, Camera, AlertCircle } from 'lucide-react';
import Button from './Button';
import storageService from '../../services/storageService';

export const ImageUploader = ({
  value = null, // preview data URL or image URL
  onChange,     // callback receiving { url, fileName, file } or null
  error = null,
  label = 'Item Photo',
  required = false,
  className = ''
}) => {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [localError, setLocalError] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const displayError = error || localError;

  const handleFileProcess = async (file) => {
    if (!file) return;

    setLocalError(null);

    const token = localStorage.getItem('lnf_ldce_token');
    if (!token) {
      setLocalError('Authentication required. Please log in to upload images.');
      return;
    }

    const validation = storageService.validateImage(file);
    if (!validation.isValid) {
      setLocalError(validation.error);
      return;
    }

    try {
      setIsProcessing(true);
      const result = await storageService.uploadImage(file);
      onChange({
        imageId: result.imageId,
        url: result.url,
        fileName: file.name,
        file: file,
      });
    } catch (err) {
      setLocalError(err.message || 'Failed to process image');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const handleRemove = (e) => {
    e.stopPropagation();
    setLocalError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    onChange(null);
  };

  const handleTriggerSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 block">
          {label}
          {required && <span className="text-red-600 ml-1" title="Required">*</span>}
        </label>
      )}

      {/* Hidden File Input supporting gallery and mobile camera */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/jpg"
        capture="environment"
        onChange={handleInputChange}
        className="hidden"
        id="found-item-photo-input"
      />

      {value ? (
        /* Image Preview Box with Replace / Remove Actions */
        <div className="relative rounded-lg border border-slate-300 overflow-hidden bg-slate-900 group">
          <div className="relative h-64 sm:h-72 w-full bg-slate-100 flex items-center justify-center overflow-hidden">
            <img
              src={typeof value === 'string' ? value : (value?.url || (value?.imageId ? `/api/images/${value.imageId}` : ''))}
              alt="Found item preview"
              className="w-full h-full object-contain sm:object-cover"
            />
          </div>

          {/* Action Overlay */}
          <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 sm:transition-opacity flex items-center justify-center gap-3 p-4">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              iconLeft={RefreshCw}
              onClick={handleTriggerSelect}
              disabled={isProcessing}
              className="bg-white/95 text-slate-800 shadow-modal"
            >
              Replace Photo
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              iconLeft={Trash2}
              onClick={handleRemove}
              disabled={isProcessing}
              className="shadow-modal"
            >
              Remove
            </Button>
          </div>

          {/* Uploading In-Progress Overlay */}
          {isProcessing && (
            <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2 p-4 text-white z-20">
              <RefreshCw className="w-6 h-6 animate-spin text-ldce-300" />
              <p className="text-xs font-medium">Uploading to cloud storage...</p>
            </div>
          )}

          {/* Mobile visible action footer */}
          <div className="sm:hidden p-2.5 bg-slate-900/90 flex items-center justify-between text-xs text-white">
            <button
              type="button"
              onClick={handleTriggerSelect}
              className="flex items-center gap-1.5 text-xs text-slate-200 hover:text-white"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Replace</span>
            </button>
            <button
              type="button"
              onClick={handleRemove}
              className="flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      ) : (
        /* Empty Upload Dropzone */
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={isProcessing ? undefined : handleTriggerSelect}
          className={`
            border-2 border-dashed rounded-lg p-6 sm:p-8 text-center cursor-pointer transition-all duration-150
            flex flex-col items-center justify-center min-h-[180px]
            ${dragActive ? 'border-ldce-700 bg-ldce-50/50' : 'border-slate-300 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-400'}
            ${displayError ? 'border-red-400 bg-red-50/20' : ''}
            ${isProcessing ? 'pointer-events-none opacity-80' : ''}
          `}
        >
          {isProcessing ? (
            <div className="flex flex-col items-center justify-center gap-2.5 py-4">
              <RefreshCw className="w-8 h-8 animate-spin text-ldce-700" />
              <p className="text-sm font-semibold text-slate-800">Uploading to cloud storage...</p>
              <p className="text-xs text-slate-500">Processing file and generating secure image URL</p>
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 mb-3 group-hover:scale-105 transition-transform">
                <UploadCloud className="w-6 h-6 text-ldce-800" />
              </div>

              <div className="space-y-1 max-w-sm">
                <p className="text-xs sm:text-sm font-semibold text-slate-800">
                  Click to select photo or drag and drop
                </p>
                <p className="text-[11px] text-slate-500">
                  Supports JPG, PNG, WebP up to 5MB. Camera capture supported on mobile devices.
                </p>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ldce-800 bg-white px-2.5 py-1 rounded border border-slate-200 shadow-subtle">
                  <Camera className="w-3 h-3 text-ldce-700" />
                  Choose file
                </span>
              </div>
            </>
          )}
        </div>
      )}

      {displayError && (
        <p className="text-xs text-red-600 font-medium flex items-center gap-1 mt-1">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{displayError}</span>
        </p>
      )}
    </div>
  );
};

export default ImageUploader;
