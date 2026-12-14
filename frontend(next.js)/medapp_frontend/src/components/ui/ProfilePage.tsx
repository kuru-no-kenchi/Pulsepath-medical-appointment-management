import { Field } from "@/types/fields";
import { useState } from "react";
import { FiEdit2, FiSave, FiUser } from "react-icons/fi";
import { getImageUrl, uploadImage } from "@/services/upload.service";
import { getErrorMessage } from "@/lib/error-message";
import { toast } from "sonner";
import RoundedSelect from "./RoundedSelect";
import Image from "next/image";

interface Props<T extends { active: unknown }> {
  title: string;
  entity: T;
  fields: Field[];
  onSave: (data: T) => Promise<void>;
  extraSection?: (
    editing: boolean,
    formData: T,
    setFormData: React.Dispatch<React.SetStateAction<T>>,
  ) => React.ReactNode;
}

export default function ProfilePage<T extends { active: unknown }>({
  title,
  entity,
  fields,
  onSave,
  extraSection,
}: Props<T>) {
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<T>(entity);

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
    try {
      setLoading(true);

      await onSave(formData);

      setEditing(false);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="max-w-6xl mx-auto space-y-6 p-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
        </div>
        <span
          className={`px-10 py-5 rounded-full font-medium ${
            entity.active === false
              ? "bg-red-100 text-red-700"
              : "bg-green-100 text-green-700"
          }`}
        >
          {entity.active === false ? "Inactive" : "Active"}
        </span>
        <div className="flex gap-3">
          <button
            onClick={() => setEditing(!editing)}
            aria-label={`${editing ? "Cancel" : "Edit"}`}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg transition text-right cursor-pointer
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
              aria-label={`${loading ? "Saving..." : "Save"}`}
              disabled={loading}
              className="flex items-center cursor-pointer gap-2 px-5 py-2 rounded-lg bg-gradient-to-r from-emerald-900 to-green-500 text-white disabled:opacity-50 transition"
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
                <div className="space-y-4">
                  <div className="w-24 h-24 rounded-full bg-blue-100 flex items-center justify-center overflow-hidden border border-gray-200 shadow-sm">
                    {getFieldValue(field.name) ? (
                      <Image
                        src={getImageUrl(getFieldValue(field.name))}
                        alt="Profile"
                        unoptimized
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <FiUser size={40} className="text-blue-600" />
                    )}
                  </div>

                  {editing && (
                    <input
                      type="file"
                      accept="image/jpeg,image/png"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const url = await uploadImage(file, "profile");
                          setFormData((prev) => ({
                            ...prev,
                            [field.name]: url,
                          }));
                        } catch (error) {
                          toast.error(
                            getErrorMessage(error, "Image upload failed."),
                          );
                        }
                      }}
                    />
                  )}
                </div>
              ) : field.type === "textarea" ? (
                <textarea
                  rows={5}
                  id={field.name}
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
                  id={field.name}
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
    </div>
  );
}
