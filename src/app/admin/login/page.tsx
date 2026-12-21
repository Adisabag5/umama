import { Suspense } from "react";
import { LoginForm } from "@/features/admin-auth/login-form";

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-6">
      <div className="text-center">
        <p dir="ltr" className="font-brand text-5xl italic text-accent">
          Umama
        </p>
        <h1 className="mt-2 text-ink-muted">כניסה לניהול</h1>
      </div>
      <Suspense>
        <Form searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Form({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  const { error } = await searchParams;
  return (
    <LoginForm
      notice={error === "not_admin" ? "לחשבון הזה אין הרשאת ניהול." : null}
    />
  );
}
