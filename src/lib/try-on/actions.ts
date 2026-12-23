"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/user";
import { getProduct } from "@/lib/catalog/queries";
import type { FormState } from "@/lib/form-state";
import { createClient } from "@/lib/supabase/server";
import { getTryOnProvider } from "@/lib/try-on/config";
import {
  garmentKind,
  tryOnImage,
  type TryOnError,
} from "@/lib/try-on/definitions";
import { preparePhoto, prepareResult } from "@/lib/try-on/images";
import { openJob, sealJob } from "@/lib/try-on/job-seal";
import {
  BUCKET,
  consentVersion,
  hasTryOnConsent,
  photoPath,
  resultPath,
  tryOnError,
} from "@/lib/try-on/queries";

const MINUTE = 60_000;
/** Finished pictures wait at the provider for an hour, so this is safe. */
const GIVE_UP_AFTER = 15 * MINUTE;

const problem = (message: string): FormState => ({ status: "error", message });
const SWITCHED_OFF = problem("Virtual Try-On is not available right now.");

/** The errors that the start_try_on database function raises on purpose. */
const startProblems: Record<string, string> = {
  FT001: "Virtual Try-On is not available right now.",
  FT002: "Agree to the use of your photo first.",
  FT003: "Add a photo of yourself first.",
  FT004: "You have used all your tries for today. Come back tomorrow.",
  FT005: "Virtual Try-On is very busy today. Come back tomorrow.",
  FT006: "This product cannot be tried on.",
};

const refreshApp = () => revalidatePath("/app", "layout");

const field = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "");

export async function giveTryOnConsent(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const provider = getTryOnProvider();
  if (!provider) return SWITCHED_OFF;
  const fieldErrors: FormState["fieldErrors"] = {};
  if (formData.get("adult") !== "on") {
    fieldErrors.adult = ["Confirm this to continue."];
  }
  if (formData.get("processing") !== "on") {
    fieldErrors.processing = ["Agree to this to continue."];
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { status: "error", fieldErrors };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("grant_try_on_consent", {
    p_version: consentVersion(provider),
  });
  if (error) {
    tryOnError("give consent", error);
    return problem("Your answer was not saved. Try again in a moment.");
  }
  refreshApp();
  return { status: "success" };
}

export async function withdrawTryOnConsent(): Promise<FormState> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("withdraw_try_on_consent");
  if (error) {
    tryOnError("withdraw consent", error);
    return problem("Nothing was changed. Try again in a moment.");
  }

  // The withdrawal already counts. If deleting fails here, the cleanup command
  // removes every file of a person without an active consent.
  const files = supabase.storage.from(BUCKET);
  const results = await files.list(`${user.id}/results`, { limit: 1000 });
  const names = (results.data ?? []).map(
    ({ name }) => `${user.id}/results/${name}`,
  );
  const removed = await files.remove([photoPath(user.id), ...names]);
  const sessions = await supabase
    .from("try_on_sessions")
    .delete()
    .eq("user_id", user.id);
  const failure = results.error ?? removed.error ?? sessions.error;
  if (failure) tryOnError("delete files after withdrawal", failure);
  refreshApp();
  return { status: "success" };
}

export async function savePhoto(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const provider = getTryOnProvider();
  if (!provider) return SWITCHED_OFF;
  if (!(await hasTryOnConsent(provider))) return problem(startProblems.FT002);
  const photo = await preparePhoto(formData.get("photo"));
  if (!photo.ok) {
    return { status: "error", fieldErrors: { photo: [photo.message] } };
  }

  const supabase = await createClient();
  // The storage rules accept the file only while there is a consent.
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(photoPath(user.id), photo.image, {
      contentType: "image/jpeg",
      cacheControl: "0",
      upsert: true,
    });
  if (error) {
    tryOnError("save photo", error);
    return problem("Your photo was not saved. Try again in a moment.");
  }
  refreshApp();
  return { status: "success", message: "Photo saved." };
}

export async function deletePhoto(): Promise<FormState> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([photoPath(user.id)]);
  if (error) {
    tryOnError("delete photo", error);
    return problem("Your photo was not deleted. Try again in a moment.");
  }
  refreshApp();
  return { status: "success", message: "Photo deleted." };
}

