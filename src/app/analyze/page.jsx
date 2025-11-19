"use client";

import { useEffect, useRef, useState } from "react";

// GANTI INI ke alamat backend kamu
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://192.168.0.11:8000/analyze-image";

export default function Analyze() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // LOG: URL API
  console.log("[DEBUG] Using API_URL =", API_URL);

  useEffect(() => {
    const startCamera = async () => {
      console.log("[DEBUG] Starting camera...");
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          console.error("[Camera Error] Browser tidak support getUserMedia");
          setError("Browser kamu tidak mendukung kamera.");
          return;
        }

        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });

        console.log("[DEBUG] Kamera berhasil dibuka");

        streamRef.current = mediaStream;

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        console.error("[Camera Error]", err);
        setError(
          "Gagal mengakses kamera.\n" +
            "Error: " +
            err.message +
            "\nPastikan izin kamera aktif."
        );
      }
    };

    startCamera();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        console.log("[DEBUG] Kamera dimatikan");
      }
    };
  }, []);

  const analyzeFile = async (file) => {
    console.log("[DEBUG] Mulai upload file...", file);

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      console.log("[DEBUG] Mengirim ke:", API_URL);

      const res = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      console.log("[DEBUG] Response status:", res.status);

      if (!res.ok) {
        const text = await res.text();
        console.error("[Fetch Error] Server tidak OK:", text);

        throw new Error(
          `Server error ${res.status}:\n${text || "Tidak ada response body"}`
        );
      }

      const data = await res.json();
      console.log("[DEBUG] Response JSON:", data);

      setResult(data);
    } catch (err) {
      console.error("[Fetch Error]", err);
      setError("Gagal upload ke server:\n" + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTakePhoto = () => {
    console.log("[DEBUG] Tombol 'Ambil Foto' ditekan");

    const video = videoRef.current;
    if (!video) {
      console.error("[Camera Error] videoRef tidak ditemukan");
      setError("Kamera belum siap.");
      return;
    }

    console.log("[DEBUG] Video size:", {
      width: video.videoWidth,
      height: video.videoHeight,
    });

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          console.error("[Blob Error] Gagal membuat blob dari canvas");
          setError("Gagal mengambil gambar.");
          return;
        }

        console.log("[DEBUG] Blob berhasil dibuat:", blob);

        const file = new File([blob], "snapcal-photo.jpg", {
          type: "image/jpeg",
        });

        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);

        analyzeFile(file);
      },
      "image/jpeg",
      0.9
    );
  };

  return (
    <div className=" flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-32 px-6 sm:px-16 bg-white dark:bg-black sm:items-start">
        <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left w-full">
          <h1 className="max-w-xs text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
            SnapCal
          </h1>

          <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-sm">
            Arahkan kamera ke makananmu, lalu ambil foto untuk menghitung kalori
            secara otomatis.
          </p>

          {/* View kamera */}
          <div className="mt-4 w-full max-w-xs">
            <p className="mb-2 text-xs font-medium text-zinc-500">
              Kamera (live):
            </p>
            <div className="relative aspect-video overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Tombol ambil foto */}
          <button
            type="button"
            onClick={handleTakePhoto}
            disabled={loading}
            className="mt-4 rounded-2xl border border-zinc-200 bg-black px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed dark:bg-zinc-900 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            {loading ? "Menganalisis..." : "Ambil Foto & Analisis"}
          </button>

          {/* Preview */}
          {previewUrl && (
            <div className="mt-6 w-full max-w-xs">
              <p className="mb-2 text-xs font-medium text-zinc-500">
                Foto yang dianalisis:
              </p>
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800">
                <img
                  src={previewUrl}
                  alt="Preview makanan"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          )}

          {/* PROGRESS */}
          {loading && (
            <p className="mt-4 text-xs text-blue-500">Mengirim ke server...</p>
          )}

          {/* ERROR LOG */}
          {error && (
            <div className="mt-4 text-xs text-red-500 whitespace-pre-wrap bg-red-50 p-3 rounded-xl border">
              <strong>ERROR:</strong>
              <br />
              {error}
            </div>
          )}

          {/* HASIL JSON */}
          {result && (
            <div className="mt-6 w-full max-w-md rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-left text-xs text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
              <p className="mb-2 font-semibold">Hasil analisis:</p>
              <pre className="overflow-auto whitespace-pre-wrap break-all text-[11px]">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
