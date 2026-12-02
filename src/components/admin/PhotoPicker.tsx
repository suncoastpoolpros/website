/**
 * Photo tray shared by both document builders. Photos live in component state
 * only (never the localStorage draft) — base64 images would quickly exceed the
 * storage quota — and are downscaled on pick before being baked into the PDF.
 *
 * Accepts a click OR a drag-and-drop. On a laptop the photos are already in a
 * Finder window or a browser download, and dragging them in is the natural
 * move; the file picker is the slow path there.
 */
import React, { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { downscaleImage } from '@/lib/adminMedia';

export const MAX_PHOTOS = 8;

export const PhotoPicker = ({
  photos,
  setPhotos,
  hint,
  dropZone = false,
}: {
  photos: string[];
  /** A useState setter — only the functional form is used. */
  setPhotos: (updater: (prev: string[]) => string[]) => void;
  hint: string;
  /**
   * One full-width drop area under the thumbnails (the New Proposal builder),
   * instead of a small "Add" square at the end of the row. Same behaviour.
   */
  dropZone?: boolean;
}) => {
  const [dragging, setDragging] = useState(false);
  // dragenter/dragleave also fire for every CHILD element, so a plain boolean
  // flickers off the moment the cursor crosses a thumbnail. Counting depth
  // means the highlight only clears when the pointer truly leaves the tray.
  const dragDepth = useRef(0);
  const full = photos.length >= MAX_PHOTOS;

  const addPhotos = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) return;
    // A drop can contain anything — a PDF, a folder, a text clipping. Only
    // images are meaningful here.
    const picked = Array.from(list)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, room);
    if (picked.length === 0) return;
    const results = await Promise.all(picked.map((f) => downscaleImage(f).catch(() => null)));
    setPhotos((prev) =>
      [...prev, ...results.filter((r): r is string => r !== null)].slice(0, MAX_PHOTOS),
    );
  };

  const removePhoto = (idx: number) => setPhotos((prev) => prev.filter((_, i) => i !== idx));

  const endDrag = () => {
    dragDepth.current = 0;
    setDragging(false);
  };

  const dragHandlers = {
    onDragEnter: (e: React.DragEvent) => {
      e.preventDefault();
      if (full) return;
      dragDepth.current += 1;
      setDragging(true);
    },
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDragLeave: (e: React.DragEvent) => {
      e.preventDefault();
      dragDepth.current -= 1;
      if (dragDepth.current <= 0) endDrag();
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      endDrag();
      if (!full) addPhotos(e.dataTransfer.files);
    },
  };

  const fileInput = (
    <input
      type="file"
      accept="image/*"
      multiple
      className="sr-only"
      onChange={(e) => {
        addPhotos(e.target.files);
        e.currentTarget.value = '';
      }}
    />
  );

  const thumbnails = photos.map((src, i) => (
    <div key={i} className="relative h-20 w-20 overflow-hidden rounded-[10px] border border-[#e3e8ef]">
      <img src={src} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
      <button
        type="button"
        onClick={() => removePhoto(i)}
        aria-label="Remove photo"
        className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  ));

  const count =
    photos.length > 0 ? (
      <p className="text-xs text-[#5b6676]">
        {photos.length} of {MAX_PHOTOS} added. Photos aren&apos;t saved in the draft, so add them again if
        you leave this page.
      </p>
    ) : null;

  if (dropZone) {
    return (
      <>
        <p className="-mt-1 text-[14px] leading-[1.45] text-[#5b6676]">{hint}</p>
        <div {...dragHandlers} className="space-y-3">
          {photos.length > 0 && <div className="flex flex-wrap gap-3">{thumbnails}</div>}
          {!full && (
            <label
              className={`flex h-[88px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[12px] border border-dashed text-center transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1669AE] md:h-24 ${
                dragging
                  ? 'border-[#1669AE] bg-[#edf5fc] text-[#0a1628]'
                  : 'border-[#c3ccd6] bg-white text-[#5b6676] hover:border-[#1669AE] hover:text-[#0a1628]'
              }`}
            >
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
              <span className="text-[14px] font-medium">
                <span className="md:hidden">Tap to add photos</span>
                <span className="hidden md:inline">Drop photos here or click to browse</span>
              </span>
              {fileInput}
            </label>
          )}
        </div>
        {count}
      </>
    );
  }

  return (
    <>
      <p className="-mt-1 text-sm text-[#5b6676]">
        {hint} <span className="hidden sm:inline">Drag them in, or tap to browse.</span>
      </p>
      <div
        {...dragHandlers}
        className={`flex flex-wrap gap-3 rounded-xl border border-dashed p-3 transition-colors ${
          dragging ? 'border-[#1669AE] bg-[#edf5fc]' : 'border-transparent'
        }`}
      >
        {thumbnails}
        {!full && (
          <label
            className={`flex h-20 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1669AE] ${
              dragging
                ? 'border-[#1669AE] text-[#0a1628]'
                : 'border-[#dfe4ea] text-[#5b6676] hover:border-[#1669AE] hover:text-[#0a1628]'
            }`}
          >
            <ImagePlus className="h-5 w-5" />
            <span className="text-[11px]">{dragging ? 'Drop' : 'Add'}</span>
            {fileInput}
          </label>
        )}
      </div>
      {count}
    </>
  );
};
