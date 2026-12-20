import { AuthCard } from "@/components/auth/auth-card";
import { AdminLoginForm } from "@/components/auth/admin-login-form";

export default function LoginPage() {
  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to access the TNX Hotels admin portal."
    >
      <AdminLoginForm />
    </AuthCard>
  );
}