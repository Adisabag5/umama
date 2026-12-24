import { Suspense } from "react";
import { LoginForm } from "./forms/login-form/login-form";

// `notAdmin`: sent here because the account isn't an admin.
export function AdminLoginPage({ notAdmin }: { notAdmin: Promise<boolean> }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-6">
      <div className="text-center">
        <p dir="ltr" className="font-brand text-5xl italic text-accent">
          Umama
        </p>
        <h1 className="mt-2 text-ink-muted">כניסה לניהול</h1>
      </div>
      <Suspense>
        <LoginFormFor notAdmin={notAdmin} />
      </Suspense>
    </main>
  );
}

async function LoginFormFor({ notAdmin }: { notAdmin: Promise<boolean> }) {
  return <LoginForm notAdmin={await notAdmin} />;
}