export async function startTryOn(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const provider = getTryOnProvider();
  if (!provider) return SWITCHED_OFF;
  // The agreement has to name this provider, not an earlier one.
  if (!(await hasTryOnConsent(provider))) return problem(startProblems.FT002);
  const product = await getProduct(field(formData, "productId"));
  const image = product && tryOnImage(product);
  const kind = product && garmentKind(product.category);
  if (!image || !kind) return problem(startProblems.FT006);

  const supabase = await createClient();
  // Checks consent, photo and limits, and counts this try, all in one step.
  const { data: sessionId, error } = await supabase.rpc("start_try_on", {
    p_product_id: product.id,
    p_provider: provider.id,
  });
  if (error) {
    const known = startProblems[error.code];
    if (known) return problem(known);
    tryOnError("start", error);
    return problem("The picture was not started. Try again in a moment.");
  }

  let change: { provider_job: string } | ReturnType<typeof failure>;
  try {
    const photo = await supabase.storage
      .from(BUCKET)
      .download(photoPath(user.id));
    if (photo.error) throw photo.error;
    const job = await provider.submit({
      person: Buffer.from(await photo.data.arrayBuffer()),
      garmentUrl: image.image_url,
      kind,
    });
    change = { provider_job: sealJob(sessionId, job, provider.secret) };
  } catch (cause) {
    tryOnError("submit", cause as Error);
    change = failure("provider_unavailable");
  }
  const saved = await supabase
    .from("try_on_sessions")
    .update(change)
    .eq("id", sessionId)
    .eq("user_id", user.id);
  if (saved.error) tryOnError("save job", saved.error);

  refreshApp();
  redirect(`/app/try-on/${sessionId}`);
}

function failure(error: TryOnError) {
  return {
    status: "failed",
    error_code: error,
    finished_at: new Date().toISOString(),
  };
}

/** Asks the provider once. Returns true when there is something new to show. */
export async function checkTryOn(sessionId: string): Promise<boolean> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: session } = await supabase
    .from("try_on_sessions")
    .select("id, status, provider, provider_job, created_at")
    .eq("id", String(sessionId))
    .eq("user_id", user.id)
    .maybeSingle();
  if (session?.status !== "processing") return true;

  const finish = async (change: object) => {
    const { error } = await supabase
      .from("try_on_sessions")
      .update(change)
      .eq("id", session.id)
      .eq("user_id", user.id)
      .eq("status", "processing");
    if (error) tryOnError("finish", error);
    refreshApp();
    return !error;
  };

  const age = Date.now() - Date.parse(session.created_at);
  const provider = getTryOnProvider();
  const job =
    provider?.id === session.provider && session.provider_job
      ? openJob(session.id, session.provider_job, provider.secret)
      : null;
  if (!provider || !job) {
    // The job number is saved seconds after the start, unless that failed.
    return age > MINUTE ? finish(failure("provider_unavailable")) : false;
  }

  try {
    const progress = await provider.check(job);
    if (progress.state === "failed") return finish(failure(progress.error));
    if (progress.state === "succeeded") {
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(
          resultPath(user.id, session.id),
          await prepareResult(progress.image),
          { contentType: "image/jpeg", cacheControl: "0", upsert: true },
        );
      if (error) throw error;
      return finish({
        status: "succeeded",
        finished_at: new Date().toISOString(),
      });
    }
  } catch (cause) {
    // Usually a short outage. The next check tries again until time runs out.
    tryOnError("check", cause as Error);
  }
  return age > GIVE_UP_AFTER ? finish(failure("timed_out")) : false;
}

export async function keepTryOn(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("try_on_sessions")
    .update({ kept: true })
    .eq("id", field(formData, "sessionId"))
    .eq("user_id", user.id);
  if (error) {
    tryOnError("keep", error);
    return problem("The picture was not kept. Try again in a moment.");
  }
  refreshApp();
  return { status: "success" };
}

export async function deleteTryOn(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const sessionId = field(formData, "sessionId");
  const supabase = await createClient();
  // The file goes first: a row without a file is harmless, the reverse is not.
  const file = await supabase.storage
    .from(BUCKET)
    .remove([resultPath(user.id, sessionId)]);
  const row = file.error
    ? null
    : await supabase
        .from("try_on_sessions")
        .delete()
        .eq("id", sessionId)
        .eq("user_id", user.id);
  const error = file.error ?? row?.error;
  if (error) {
    tryOnError("delete picture", error);
    return problem("The picture was not deleted. Try again in a moment.");
  }
  refreshApp();
  redirect("/app/try-on");
}
