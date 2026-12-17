"use client";

import "./globals.css";

import { useEffect } from "react";

import { themeScript } from "@/features/theme/theme";

/**
 * The last resort: shown when the frame of the site itself broke, so it
 * brings its own document and leans on nothing else from the site.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="pt" suppressHydrationWarning>
      <head>
        {/* This page brings its own document, so it sets the theme itself. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">
        <title>Plura está indisponível</title>
        <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-4 py-10 text-center">
          <p className="font-heading text-2xl font-extrabold tracking-tight">Plura</p>
          <h1 className="mt-6 font-heading text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
            A Plura está indisponível neste momento
          </h1>
          <p className="mt-2 text-pretty text-muted-foreground">
            Houve uma falha ao abrir o site. O problema é nosso: tente outra vez daqui a pouco.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className="inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/80 focus-visible:ring-3 focus-visible:ring-ring/50"
              onClick={() => {
                retry();
              }}
            >
              Tentar outra vez
            </button>
            {/* A full page load on purpose: the router may be what broke. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
            <a
              href="/"
              className="inline-flex h-11 items-center rounded-lg border bg-background px-4 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Ir para o início
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
