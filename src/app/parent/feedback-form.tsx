"use client";

import { useState, useTransition } from "react";
import { submitParentFeedbackAction } from "./actions";
import { Star, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export function ParentFeedbackForm() {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    const fd = new FormData(e.currentTarget);
    fd.set("rating", String(rating));
    startTransition(async () => {
      const res = await submitParentFeedbackAction(fd);
      if (res.success) {
        setMessage({ type: "success", text: res.message || "Saved." });
        setComment("");
        setRating(0);
      } else {
        setMessage({ type: "error", text: res.error || "Failed." });
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="bg-card/70 border border-border rounded-2xl p-6 space-y-4">
      <h2 className="font-semibold text-foreground text-sm flex items-center gap-2">
        <Star className="w-4 h-4 text-amber-400" /> Share feedback
      </h2>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            className="p-1"
            aria-label={`${n} star`}
          >
            <Star
              className={`w-6 h-6 ${ (hover || rating) >= n ? "text-amber-400 fill-amber-400" : "text-muted-foreground" }`}
            />
          </button>
        ))}
      </div>
      <textarea
        name="comment"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
        placeholder="Tell us how we can improve..."
        className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-foreground text-sm focus:outline-none focus:border-indigo-500"
      />
      <input type="hidden" name="rating" value={rating} />
      {message && (
        <div
          className={`p-3 rounded-xl text-sm flex items-center gap-2 ${
            message.type === "success"
              ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
              : "bg-red-500/10 border border-red-500/30 text-red-300"
          }`}
        >
          {message.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          {message.text}
        </div>
      )}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending || rating === 0}
          className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/90 disabled:opacity-50 text-white text-sm font-semibold transition-colors flex items-center gap-2"
        >
          {isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          Submit feedback
        </button>
      </div>
    </form>
  );
}