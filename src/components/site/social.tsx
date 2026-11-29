"use client";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const paths: Record<string, string> = {
  facebook: "M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v1.9H8v3.2h2.6V21h3.4v-9.3h2.7l.4-3.2H14z",
  instagram: "M12 7.4a4.6 4.6 0 100 9.2 4.6 4.6 0 000-9.2zm0 7.6a3 3 0 110-6 3 3 0 010 6zm4.8-8.8a1.1 1.1 0 100 2.2 1.1 1.1 0 000-2.2zM21 7.3c-.1-1.4-.4-2.7-1.5-3.8S17.1 2.1 15.7 2C14.3 2 9.7 2 8.3 2 6.9 2.1 5.6 2.4 4.5 3.5S3.1 5.9 3 7.3C3 8.7 3 13.3 3 14.7c.1 1.4.4 2.7 1.5 3.8s2.4 1.4 3.8 1.5c1.4.1 6 .1 7.4 0 1.4-.1 2.7-.4 3.8-1.5s1.4-2.4 1.5-3.8c.1-1.4.1-6 0-7.4zm-2 9.3c-.3.8-.9 1.4-1.7 1.7-1.2.5-3.9.4-5.3.4s-4.1.1-5.3-.4a3 3 0 01-1.7-1.7c-.5-1.2-.4-3.9-.4-5.3s-.1-4.1.4-5.3c.3-.8.9-1.4 1.7-1.7C7.9 3.8 10.6 3.9 12 3.9s4.1-.1 5.3.4c.8.3 1.4.9 1.7 1.7.5 1.2.4 3.9.4 5.3s.1 4.1-.4 5.3z",
  youtube: "M21.6 7.2a2.5 2.5 0 00-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 002.4 7.2 26 26 0 002 12a26 26 0 00.4 4.8 2.5 2.5 0 001.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 001.8-1.8A26 26 0 0022 12a26 26 0 00-.4-4.8zM10 15V9l5.2 3L10 15z",
  whatsapp: "M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5.3-.5c.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.2-.6-.4zM12 21.8a9.8 9.8 0 01-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1112 21.8zm8.4-18.2A11.8 11.8 0 001.9 17.8L.2 24l6.4-1.7a11.8 11.8 0 005.6 1.4A11.8 11.8 0 0020.4 3.6z",
  tiktok: "M16.6 5.8A4.3 4.3 0 0115.5 3h-3.1v12.4a2.6 2.6 0 11-1.8-2.5V9.7a5.8 5.8 0 105 5.7V9.1a7.4 7.4 0 004.3 1.4V7.4a4.3 4.3 0 01-3.3-1.6z",
};

export function SocialIcon({ name, className }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-4 fill-current", className)} aria-hidden>
      <path d={paths[name]} />
    </svg>
  );
}

export function SocialLinks({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {(["facebook", "instagram", "youtube", "tiktok"] as const).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => toast.info(t("common.demoOnly"), { description: t("common.demoOnlyHint") })}
          aria-label={n}
          className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-sky-brand hover:text-sky-brand"
        >
          <SocialIcon name={n} />
        </button>
      ))}
    </div>
  );
}
