"use client";

import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocale, useTranslate } from "@/lib/use-locale";
import type { Locale } from "@/lib/use-locale";

const LOCALES: Array<{ value: Locale; label: string; ariaKey: "locale.ariaId" | "locale.ariaEn" }> = [
  { value: "id", label: "ID", ariaKey: "locale.ariaId" },
  { value: "en", label: "EN", ariaKey: "locale.ariaEn" },
];

export function LocaleToggle() {
  const { locale, setLocale } = useLocale();
  const { t } = useTranslate();
  const active = LOCALES.find((l) => l.value === locale) ?? LOCALES[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={t("locale.select")}
          className="h-7 gap-0.5 rounded-full px-1.5 font-mono text-xs font-bold text-muted-foreground transition-colors duration-200 hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 active:translate-y-px motion-reduce:transform-none"
        >
          <span>{active.label}</span>
          <ChevronDown className="size-3 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-28">
        {LOCALES.map(({ value, label, ariaKey }) => (
          <DropdownMenuItem
            key={value}
            aria-label={t(ariaKey)}
            aria-pressed={locale === value}
            onClick={() => setLocale(value)}
            className={`cursor-pointer font-mono text-xs font-medium ${
              locale === value ? "bg-muted/60 font-semibold" : ""
            }`}
          >
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
