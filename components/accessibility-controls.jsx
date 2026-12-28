"use client";

import { useEffect, useRef, useState } from "react";

const fontScales = ["smallest", "smaller", "normal", "large", "larger"];
const storageKey = "ep-accessibility";
const changeEvent = "ep-accessibility-change";

// Shared state for the footer column and the header button: each instance
// applies changes to <html>, saves them, and tells the other to update.
function useAccessibilitySettings() {
  const [settings, setSettings] = useState({
    theme: "light",
    fontScale: "normal",
    highContrast: false,
    reduceMotion: false,
  });

  useEffect(() => {
    const load = () =>
      setSettings(normalizeSettings(getSavedAccessibilitySettings()));

    load();
    window.addEventListener(changeEvent, load);
    return () => window.removeEventListener(changeEvent, load);
  }, []);

  function update(patch) {
    const next = { ...settings, ...patch };
    const root = document.documentElement;

    root.dataset.theme = next.theme;
    root.dataset.bsTheme = next.theme;
    root.dataset.fontScale = next.fontScale;
    root.style.fontSize = `${getFontPercent(next.fontScale)}%`;
    root.dataset.contrast = next.highContrast ? "high" : "standard";
    root.dataset.motion = next.reduceMotion ? "reduced" : "standard";

    setSettings(next);
    saveAccessibilitySettings(next);
    window.dispatchEvent(new Event(changeEvent));
  }

  function changeFontScale(direction) {
    const currentIndex = fontScales.indexOf(settings.fontScale);
    const nextIndex = Math.min(
      Math.max(currentIndex + direction, 0),
      fontScales.length - 1,
    );

    update({ fontScale: fontScales[nextIndex] });
  }

  return { ...settings, update, changeFontScale };
}

