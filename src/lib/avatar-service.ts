import { formatFileSize } from "./resource-data";
import { getSupabaseClient, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./supabase";

/**
 * Profile-photo storage for SemShare.
 *
 * Objects live in the `avatars` bucket, keyed under the owner's user id so a
 * signed-in student can only write their own folder. Avatar images are public
 * to read (they are shown next to contributions); writes and deletion are
 * owner-restricted by the bucket policies.
 *
 * This module only moves bytes. The `profiles.avatar_url` value is updated by
 * the caller through the auth context, which also refreshes the header.
 */

export const AVATAR_BUCKET = "avatars";

/** Must stay in step with the bucket's own file size limit. */
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export const ALLOWED_AVATAR_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Value for a file input's `accept` attribute. */
export const AVATAR_FILE_ACCEPT = ALLOWED_AVATAR_MIME_TYPES.join(",");

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export interface AvatarFileValidation {
  ok: boolean;
  message: string;
}

/** Client-side guard mirroring the bucket's MIME and size restrictions. */
export function validateAvatarFile(file: File): AvatarFileValidation {
  if (!(ALLOWED_AVATAR_MIME_TYPES as readonly string[]).includes(file.type)) {
    return { ok: false, message: "Choose a JPG, PNG or WebP image." };
  }
  if (file.size > MAX_AVATAR_BYTES) {
    return {
      ok: false,
      message: `That image is ${formatFileSize(file.size)}. The limit is ${formatFileSize(
        MAX_AVATAR_BYTES,
      )}.`,
    };
  }
  if (file.size === 0) {
    return { ok: false, message: "That file is empty." };
  }
  return { ok: true, message: "" };
}

function clientOrThrow() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error("SemShare is not connected to its file storage.");
  }
  return client;
}

/**
 * Uploads one image and returns its private object path.
 *
 * supabase-js's `upload()` cannot report progress, so the object is posted to
 * the Storage endpoint directly with XMLHttpRequest, mirroring the resource
 * upload path.
 */
export async function uploadAvatarFile(
  userId: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const validation = validateAvatarFile(file);
  if (!validation.ok) {
    throw new Error(validation.message);
  }

  const client = clientOrThrow();
  const { data, error } = await client.auth.getSession();
  const accessToken = data.session?.access_token;
  if (error || !accessToken) {
    throw new Error("Your session has expired. Sign in again before changing your photo.");
  }

  const extension = EXTENSION_BY_MIME[file.type] ?? "jpg";
  // The leading user id keeps every object inside the owner's own folder, which
  // is what the bucket's write policies check.
  const path = `${userId}/avatar-${Date.now()}.${extension}`;

  await new Promise<void>((resolve, reject) => {
    if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY) {
      reject(new Error("SemShare is not connected to its file storage."));
      return;
    }

    const endpoint = `${SUPABASE_URL}/storage/v1/object/${AVATAR_BUCKET}/${encodeURI(path)}`;
    const request = new XMLHttpRequest();
    request.open("POST", endpoint, true);
    request.setRequestHeader("authorization", `Bearer ${accessToken}`);
    request.setRequestHeader("apikey", SUPABASE_PUBLIC_KEY);
    request.setRequestHeader("content-type", file.type);
    request.setRequestHeader("x-upsert", "false");

    request.upload.onprogress = (event) => {
      if (onProgress && event.lengthComputable && event.total > 0) {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        onProgress?.(100);
        resolve();
        return;
      }
      let message = `Upload failed (${request.status})`;
      try {
        const parsed = JSON.parse(request.responseText) as { message?: string; error?: string };
        const detail = parsed.message ?? parsed.error;
        if (detail) {
          message = `Upload failed: ${detail}`;
        }
      } catch {
        // Non-JSON body: keep the status-code message.
      }
      reject(new Error(message));
    };
    request.onerror = () =>
      reject(new Error("Upload failed — check your connection and try again."));
    request.ontimeout = () => reject(new Error("Upload timed out. Try again."));

    request.send(file);
  });

  return path;
}

/** Pulls the object path out of a public avatars URL, or null when it isn't ours. */
function avatarPathFromUrl(value: string): string | null {
  if (!value.startsWith("http")) return value.length > 0 ? value : null;
  const markers = ["/object/sign/" + AVATAR_BUCKET + "/", "/object/public/" + AVATAR_BUCKET + "/"];
  for (const marker of markers) {
    const index = value.indexOf(marker);
    if (index >= 0) {
      const path = value.slice(index + marker.length).split("?")[0];
      return path.length > 0 ? decodeURIComponent(path) : null;
    }
  }
  return null;
}

/**
 * Best-effort cleanup of a replaced or removed photo. Never throws: the profile
 * row already points at the new state, so a failed delete is not user-facing.
 */
export async function removeAvatarObject(url: string | null | undefined): Promise<void> {
  if (!url) {
    return;
  }
  const client = getSupabaseClient();
  const path = avatarPathFromUrl(url);
  if (!client || !path) {
    return;
  }
  try {
    await client.storage.from(AVATAR_BUCKET).remove([path]);
  } catch {
    // Ignore: an orphaned object is harmless and can be cleaned up later.
  }
}
