"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { Button, ErrorBanner, Field, inputClass } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const DEMO = [
  { label: "Owner (can edit products)", email: "owner@crumbandco.test" },
  { label: "Staff (orders only)", email: "staff@crumbandco.test" },
];

export default function LoginPage() {
  const { ready, session, signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    if (ready && session) router.replace("/");
  }, [ready, session, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(email, password);
      router.replace("/");
    } catch (err) {
      setError(err as ApiError);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Logo />
          <h1 className="mt-10 text-2xl font-semibold tracking-tight">Sign in to your bakery</h1>
          <p className="mt-2 text-sm text-stone-500">Track today&apos;s orders, what&apos;s in the oven and how the week is going.</p>

          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            {error && <ErrorBanner message={error.message} />}
            <Field label="Email" error={error?.fieldErrors.email}>
              <input className={inputClass(!!error?.fieldErrors.email)} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@bakery.com" />
            </Field>
            <Field label="Password" error={error?.fieldErrors.password}>
              <input className={inputClass(!!error?.fieldErrors.password)} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Button type="submit" className="w-full py-2.5" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="mt-8 rounded-xl border border-dashed border-stone-300 p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Try the demo</p>
            <div className="mt-3 grid gap-2">
              {DEMO.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => {
                    setEmail(d.email);
                    setPassword("demo1234");
                  }}
                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-left text-sm hover:border-amber-400 hover:bg-amber-50"
                >
                  <span className="font-medium text-stone-800">{d.label}</span>
                  <span className="block text-xs text-stone-500">{d.email} · demo1234</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-gradient-to-br from-amber-700 via-amber-800 to-stone-900 lg:block">
        <div className="absolute inset-0 opacity-20 [background:radial-gradient(circle_at_30%_20%,#fde68a_0,transparent_45%),radial-gradient(circle_at_80%_70%,#fbbf24_0,transparent_40%)]" />
        <div className="relative flex h-full flex-col justify-end p-12 text-amber-50">
          <p className="max-w-md text-3xl font-semibold leading-snug">Every order, from first click to fresh out of the oven.</p>
          <p className="mt-4 max-w-md text-sm text-amber-100/80">
            A demo project: Next.js and TypeScript on the front end, a Spring Boot REST API with JWT sign-in behind it. All
            names and numbers are made up.
          </p>
        </div>
      </div>
    </div>
  );
}
