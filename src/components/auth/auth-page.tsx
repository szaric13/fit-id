import { supabaseConfig } from "@/lib/supabase/config";

type AuthPageProps = {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
};

export function AuthPage({ title, description, children }: AuthPageProps) {
  return (
    <div className="mx-auto w-full max-w-md px-5 py-16 md:py-24">
      <h1 className="text-title">{title}</h1>
      {supabaseConfig ? (
        <>
          {description ? (
            <div className="mt-4 leading-relaxed text-muted-foreground">
              {description}
            </div>
          ) : null}
          <div className="mt-10">{children}</div>
        </>
      ) : (
        <p className="mt-4 leading-relaxed text-muted-foreground">
          Accounts are not available on this version of the site yet.
        </p>
      )}
    </div>
  );
}
