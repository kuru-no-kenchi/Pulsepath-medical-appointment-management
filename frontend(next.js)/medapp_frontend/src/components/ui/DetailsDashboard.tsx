import { Field } from "@/types/fields";
import { useEffect, useState } from "react";
import { FiArrowLeft, FiEdit2, FiSave, FiTrash2, FiUser } from "react-icons/fi";
import { getErrorMessage } from "@/lib/error-message";
import {
  deleteProfileImageIfUnused,
  uploadImage,
} from "@/services/upload.service";
import { toast } from "sonner";
import ConfirmDialog from "./ConfirmDialog";
import RoundedSelect from "./RoundedSelect";
import ProfileImageField from "./ProfileImageField";

interface Props<T extends { active: unknown }> {
  title: string;
  entity: T;
  fields: Field[];
  onBack: () => void;
  onSave: (data: T) => Promise<void>;
  onDelete: () => Promise<void>;
  extraSection?: (
    editing: boolean,
    formData: T,
    setFormData: React.Dispatch<React.SetStateAction<T>>,
  ) => React.ReactNode;
}

export default function DetailsDashboard<T extends { active: unknown }>({
  title,
  entity,
  fields,
  onBack,
  onSave,
  onDelete,
  extraSection,
}: Props<T>) {
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loadingDelete] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<{
    fieldName: string;
    file: File;
    previewUrl: string;
  } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [formState, setFormState] = useState({ entity, values: entity });

  useEffect(() => {
    const previewUrl = pendingPhoto?.previewUrl;
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [pendingPhoto]);

  const formData = formState.entity === entity ? formState.values : entity;

  const setFormData: React.Dispatch<React.SetStateAction<T>> = (action) => {
    setFormState((previous) => {
      const current = previous.entity === entity ? previous.values : entity;
      const values = typeof action === "function" ? action(current) : action;

      return { entity, values };
    });
  };

  const getFieldValue = (name: string): string => {
    const value = (formData as Record<string, unknown>)[name];
    return value == null ? "" : String(value);
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const save = async () => {
    let uploadedPhotoUrl: string | null = null;
    let updatedData = formData;

    try {
      setLoading(true);
      if (pendingPhoto) {
        setUploadProgress(0);
        uploadedPhotoUrl = await uploadImage(
          pendingPhoto.file,
          "profile",
          setUploadProgress,
        );
        updatedData = {
          ...formData,
          [pendingPhoto.fieldName]: uploadedPhotoUrl,
        };
      }

      await onSave(updatedData);
      const previousPhoto = pendingPhoto
        ? (entity as Record<string, unknown>)[pendingPhoto.fieldName]
        : fields
            .filter((field) => field.type === "image")
            .map((field) => (entity as Record<string, unknown>)[field.name])
            .find((value) => typeof value === "string" && value);
      const currentPhotoField = pendingPhoto?.fieldName ?? fields.find((field) => field.type === "image")?.name;
      const currentPhoto = currentPhotoField
        ? (updatedData as Record<string, unknown>)[currentPhotoField]
        : null;

      setFormData(updatedData);
      setPendingPhoto(null);
      setEditing(false);

      if (
        typeof previousPhoto === "string" &&
        previousPhoto &&
        previousPhoto !== currentPhoto
      ) {
        try {
          await deleteProfileImageIfUnused(previousPhoto);
        } catch {
          toast.error("Profile saved, but the old photo could not be removed.");
        }
      }
    } catch (error) {
      if (uploadedPhotoUrl) {
        try {
          await deleteProfileImageIfUnused(uploadedPhotoUrl);
        } catch {
          // The uploaded file is safe to leave behind if cleanup is unavailable.
        }
      } else if (pendingPhoto) {
        toast.error(getErrorMessage(error, "Image upload failed."));
      }
    } finally {
      setUploadProgress(null);
      setLoading(false);
    }
  };

  const cancelEditing = () => {
    setFormData(entity);
    setPendingPhoto(null);
    setUploadProgress(null);
    setEditing(false);
  };

  const selectPhoto = (fieldName: string, file: File | null) => {
    if (!file) {
      setPendingPhoto(null);
      return;
    }
    if (!new Set(["image/jpeg", "image/png"]).has(file.type)) {
      toast.error("Choose a JPEG or PNG image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("The image must be 5 MB or smaller.");
      return;
    }
    setPendingPhoto({ fieldName, file, previewUrl: URL.createObjectURL(file) });
  };

  const removePhoto = (fieldName: string) => {
    setPendingPhoto(null);
    setFormData((previous) => ({ ...previous, [fieldName]: "" }));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 p-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button
            onClick={onBack}
            aria-label="Back"
            className="flex items-center gap-2 text-white rounded-lg border mb-3 px-4 py-3 bg-gradient-to-r from-indigo-900 to-blue-500"
          >
            <FiArrowLeft aria-hidden="true" />
          </button>
          <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
        </div>
        <span
          className={`px-10 py-5 rounded-full font-medium ${
            entity.active
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {entity.active ? "Active" : "Inactive"}
        </span>
        <div className="flex gap-3">
          <button
            onClick={() => {
              if (editing) {
                cancelEditing();
              } else {
                setFormData(entity);
                setEditing(true);
              }
            }}
            aria-label={`${editing ? "Cancel" : "Edit"}`}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg transition text-right
              ${
                editing
                  ? "bg-gray-200 text-gray-700 hover:bg-gray-300"
                  : "bg-gradient-to-r from-indigo-900 to-blue-500 text-white hover:bg-blue-700"
              }`}
          >
            <FiEdit2 aria-hidden="true" />
            {editing ? "Cancel" : "Edit"}
          </button>
          {editing && (
            <button
              onClick={save}
              disabled={loading}
              aria-label={`${loading ? "Saving..." : "Save"}`}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-gradient-to-r from-emerald-900 to-green-500 text-white disabled:opacity-50 transition"
            >
              <FiSave aria-hidden="true" />

              {loading ? "Saving..." : "Save"}
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-200 p-7">
        <div className="flex items-center gap-2 mb-6">
          <FiUser className="text-blue-600" />
          <h2 className="text-lg font-semibold">General Information</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {fields.map((field) => (
            <div
              key={field.name}
              className={field.type === "textarea" ? "md:col-span-2" : ""}
            >
              <label className="block mb-2 text-sm font-medium text-gray-700">
                {field.label}
              </label>
              {field.type === "image" ? (
                <ProfileImageField
                  label={field.label}
                  value={getFieldValue(field.name)}
                  file={pendingPhoto?.fieldName === field.name ? pendingPhoto.file : null}
                  previewUrl={pendingPhoto?.fieldName === field.name ? pendingPhoto.previewUrl : null}
                  editing={editing && !field.readOnly}
                  disabled={loading}
                  progress={pendingPhoto?.fieldName === field.name ? uploadProgress : null}
                  onSelect={(file) => selectPhoto(field.name, file)}
                  onRemove={() => removePhoto(field.name)}
                />
              ) : field.type === "textarea" ? (
                <textarea
                  rows={5}
                  name={field.name}
                  value={getFieldValue(field.name)}
                  onChange={handleChange}
                  disabled={!editing || field.readOnly}
                  className={`w-full rounded-lg border px-4 py-3 transition ${
                    editing && !field.readOnly
                      ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      : "bg-gray-50 border-gray-200 text-gray-600"
                  }`}
                />
              ) : field.type === "select" ? (
                <RoundedSelect
                  value={getFieldValue(field.name)}
                  placeholder={`Select ${field.label}`}
                  options={field.options ?? []}
                  disabled={!editing || field.readOnly}
                  onChange={(value) =>
                    setFormData((prev) => ({
                      ...prev,
                      [field.name]: value,
                    }))
                  }
                />
              ) : (
                <input
                  type={field.type ?? "text"}
                  name={field.name}
                  value={getFieldValue(field.name)}
                  onChange={handleChange}
                  disabled={!editing || field.readOnly}
                  className={`w-full rounded-lg border px-4 py-2.5 transition ${
                    editing && !field.readOnly
                      ? "border-gray-300 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                      : "bg-gray-50 border-gray-200 text-gray-600"
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>
      {extraSection?.(editing, formData, setFormData)}
      <div className="p-6">
        <div className="flex justify-end gap-3 pt-6">
          <button
            onClick={() => setConfirmDelete(true)}
            aria-label="Delete"
            className="flex items-center gap-2 px-5 py-2 rounded-lg text-white bg-gradient-to-r from-red-900 to-red-500 transition"
          >
            <FiTrash2 aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${title}`}
        description="This action cannot be undone."
        variant="danger"
        loading={loadingDelete}
        confirmLabel="Delete"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await onDelete();
          setConfirmDelete(false);
        }}
      />
    </div>
  );
}
