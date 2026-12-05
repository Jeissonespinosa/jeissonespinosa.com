import type { Metadata } from "next";
import LoginForm from "@/components/crm/LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-16">
      <div className="w-full max-w-sm">
        <p className="section-label mb-6">Private</p>
        <h1 className="font-display mb-10 text-5xl font-semibold tracking-tight">Dashboard</h1>
        <LoginForm />
      </div>
    </main>
  );
}
