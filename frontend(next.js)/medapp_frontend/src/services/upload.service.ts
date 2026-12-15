import API from "@/lib/axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function uploadImage(
  file: File,
  folder: "profile",
  onProgress?: (progress: number) => void,
): Promise<string> {
  const formData = new FormData();

  formData.append("file", file);

  const { data } = await API.post(
    `/upload/${encodeURIComponent(folder)}`,
    formData,
    {
      onUploadProgress: (event) => {
        if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
      },
    },
  );

  return data.url;
}

export async function deleteProfileImageIfUnused(photoUrl: string): Promise<void> {
  if (!photoUrl) return;

  let pathname: string;
  try {
    if (photoUrl.startsWith("http://") || photoUrl.startsWith("https://")) {
      const imageUrl = new URL(photoUrl);
      pathname = imageUrl.pathname;
    } else {
      pathname = photoUrl.split("?")[0];
    }
  } catch {
    return;
  }

  const match = /^\/uploads\/profile\/([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\.(?:jpe?g|png))$/.exec(pathname);
  if (!match) return;

  await API.delete(`/upload/profile/${encodeURIComponent(match[1])}`);
}

export function getImageUrl(photoUrl: string): string {
  if (!photoUrl) return "";

  const pathname = photoUrl.startsWith("http://") || photoUrl.startsWith("https://")
    ? new URL(photoUrl).pathname
    : photoUrl;

  // Images and API calls share the HTTPS origin; nginx strips /api before
  // forwarding the request to Spring Boot. Normalize legacy absolute URLs too.
  const apiBase = API_BASE_URL || "/api";
  return `${apiBase}${pathname.startsWith("/") ? "" : "/"}${pathname}`;
}
