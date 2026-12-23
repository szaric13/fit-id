import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 10;
/** bcrypt ignores everything after 72 bytes, so longer input is refused. */
const PASSWORD_MAX_BYTES = 72;

const email = z
  .string()
  .trim()
  .max(254, "Enter a valid email address.")
  .pipe(z.email("Enter a valid email address."));

const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .refine(
    (value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES,
    "This password is too long. Use a shorter one.",
  );

const passwordsMatch = {
  check: (data: { password: string; confirmPassword: string }) =>
    data.password === data.confirmPassword,
  options: {
    path: ["confirmPassword"],
    message: "The passwords do not match.",
  },
};

export const signUpSchema = z
  .object({
    email,
    password: newPassword,
    confirmPassword: z.string(),
    acceptLegal: z.literal("on", {
      error: "Accept the terms and privacy policy to continue.",
    }),
    marketing: z.literal("on").optional(),
  })
  .refine(passwordsMatch.check, passwordsMatch.options);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const emailSchema = z.object({ email });

const tokenHash = z.string().min(1).max(200);
export const tokenSchema = z.object({ tokenHash });

export const resetPasswordSchema = z
  .object({
    // One of the two, depending on which email template sent the link.
    tokenHash: tokenHash.optional(),
    code: z.string().min(1).max(200).optional(),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(passwordsMatch.check, passwordsMatch.options);

const currentPassword = z.string().min(1, "Enter your current password.");

export const changePasswordSchema = z
  .object({
    currentPassword,
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(passwordsMatch.check, passwordsMatch.options);

export const changeEmailSchema = z.object({ email, currentPassword });

export const deleteAccountSchema = z.object({
  currentPassword,
  understood: z.literal("on", { error: "Confirm this to continue." }),
});