// Header icon button (left of Sign in) with a dropdown of the same settings.
export function AccessibilityHeaderButton() {
  const {
    theme,
    fontScale,
    highContrast,
    reduceMotion,
    update,
    changeFontScale,
  } = useAccessibilitySettings();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function handlePointer(event) {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKey(event) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const rows = [
    [
      "Dark Mode",
      theme === "dark",
      (checked) => update({ theme: checked ? "dark" : "light" }),
    ],
    [
      "High Contrast",
      highContrast,
      (checked) => update({ highContrast: checked }),
    ],
    [
      "Reduce Motion",
      reduceMotion,
      (checked) => update({ reduceMotion: checked }),
    ],
  ];

  return (
    <div className="position-relative d-inline-flex me-3" ref={wrapperRef}>
      {/* Same 32px circle as the account avatar beside it. */}
      <button
        type="button"
        className="rounded-circle border-0 text-white d-inline-flex align-items-center justify-content-center p-0"
        style={{
          width: 32,
          height: 32,
          backgroundColor: open ? "var(--bs-primary)" : "rgba(255, 255, 255, 0.1)",
        }}
        aria-label="Accessibility settings"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="header-accessibility-panel"
        title="Accessibility"
        onClick={() => setOpen((value) => !value)}
      >
        <i className="fa-solid fa-universal-access fs-5" aria-hidden="true" />
      </button>

      {open ? (
        <div
          id="header-accessibility-panel"
          className="position-absolute end-0 mt-2 text-body-emphasis bg-body rounded-3 shadow-lg border border-secondary-subtle overflow-hidden"
          style={{ top: "100%", width: 280, zIndex: 100001 }}
          role="group"
          aria-label="Accessibility settings"
        >
          <div className="d-flex align-items-center gap-2 p-3 border-bottom border-secondary-subtle">
            <i
              className="fa-solid fa-universal-access text-primary"
              aria-hidden="true"
            />
            <span className="fw-semibold text-body-emphasis">
              Accessibility
            </span>
          </div>
          <div className="p-3">
            {rows.map(([label, checked, onChange]) => (
              <div
                className="form-check form-switch d-flex align-items-center justify-content-between ps-0 mb-3"
                key={label}
              >
                <label
                  className="form-check-label"
                  htmlFor={`header-a11y-${label}`}
                >
                  {label}
                </label>
                <input
                  className="form-check-input ms-0"
                  type="checkbox"
                  role="switch"
                  id={`header-a11y-${label}`}
                  checked={checked}
                  onChange={(event) => onChange(event.target.checked)}
                />
              </div>
            ))}
            <div className="d-flex align-items-center justify-content-between">
              <span>Font Size</span>
              <div
                className="btn-group btn-group-sm"
                role="group"
                aria-label="Font size"
              >
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  aria-label="Decrease font size"
                  onClick={() => changeFontScale(-1)}
                  disabled={fontScale === "smallest"}
                >
                  A-
                </button>
                <span
                  className="btn btn-outline-primary disabled"
                  aria-live="polite"
                >
                  {getFontLabel(fontScale)}
                </span>
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  aria-label="Increase font size"
                  onClick={() => changeFontScale(1)}
                  disabled={fontScale === "larger"}
                >
                  A+
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// Footer "Accessibility" column, laid out like the other footer link columns.
export function AccessibilityControls() {
  const {
    theme,
    fontScale,
    highContrast,
    reduceMotion,
    update,
    changeFontScale,
  } = useAccessibilitySettings();
  const setTheme = (value) => update({ theme: value });
  const setHighContrast = (value) => update({ highContrast: value });
  const setReduceMotion = (value) => update({ reduceMotion: value });

  return (
    <div className="footer-column min-w-0">
      <p className="footer-title">Accessibility</p>
      <ul className="footer-links footer-settings d-grid list-unstyled m-0">
        <li>
          <SettingToggle
            label="Dark Mode"
            checked={theme === "dark"}
            onChange={(checked) => setTheme(checked ? "dark" : "light")}
          />
        </li>
        {/* flex-wrap/ms-auto: wrap inside the narrow column instead of
            spilling into the next footer column */}
        <li className="footer-setting-row flex-wrap row-gap-1">
          <span>Font Size</span>
          <span className="footer-font-stepper ms-auto gap-1">
            <button
              type="button"
              aria-label="Decrease font size"
              onClick={() => changeFontScale(-1)}
              disabled={fontScale === "smallest"}
            >
              A-
            </button>
            <span aria-live="polite">{getFontLabel(fontScale)}</span>
            <button
              type="button"
              aria-label="Increase font size"
              onClick={() => changeFontScale(1)}
              disabled={fontScale === "larger"}
            >
              A+
            </button>
          </span>
        </li>
        <li>
          <SettingToggle
            label="High Contrast"
            checked={highContrast}
            onChange={setHighContrast}
          />
        </li>
        <li>
          <SettingToggle
            label="Reduce Motion"
            checked={reduceMotion}
            onChange={setReduceMotion}
          />
        </li>
      </ul>
    </div>
  );
}

function SettingToggle({ label, checked, onChange }) {
  return (
    <button
      className="footer-setting-row footer-setting-toggle flex-wrap row-gap-1"
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span>{label}</span>
      <span className="footer-switch ms-auto" aria-hidden="true" />
    </button>
  );
}

function normalizeSettings(saved) {
  return {
    theme: saved.theme === "dark" ? "dark" : "light",
    fontScale: fontScales.includes(saved.fontScale)
      ? saved.fontScale
      : "normal",
    highContrast: Boolean(saved.highContrast),
    reduceMotion: Boolean(saved.reduceMotion),
  };
}

function getSavedAccessibilitySettings() {
  if (typeof window === "undefined") return {};

  try {
    return JSON.parse(window.localStorage.getItem(storageKey) || "{}");
  } catch {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {}
    return {};
  }
}

function saveAccessibilitySettings(settings) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(settings));
  } catch {}
}

function getFontLabel(fontScale) {
  const labels = {
    smallest: "80%",
    smaller: "88%",
    normal: "100%",
    large: "112%",
    larger: "125%",
  };

  return labels[fontScale];
}

function getFontPercent(fontScale) {
  const percentages = {
    smallest: 80,
    smaller: 88,
    normal: 100,
    large: 112,
    larger: 125,
  };

  return percentages[fontScale] ?? 100;
}
