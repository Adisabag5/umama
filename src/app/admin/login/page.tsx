import { AdminLoginPage } from "@/features/admin-login/admin-login-page";

export default function LoginRoute({ searchParams }: PageProps<"/admin/login">) {
  return <AdminLoginPage notAdmin={searchParams.then(({ error }) => error === "not_admin")} />;
}
