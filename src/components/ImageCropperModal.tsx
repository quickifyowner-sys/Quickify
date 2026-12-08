import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Crop,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Check,
  X,
  RefreshCw,
  Move,
  Square,
  RectangleHorizontal,
} from 'lucide-react';

export type CropAspectRatio = '1:1' | '4:3' | '16:9' | 'free';

interface ImageCropperModalProps {
  isOpen: boolean;
  imageSrc: string;
  onClose: () => void;
  onCropComplete: (croppedDataUrl: string) => void;
  title?: string;
  initialAspectRatio?: CropAspectRatio;
  maxOutputWidth?: number;
  maxOutputHeight?: number;
  circularPreview?: boolean;
}

export const ImageCropperModal: React.FC<ImageCropperModalProps> = ({
  isOpen,
  imageSrc,
  onClose,
  onCropComplete,
  title = 'ইমেজ ক্রপ ও সাইজ করুন (Crop & Adjust Image)',
  initialAspectRatio = '1:1',
  maxOutputWidth = 800,
  maxOutputHeight = 800,
  circularPreview = false,
}) => {
  const [aspectRatio, setAspectRatio] = useState<CropAspectRatio>(initialAspectRatio);
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [useCORS, setUseCORS] = useState<boolean>(true);

  // Interaction tracking
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const touchDistanceRef = useRef<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Reset states when opening with a new image or when aspect ratio resets
  useEffect(() => {
    if (isOpen) {
      setAspectRatio(initialAspectRatio);
      setZoom(1);
      setRotation(0);
      setFlipH(false);
      setPan({ x: 0, y: 0 });
      setImageLoaded(false);
      setIsProcessing(false);
      // Disable CORS requirement for local data URLs to avoid loading issues
      setUseCORS(imageSrc ? !imageSrc.startsWith('data:') : true);
    }
  }, [isOpen, imageSrc, initialAspectRatio]);

  // Load natural dimensions
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    imgRef.current = img;
    setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
    setImageLoaded(true);
  };

  // Fallback if loading with CORS fails
  const handleImageError = () => {
    if (useCORS) {
      console.warn("CORS image load failed, retrying without crossOrigin...");
      setUseCORS(false);
    } else {
      console.error("Failed to load image even without CORS restriction.");
    }
  };

  // Viewport & crop box calculations
  const VIEWPORT_WIDTH = 340;
  const VIEWPORT_HEIGHT = 340;

  // Compute crop box dimensions based on chosen aspect ratio
  const getCropBoxSize = useCallback((): { width: number; height: number } => {
    const maxW = 310;
    const maxH = 310;

    switch (aspectRatio) {
      case '1:1':
        return { width: 280, height: 280 };
      case '4:3':
        return { width: 300, height: 225 };
      case '16:9':
        return { width: 310, height: 174 };
      case 'free':
      default:
        if (naturalSize.width && naturalSize.height) {
          const r = naturalSize.width / naturalSize.height;
          if (r > 1) {
            return { width: maxW, height: Math.round(maxW / r) };
          } else {
            return { width: Math.round(maxH * r), height: maxH };
          }
        }
        return { width: 280, height: 280 };
    }
  }, [aspectRatio, naturalSize]);

  const cropBox = getCropBoxSize();

  // Mouse & Touch Pan Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    panStartRef.current = { ...pan };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: panStartRef.current.x + dx,
      y: panStartRef.current.y + dy,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch Handlers with Pinch-to-Zoom
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      panStartRef.current = { ...pan };
      touchDistanceRef.current = null;
    } else if (e.touches.length === 2) {
      setIsDragging(false);
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      touchDistanceRef.current = Math.hypot(dx, dy);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDragging) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      setPan({
        x: panStartRef.current.x + dx,
        y: panStartRef.current.y + dy,
      });
    } else if (e.touches.length === 2 && touchDistanceRef.current !== null) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const newDist = Math.hypot(dx, dy);
      const diff = newDist - touchDistanceRef.current;
      touchDistanceRef.current = newDist;
      setZoom((prev) => Math.min(3, Math.max(0.6, prev + diff * 0.005)));
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    touchDistanceRef.current = null;
  };

  // Wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((prev) => Math.min(3.5, Math.max(0.5, Number((prev + delta).toFixed(2)))));
  };

  // Center / Reset pan and zoom
  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setFlipH(false);
    setPan({ x: 0, y: 0 });
  };

  // Rotate 90 deg clockwise
  const handleRotateCw = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  // Rotate 90 deg counter-clockwise
  const handleRotateCcw = () => {
    setRotation((prev) => (prev - 90 + 360) % 360);
  };

  // Toggle flip horizontal
  const handleFlipHorizontal = () => {
    setFlipH((prev) => !prev);
  };

  // Base scale calculation to fit image inside the cropBox initially
  const isRotatedQuarter = rotation === 90 || rotation === 270;
  const effectiveImgWidth = isRotatedQuarter ? naturalSize.height : naturalSize.width;
  const effectiveImgHeight = isRotatedQuarter ? naturalSize.width : naturalSize.height;

  const baseScale = effectiveImgWidth && effectiveImgHeight
    ? Math.max(cropBox.width / effectiveImgWidth, cropBox.height / effectiveImgHeight)
    : 1;

  const currentScale = baseScale * zoom;

  // Execute High-Resolution Canvas Crop
  const handleApplyCrop = async () => {
    if (!imgRef.current || !naturalSize.width || !naturalSize.height) return;

    setIsProcessing(true);

    try {
      // Determine output canvas size (high quality, capped at max limits)
      const ratio = cropBox.width / cropBox.height;
      let targetW = Math.min(cropBox.width * 2.5, maxOutputWidth);
      let targetH = Math.round(targetW / ratio);

      if (targetH > maxOutputHeight) {
        targetH = maxOutputHeight;
        targetW = Math.round(targetH * ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        throw new Error('Canvas context not available');
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Fill background if transparent or default
      // For PNG/WebP, keep alpha; if circular, can clip
      if (circularPreview) {
        ctx.beginPath();
        ctx.arc(targetW / 2, targetH / 2, Math.min(targetW, targetH) / 2, 0, Math.PI * 2);
        ctx.clip();
      }

      // Compute transformation from on-screen display to canvas
      const scaleToCanvas = targetW / cropBox.width;

      ctx.save();
      // Move to canvas center + scaled user pan
      ctx.translate(targetW / 2 + pan.x * scaleToCanvas, targetH / 2 + pan.y * scaleToCanvas);

      // Apply rotation
      ctx.rotate((rotation * Math.PI) / 180);

      // Apply flip
      if (flipH) {
        ctx.scale(-1, 1);
      }

      // Draw image centered
      const drawW = naturalSize.width * currentScale * scaleToCanvas;
      const drawH = naturalSize.height * currentScale * scaleToCanvas;

      ctx.drawImage(imgRef.current, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      // Export as webp or png with optimal compression
      let outputDataUrl = '';
      try {
        outputDataUrl = canvas.toDataURL('image/webp', 0.88);
      } catch {
        outputDataUrl = canvas.toDataURL('image/png');
      }

      if (!outputDataUrl || !outputDataUrl.startsWith('data:image/')) {
        outputDataUrl = canvas.toDataURL('image/png');
      }

      onCropComplete(outputDataUrl);
      onClose();
    } catch (err) {
      console.error('Failed to crop image:', err);
      alert('ইমেজ ক্রপ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div
        className="bg-slate-900 border border-slate-700/80 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col text-slate-100 max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
              <Crop className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-white tracking-wide">
                {title}
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                ইমেজটি টেনে ড্র্যাগ বা জুম করে প্রয়োজনমতো পজিশন করুন
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
            title="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Cropper Canvas Stage */}
        <div className="p-4 sm:p-5 flex flex-col items-center gap-4 overflow-y-auto">
          {/* Aspect Ratio Switcher */}
          <div className="w-full flex items-center justify-between bg-slate-950/70 p-1.5 rounded-2xl border border-slate-800">
            <span className="text-[11px] font-bold text-slate-400 px-2 flex items-center gap-1">
              <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
              <span>অনুপাত:</span>
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setAspectRatio('1:1')}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  aspectRatio === '1:1'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
                title="1:1 (বর্গাকার - লোগো ও প্রডাক্টের জন্য সেরা)"
              >
                <Square className="w-3 h-3" />
                <span>1:1 Square</span>
              </button>

              <button
                type="button"
                onClick={() => setAspectRatio('4:3')}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  aspectRatio === '4:3'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
                title="4:3 স্ট্যান্ডার্ড"
              >
                <RectangleHorizontal className="w-3.5 h-3.5" />
                <span>4:3</span>
              </button>

              <button
                type="button"
                onClick={() => setAspectRatio('16:9')}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                  aspectRatio === '16:9'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
                title="16:9 ওয়াইডস্ক্রিন / ব্যানার"
              >
                <RectangleHorizontal className="w-4 h-3" />
                <span>16:9</span>
              </button>

              <button
                type="button"
                onClick={() => setAspectRatio('free')}
                className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  aspectRatio === 'free'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
                title="মূল অনুপাত বজায় রাখুন"
              >
                <span>Free</span>
              </button>
            </div>
          </div>

          {/* Interactive Crop Viewport Area */}
          <div
            ref={containerRef}
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            style={{ width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT }}
            className={`relative bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-inner select-none flex items-center justify-center cursor-grab active:cursor-grabbing ${
              isDragging ? 'cursor-grabbing' : ''
            }`}
          >
            {/* Hidden native img to load dimensions and act as graphic source */}
            {imageSrc && imageSrc.trim() !== '' && (
              <img
                src={imageSrc}
                alt="Source"
                onLoad={handleImageLoad}
                onError={handleImageError}
                className="absolute opacity-0 pointer-events-none w-px h-px overflow-hidden"
                crossOrigin={useCORS ? 'anonymous' : undefined}
              />
            )}

            {/* Transformable Image Layer */}
            {imageLoaded && imageSrc && imageSrc.trim() !== '' && (
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${currentScale}) rotate(${rotation}deg) ${
                    flipH ? 'scaleX(-1)' : ''
                  }`,
                  transformOrigin: 'center center',
                  transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                }}
                className="absolute pointer-events-none will-change-transform"
              >
                <img
                  src={imageSrc}
                  alt="Crop Target"
                  className="max-w-none pointer-events-none"
                  style={{
                    width: naturalSize.width,
                    height: naturalSize.height,
                  }}
                  crossOrigin={useCORS ? 'anonymous' : undefined}
                />
              </div>
            )}

            {/* Dark Mask Overlay with transparent cut-out for Crop Box */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              {/* Semi-transparent dark curtain around the crop box */}
              <div
                style={{
                  width: cropBox.width,
                  height: cropBox.height,
                  boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.72)',
                  borderRadius: circularPreview ? '9999px' : '8px',
                }}
                className="relative border-2 border-emerald-400/90 shadow-2xl transition-all"
              >
                {/* Rule of Thirds Grid inside Crop Box */}
                {!circularPreview ? (
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                    <div className="border-r border-b border-white/20" />
                    <div className="border-r border-b border-white/20" />
                    <div className="border-b border-white/20" />
                    <div className="border-r border-b border-white/20" />
                    <div className="border-r border-b border-white/20" />
                    <div className="border-b border-white/20" />
                    <div className="border-r border-white/20" />
                    <div className="border-r border-white/20" />
                    <div />
                  </div>
                ) : (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-8 h-px bg-emerald-400/50 absolute" />
                    <div className="h-8 w-px bg-emerald-400/50 absolute" />
                    <div className="w-6 h-6 rounded-full border border-dashed border-emerald-400/60 absolute" />
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400/80 absolute shadow-xs" />
                  </div>
                )}

                {/* Corner Accents */}
                <div className="absolute -top-1 -left-1 w-3 h-3 border-t-2 border-l-2 border-white pointer-events-none" />
                <div className="absolute -top-1 -right-1 w-3 h-3 border-t-2 border-r-2 border-white pointer-events-none" />
                <div className="absolute -bottom-1 -left-1 w-3 h-3 border-b-2 border-l-2 border-white pointer-events-none" />
                <div className="absolute -bottom-1 -right-1 w-3 h-3 border-b-2 border-r-2 border-white pointer-events-none" />

                {/* Center drag helper hint badge */}
                <div className="absolute top-2 left-2 bg-slate-950/80 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 backdrop-blur-xs border border-emerald-500/30">
                  <Move className="w-3 h-3" />
                  <span>ড্র্যাগ করুন</span>
                </div>
              </div>
            </div>
          </div>

          {/* Controls: Zoom, Rotation, Flip, Reset */}
          <div className="w-full space-y-3 bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
            {/* Zoom Slider */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setZoom((prev) => Math.max(0.6, Number((prev - 0.1).toFixed(2))))}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="জুম আউট"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <input
                type="range"
                min="0.6"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="flex-1 accent-emerald-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
              />

              <button
                type="button"
                onClick={() => setZoom((prev) => Math.min(3, Number((prev + 0.1).toFixed(2))))}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                title="জুম ইন"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              <span className="text-xs font-mono font-bold text-emerald-400 min-w-[42px] text-right">
                {Math.round(zoom * 100)}%
              </span>
            </div>

            {/* Action Tools: Rotate, Flip, Reset */}
            <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleRotateCcw}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl flex items-center gap-1 font-bold transition-colors cursor-pointer"
                  title="বামে ৯০ ডিগ্রি ঘোরান"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">-90°</span>
                </button>

                <button
                  type="button"
                  onClick={handleRotateCw}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl flex items-center gap-1 font-bold transition-colors cursor-pointer"
                  title="ডানে ৯০ ডিগ্রি ঘোরান"
                >
                  <RotateCw className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">+90°</span>
                </button>

                <button
                  type="button"
                  onClick={handleFlipHorizontal}
                  className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1 font-bold transition-colors cursor-pointer ${
                    flipH
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white'
                  }`}
                  title="ফ্লিপ (Mirror Horizontal)"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">ফ্লিপ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPan({ x: 0, y: 0 })}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl flex items-center gap-1 font-bold transition-colors cursor-pointer"
                  title="ইমেজটিকে ফ্রেমের ঠিক মাঝামাঝি আনুন (Center Image)"
                >
                  <Move className="w-3.5 h-3.5 text-emerald-400" />
                  <span>মাঝামাঝি</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl flex items-center gap-1 font-bold transition-colors cursor-pointer text-xs"
                title="রিসেট করুন"
              >
                <RefreshCw className="w-3.5 h-3.5 text-blue-400" />
                <span>রিসেট</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 border-t border-slate-800 bg-slate-900/95 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            বাতিল (Cancel)
          </button>

          <button
            type="button"
            onClick={handleApplyCrop}
            disabled={isProcessing || !imageLoaded}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>ক্রপ হচ্ছে...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 text-white" />
                <span>ক্রপ করুন ও প্রয়োগ করুন (Crop & Apply)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
