import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { shrinkPhoto } from "@/browser/image/shrink";
import { discardDishPhoto, uploadDishPhoto } from "@/browser/supabase/dish-photos";
import { usePhotoStorage } from "@/components/photo-storage";

type Upload = { file: File; number: number };

// Uploads a dish photo (shrunk in the browser first) and reports its address;
// "" is no photo. The photo is saved with the dish.
//
// Races (U-09): each upload gets a number, and a result is used only if it is
// still the latest one and the form is still open. Removing the photo or
// leaving the page while an upload runs makes that upload stale, and a stale
// upload's file is deleted again (best effort).
export function usePhotoUpload(onChange: (url: string) => void) {
  const storage = usePhotoStorage();
  const latest = useRef(0);

  // Leaving the page makes any running upload stale.
  useEffect(
    () => () => {
      latest.current += 1;
    },
    [],
  );

  const { mutate, reset, isPending, isError } = useMutation({
    networkMode: "always",
    mutationFn: async ({ file }: Upload) => uploadDishPhoto(storage, await shrinkPhoto(file)),
    onSuccess: (url, { number }) => {
      if (number === latest.current) onChange(url);
      else void discardDishPhoto(storage, url).catch(() => {});
    },
  });

  return {
    uploading: isPending,
    failed: isError,
    upload: (file: File) => mutate({ file, number: ++latest.current }),
    remove: () => {
      latest.current += 1; // a running upload is now stale
      reset();
      onChange("");
    },
  };
}
