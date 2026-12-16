import { useCallback, useState } from "react";

import { describeAuthError } from "@/lib/auth-errors";
import { useAuth } from "@/lib/auth-context";
import { removeAvatarObject, uploadAvatarFile, validateAvatarFile } from "@/lib/avatar-service";

/**
 * Shared profile-photo behaviour for the header avatar and the profile page.
 *
 * The image is uploaded to the `avatars` bucket, then `profiles.avatar_url` is
 * updated through the auth context — which reloads the profile, so every avatar
 * in the UI (header, profile, dashboard) refreshes at once.
 */
export function useAvatarUpload() {
  const { user, profile, updateProfile } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const upload = useCallback(
    async (file: File): Promise<void> => {
      setError("");
      setSuccess("");

      if (!user) {
        setError("Sign in to change your profile photo.");
        return;
      }

      const validation = validateAvatarFile(file);
      if (!validation.ok) {
        setError(validation.message);
        return;
      }

      const previous = profile?.avatarUrl ?? null;
      setUploading(true);
      setProgress(0);
      try {
        const url = await uploadAvatarFile(user.id, file, setProgress);
        await updateProfile({ avatar_url: url });
        if (previous && previous !== url) {
          void removeAvatarObject(previous);
        }
        setSuccess("Profile photo updated.");
      } catch (uploadError) {
        setError(describeAuthError(uploadError));
      } finally {
        setUploading(false);
      }
    },
    [user, profile?.avatarUrl, updateProfile],
  );

  const remove = useCallback(async (): Promise<void> => {
    setError("");
    setSuccess("");

    if (!user) {
      setError("Sign in to change your profile photo.");
      return;
    }

    const current = profile?.avatarUrl ?? null;
    setUploading(true);
    setProgress(0);
    try {
      await updateProfile({ avatar_url: null });
      if (current) {
        void removeAvatarObject(current);
      }
      setSuccess("Profile photo removed.");
    } catch (removeError) {
      setError(describeAuthError(removeError));
    } finally {
      setUploading(false);
    }
  }, [user, profile?.avatarUrl, updateProfile]);

  const clearStatus = useCallback(() => {
    setError("");
    setSuccess("");
  }, []);

  return { uploading, progress, error, success, upload, remove, clearStatus };
}
