"use client";

import { useFormState, useFormStatus } from "react-dom";
import { parentLoginAction } from "./actions";
import { ShieldCheck, Phone, Hash, Loader2 } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

function SubmitBtn() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2"
    >
      {pending && <Loader2 className="w-4 h-4 animate-spin" />}
      View My Child&apos;s Progress
    </button>
  );
}

export function ParentLoginForm() {
  const [state, formAction] = useFormState(parentLoginAction, null);

  return (
    <div className="relative w-full max-w-md">
      <div className="absolute -top-12 right-0">
        <ThemeToggle />
      </div>
    <form
      action={formAction}
      className="w-full max-w-md bg-card/80 border border-border rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl"
    >
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6 text-indigo-400" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Parent Portal</h1>
        <p className="text-xs text-muted-foreground">
          Enter your registered WhatsApp/phone number and your child&apos;s Roll Number or Father CNIC.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-foreground mb-1.5">
            Parent Phone Number
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3" />
            <input
              type="tel"
              name="phone"
              required
              placeholder="03001234567"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-foreground mb-1.5">
            Student Roll Number or Father CNIC
          </label>
          <div className="relative">
            <Hash className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3" />
            <input
              type="text"
              name="rollOrCnic"
              required
              placeholder="e.g. 101 or 35202-1234567-1"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {state?.error && (
        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
          {state.error}
        </div>
      )}

      <SubmitBtn />
    </form>
    </div>
  );
}
