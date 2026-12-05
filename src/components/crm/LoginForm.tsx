"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/crm/actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, undefined);

  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="user" className="crm-label">
          Username
        </label>
        <input id="user" name="user" className="crm-input" autoComplete="username" required autoFocus />
      </div>
      <div>
        <label htmlFor="password" className="crm-label">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          className="crm-input"
          autoComplete="current-password"
          required
        />
      </div>
      <p role="alert" className="min-h-5 text-sm text-red-400">
        {state?.error}
      </p>
      <button type="submit" className="crm-btn w-full" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
