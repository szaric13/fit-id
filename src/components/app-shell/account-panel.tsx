import Link from "next/link";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/user";

export async function AccountPanel() {
  const { email } = await requireUser();

  return (
    <div className="grid gap-2">
      <p className="truncate text-muted-foreground" title={email}>
        {email}
      </p>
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
