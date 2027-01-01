"use client";

import { useCallback, useRef, useState } from "react";
import { FormMessage } from "@/components/forms/form-message";
import { CameraCapture } from "@/components/try-on/camera-capture";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { initialFormState } from "@/lib/form-state";
import { savePhoto } from "@/lib/try-on/actions";
import { MAX_PHOTO_BYTES, PHOTO_TYPES } from "@/lib/try-on/definitions";
import { useFormAction } from "@/lib/use-form-action";

export function PhotoForm({ replaces }: { replaces: boolean }) {
  const [state, action, pending] = useFormAction(savePhoto, initialFormState);
  // Checked here too, because the server cuts off much larger uploads.
  const [tooLarge, setTooLarge] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  /** Puts the camera photo where a chosen file would be. */
  const takePhoto = useCallback((file: File) => {
    const files = new DataTransfer();
    files.items.add(file);
    if (inputRef.current) inputRef.current.files = files.files;
    setTooLarge(file.size > MAX_PHOTO_BYTES);
    // Sent at once: the visitor has just posed for exactly this photo.
    inputRef.current?.form?.requestSubmit();
  }, []);
  const error = tooLarge
    ? "Choose a photo of at most 8 MB."
    : state.fieldErrors?.photo?.[0];

  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="photo">
          {replaces ? "Use another photo" : "Photo of you"}
        </Label>
        <input
          ref={inputRef}
          id="photo"
          name="photo"
          type="file"
          accept={PHOTO_TYPES.join(",")}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "photo-error" : undefined}
          onChange={({ target }) =>
            setTooLarge((target.files?.[0]?.size ?? 0) > MAX_PHOTO_BYTES)
          }
          className="w-full min-w-0 rounded-lg border border-input p-2 text-sm outline-none file:mr-4 file:h-9 file:border-0 file:bg-secondary file:px-4 file:font-medium focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
        />
        {error ? (
          <p id="photo-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <Button
          type="submit"
          variant={replaces ? "outline" : "default"}
          pending={pending}
          disabled={tooLarge}
        >
          {pending ? "Uploading…" : "Upload photo"}
        </Button>
        <FormMessage state={state} />
      </div>
      <CameraCapture onPhoto={takePhoto} />
    </form>
  );
}
