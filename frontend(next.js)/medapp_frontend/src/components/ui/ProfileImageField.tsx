"use client";

import Image from "next/image";
import { FiUser } from "react-icons/fi";
import { getImageUrl } from "@/services/upload.service";
import { toast } from "sonner";

interface Props {
  label: string;
  value: string;
  file: File | null;
  previewUrl: string | null;
  editing: boolean;
  disabled?: boolean;
  progress: number | null;
  onSelect: (file: File | null) => void;
  onRemove: () => void;
}

export default function ProfileImageField({
  label,
  value,
  file,
  previewUrl,
  editing,
  disabled = false,
  progress,
  onSelect,
  onRemove,
}: Props) {
  const imageUrl = previewUrl ?? (value ? getImageUrl(value) : "");

  const cropToSquare = async () => {
    if (!file) return;

    try {
      const bitmap = await createImageBitmap(file);
      let croppedBlob: Blob;
      try {
        const side = Math.min(bitmap.width, bitmap.height);
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 512;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Image crop is unavailable.");

        context.drawImage(
          bitmap,
          (bitmap.width - side) / 2,
          (bitmap.height - side) / 2,
          side,
          side,
          0,
          0,
          canvas.width,
          canvas.height,
        );
        croppedBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error("Could not crop image."))),
            "image/jpeg",
            0.9,
          );
        });
      } finally {
        bitmap.close();
      }
      onSelect(new File([croppedBlob], "profile-photo.jpg", { type: "image/jpeg" }));
    } catch {
      toast.error("Could not crop this image. Choose another file and try again.");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-blue-100 shadow-sm">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={label}
            width={96}
            height={96}
            unoptimized
            className="h-full w-full object-cover"
          />
        ) : (
          <FiUser size={40} className="text-blue-600" aria-hidden="true" />
        )}
      </div>

      {editing && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="cursor-pointer rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Choose photo
            <input
              type="file"
              accept="image/jpeg,image/png"
              disabled={disabled}
              className="sr-only"
              onChange={(event) => {
                onSelect(event.currentTarget.files?.[0] ?? null);
                event.currentTarget.value = "";
              }}
            />
          </label>
          {file && (
            <>
              <button
                type="button"
                disabled={disabled}
                onClick={cropToSquare}
                className="text-sm text-gray-600 underline disabled:opacity-50"
              >
                Crop square
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelect(null)}
                className="text-sm text-gray-600 underline disabled:opacity-50"
              >
                Clear selection
              </button>
            </>
          )}
          {(value || file) && (
            <button
              type="button"
              disabled={disabled}
              onClick={onRemove}
              className="text-sm text-red-700 underline disabled:opacity-50"
            >
              Remove photo
            </button>
          )}
        </div>
      )}

      {progress !== null && (
        <div className="w-full max-w-xs" aria-live="polite">
          <div className="mb-1 flex justify-between text-xs text-gray-600">
            <span>Uploading photo</span>
            <span>{progress}%</span>
          </div>
          <progress className="h-2 w-full" max={100} value={progress} />
        </div>
      )}
    </div>
  );
}
