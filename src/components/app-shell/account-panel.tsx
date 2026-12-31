import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AuthUnavailableError } from "@/lib/auth/unavailable";
import { requireUser } from "@/lib/auth/user";

export async function AccountPanel() {
  // The page itself reports the problem. Logging out has to stay possible.
  const email = await requireUser().then(
    (user) => user.email,
    (error: unknown) => {
      if (error instanceof AuthUnavailableError) return null;
      throw error;
    },
  );

  return (
    <div className="grid gap-2">
      {email ? (
        <p className="truncate text-muted-foreground" title={email}>
          {email}
        </p>
      ) : null}
      <div className="flex items-center justify-between">
        <Link
          href="/app/settings"
          className="py-2.5 underline-offset-4 hover:underline"
        >
          Settings
        </Link>
        <form action="/auth/logout" method="post">
          <Button type="submit" variant="ghost" className="-mr-3 px-3">
            Log out
          </Button>
        </form>
      </div>
    </div>
  );
}
