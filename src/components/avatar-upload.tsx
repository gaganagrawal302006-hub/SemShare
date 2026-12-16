"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Loader2, Upload } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { AVATAR_FILE_ACCEPT, MAX_AVATAR_BYTES, validateAvatarFile } from "@/lib/avatar-service";
import { formatFileSize } from "@/lib/resource-data";
import { useAvatarUpload } from "@/lib/use-avatar-upload";

/**
 * Profile-photo controls.
 *
 * `HeaderAvatarButton` is the compact header avatar: clicking the photo itself
 * opens the native file picker (account navigation lives in its own dropdown).
 * `ProfileAvatarEditor` is the fuller control used on the profile page, with
 * local preview, progress, replace and remove.
 */

export function HeaderAvatarButton() {
  const { user, profile } = useAuth();
  const { uploading, upload, error, clearStatus } = useAvatarUpload();
  const inputRef = useRef<HTMLInputElement>(null);

  if (!user) {
    return null;
  }

  const name = profile?.displayName ?? user.email ?? "Account";

  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset so picking the same file again still fires a change event.
    event.target.value = "";
    if (file) {
      void upload(file);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        disabled={uploading}
        aria-label="Change profile photo"
        onClick={() => {
          clearStatus();
          inputRef.current?.click();
        }}
        className="relative flex size-9 items-center justify-center rounded-full outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70"
      >
        <Avatar className="size-7">
          {profile?.avatarUrl ? <AvatarImage src={profile.avatarUrl} alt="" /> : null}
          <AvatarFallback className="text-[10px] font-semibold uppercase">
            {name.slice(0, 1)}
          </AvatarFallback>
        </Avatar>
        {uploading ? (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-background/70">
            <Loader2 className="size-3.5 animate-spin" />
          </span>
        ) : null}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={AVATAR_FILE_ACCEPT}
        className="sr-only"
        onChange={onPick}
      />

      {error ? (
        <div
          role="alert"
          className="absolute right-0 top-full z-50 mt-2 w-56 rounded-md border border-destructive/40 bg-background px-3 py-2 text-xs text-destructive shadow-md"
        >
          {error}
        </div>
      ) : null}
    </div>
  );
}

export function ProfileAvatarEditor() {
  const { profile } = useAuth();
  const { uploading, progress, error, success, upload, remove } = useAvatarUpload();
  const inputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const releasePreview = () => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
      previewRef.current = null;
    }
    setPreview(null);
  };

  useEffect(() => {
    return () => {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
      }
    };
  }, []);

  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    releasePreview();
    // Show a local preview only for files that pass the same guard the upload uses.
    if (validateAvatarFile(file).ok) {
      const objectUrl = URL.createObjectURL(file);
      previewRef.current = objectUrl;
      setPreview(objectUrl);
    }

    void upload(file).finally(releasePreview);
  };

  const name = profile?.displayName ?? "Your name";
  const photo = preview ?? profile?.avatarUrl ?? null;
  const hasPhoto = Boolean(profile?.avatarUrl);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          {photo ? <AvatarImage src={photo} alt="" /> : null}
          <AvatarFallback className="text-lg font-semibold uppercase">
            {name.slice(0, 1)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              {hasPhoto ? "Replace photo" : "Upload photo"}
            </Button>
            {hasPhoto ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={uploading}
                onClick={() => void remove()}
              >
                Remove
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            JPG, PNG or WebP · up to {formatFileSize(MAX_AVATAR_BYTES)}.
          </p>
        </div>
      </div>

      {uploading ? (
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Uploading profile photo"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {success ? (
        <Alert>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept={AVATAR_FILE_ACCEPT}
        className="sr-only"
        onChange={onPick}
      />
    </div>
  );
}
