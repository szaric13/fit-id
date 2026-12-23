import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export const BUCKET = "try-on";
export const photoPath = (userId: string) => `${userId}/photo.jpg`;
export const resultsFolder = (userId: string) => `${userId}/results`;
export const resultPath = (userId: string, sessionId: string) =>
  `${resultsFolder(userId)}/${sessionId}.jpg`;

const LIST_SIZE = 1000;

/** Deletes the photo and every picture. Returns the error, if there was one. */
export async function deleteTryOnFiles(
  client: SupabaseClient<Database>,
  userId: string,
) {
  const files = client.storage.from(BUCKET);
  const photo = await files.remove([photoPath(userId)]);
  if (photo.error) return photo.error;
  for (;;) {
    const folder = resultsFolder(userId);
    const { data, error } = await files.list(folder, { limit: LIST_SIZE });
    if (error) return error;
    if (data.length === 0) return null;
    const removed = await files.remove(
      data.map(({ name }) => `${folder}/${name}`),
    );
    if (removed.error) return removed.error;
    // Nothing removed means that trying again would never end.
    if (removed.data.length === 0) return new Error("Files were not deleted");
  }
}
