"use client";

import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import vhCheck from "vh-check";

QuickResponseLayout.propTypes = {
  children: PropTypes.node.isRequired,
};

export default function QuickResponseLayout({ children }) {
  const containerRef = useRef(null);

  const vhCheckInstance = useRef(null);
  const baselineHeightRef = useRef(0);
  const lastHeightRef = useRef(0);
  const isKeyboardVisibleRef = useRef(false);
  const orientationChangingRef = useRef(false);

  // --- Utils ---

  const getViewportHeight = () => {
    if (typeof window === "undefined") return 0;

    if (window.visualViewport) {
      return window.visualViewport.height;
    }

    return window.innerHeight;
  };

  const setCssHeights = (height, keyboardOpen) => {
    const root = document.documentElement;

    // Tinggi app utama
    root.style.setProperty("--app-height", `${height}px`);
    lastHeightRef.current = height;
    isKeyboardVisibleRef.current = keyboardOpen;

    // Juga expose 1vh real (buat styling lain jika perlu)
    const vhUnit = height / 100;
    root.style.setProperty("--vh", `${vhUnit}px`);
  };

  const scrollToTop = () => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: 0,
        behavior: "auto",
      });
    }

    window.scrollTo({
      top: 0,
      behavior: "auto",
    });
  };

  const updateFromViewport = (options = { fromResize: false }) => {
    const currentHeight = getViewportHeight();
    if (!currentHeight) return;

    const baseline = baselineHeightRef.current || currentHeight;

    // Threshold: 15% dari baseline atau 150px (ambil yang besar)
    const threshold = Math.max(baseline * 0.15, 150);
    const diff = baseline - currentHeight;

    if (diff >= threshold) {
      // Kemungkinan besar keyboard muncul
      isKeyboardVisibleRef.current = true;
      setCssHeights(currentHeight, true);
      scrollToTop();
    } else {
      // Keyboard tertutup / address bar berubah
      isKeyboardVisibleRef.current = false;

      // Baseline pakai tinggi maksimum yang pernah dilihat (handle address bar hide)
      const newBaseline = Math.max(baseline, currentHeight);
      baselineHeightRef.current = newBaseline;

      setCssHeights(newBaseline, false);
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    // --- Initial setup ---
    const initialHeight = getViewportHeight() || window.innerHeight || 0;
    baselineHeightRef.current = initialHeight;
    lastHeightRef.current = initialHeight;
    setCssHeights(initialHeight, false);

    // Setup vh-check buat kompatibilitas global (kalau sudah dipakai di CSS lain)
    vhCheckInstance.current = vhCheck({
      cssVarName: "--vh",
      updateOnResize: true,
      updateOnOrientationChange: true,
      onUpdate: (vh) => {
        if (!isKeyboardVisibleRef.current) {
          const vhHeight = vh * 100;
          // Jangan ubah kalau selisihnya terlalu besar (kemungkinan keyboard)
          if (Math.abs(vhHeight - lastHeightRef.current) < 100) {
            baselineHeightRef.current = vhHeight;
            setCssHeights(vhHeight, false);
          }
        }
      },
    });

    // --- Handlers ---

    const handleResize = () => {
      if (orientationChangingRef.current) return;
      updateFromViewport({ fromResize: true });
    };

    const handleOrientationChange = () => {
      orientationChangingRef.current = true;
      isKeyboardVisibleRef.current = false;

      // Tunggu orientasi stabil
      setTimeout(() => {
        const height = getViewportHeight() || window.innerHeight || 0;
        baselineHeightRef.current = height;
        setCssHeights(height, false);
        orientationChangingRef.current = false;

        if (vhCheckInstance.current) {
          vhCheckInstance.current.recompute();
        }
      }, 300);
    };

    const handleViewportResize = () => {
      updateFromViewport({ fromResize: true });
    };

    const handleViewportScroll = () => {
      // Kalau keyboard kelihatan, jangan biarin window "lari" ke bawah
      if (isKeyboardVisibleRef.current) {
        scrollToTop();
      }
    };

    const handleFocusIn = () => {
      // Delay dikit biar keyboard benar-benar muncul
      setTimeout(() => {
        updateFromViewport({ fromResize: false });
      }, 200);
    };

    const handleFocusOut = () => {
      // Kalau setelah blur tidak ada input aktif, kemungkinan keyboard tertutup
      setTimeout(() => {
        const activeElement = document.activeElement;
        const isInputType =
          activeElement &&
          (activeElement.tagName === "INPUT" ||
            activeElement.tagName === "TEXTAREA" ||
            activeElement.getAttribute("contenteditable") === "true");

        if (!isInputType) {
          const height = getViewportHeight();
          baselineHeightRef.current = Math.max(
            baselineHeightRef.current,
            height
          );
          setCssHeights(baselineHeightRef.current, false);
        }
      }, 150);
    };

    const handleDocumentClickCapture = (e) => {
      if (!isKeyboardVisibleRef.current) return;

      const target = e.target;
      const isInputType =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.getAttribute("contenteditable") === "true";

      if (isInputType) return;

      const interactiveParent =
        target.tagName === "BUTTON" ||
        target.tagName === "A" ||
        target.closest("button") ||
        target.closest("a");

      // Kalau bukan element interaktif, kita prevent biar nggak ada click "aneh"
      if (!interactiveParent) {
        e.preventDefault();
      }
    };

    // --- Add listeners ---

    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleOrientationChange);

    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("focusout", handleFocusOut);
    document.addEventListener("click", handleDocumentClickCapture, true);
    document.addEventListener("touchend", handleDocumentClickCapture, true);

    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", handleViewportResize);
      window.visualViewport.addEventListener("scroll", handleViewportScroll);
    }

    // --- Cleanup ---
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleOrientationChange);

      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("focusout", handleFocusOut);
      document.removeEventListener("click", handleDocumentClickCapture, true);
      document.removeEventListener(
        "touchend",
        handleDocumentClickCapture,
        true
      );

      if (window.visualViewport) {
        window.visualViewport.removeEventListener(
          "resize",
          handleViewportResize
        );
        window.visualViewport.removeEventListener(
          "scroll",
          handleViewportScroll
        );
      }

      if (vhCheckInstance.current && vhCheckInstance.current.destroy) {
        vhCheckInstance.current.destroy();
      }
    };
  }, []);

  const containerStyle = {
    height: "var(--app-height, 100vh)",
    maxHeight: "var(--app-height, 100vh)",
    overflow: "auto",
    position: "relative",
    width: "100%",
  };

  return (
    <div className="mobile-layout" style={containerStyle} ref={containerRef}>
      {children}
    </div>
  );
}
