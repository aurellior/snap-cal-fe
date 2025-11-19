"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  const handleGoAnalyze = () => {
    router.push("/analyze");
  };

  return (
    <div className="container fit-page flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-32 px-6 sm:px-16 bg-white dark:bg-black sm:items-start">
        <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left w-full">
          <h1 className="max-w-xs text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
            SnapCal
          </h1>

          <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-sm">
            Ambil foto makananmu untuk menghitung kalori secara otomatis.
          </p>

          {/* Tombol untuk pindah ke halaman analyze */}
          <button
            type="button"
            onClick={handleGoAnalyze}
            className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-100 px-5 py-3 text-sm font-medium text-black shadow-sm transition hover:bg-zinc-200 active:scale-95 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-50"
          >
            Lihat Analyze
          </button>
        </div>
      </main>
    </div>
  );
}
