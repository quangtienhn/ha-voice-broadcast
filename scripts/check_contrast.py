#!/usr/bin/env python3
"""WCAG contrast checks for the Voice Broadcast card colours.

Stdlib only, so it can run in CI. Exits non-zero if any pair drops below
its threshold.
"""

from __future__ import annotations

# (label, foreground, background, minimum ratio)
PAIRS = (
    ("Stop text", "#1f1f1f", "#ff9800", 4.5),
    ("Assist text", "#1b5e20", "#c8e6c9", 4.5),
    ("Assist icon", "#2e7d32", "#c8e6c9", 3.0),
)


def _linear(channel: float) -> float:
    return channel / 12.92 if channel <= 0.03928 else ((channel + 0.055) / 1.055) ** 2.4


def luminance(hex_color: str) -> float:
    value = hex_color.lstrip("#")
    red, green, blue = (int(value[i : i + 2], 16) / 255.0 for i in (0, 2, 4))
    return 0.2126 * _linear(red) + 0.7152 * _linear(green) + 0.0722 * _linear(blue)


def contrast_ratio(foreground: str, background: str) -> float:
    light, dark = luminance(foreground), luminance(background)
    high, low = max(light, dark), min(light, dark)
    return (high + 0.05) / (low + 0.05)


def main() -> int:
    ok = True
    for label, foreground, background, minimum in PAIRS:
        ratio = contrast_ratio(foreground, background)
        passed = ratio >= minimum
        ok = ok and passed
        status = "PASS" if passed else "FAIL"
        print(
            f"{status}  {label:<12} {foreground} on {background}  "
            f"{ratio:.2f}:1  (min {minimum}:1)"
        )
    print("contrast: all pairs pass" if ok else "contrast: FAILED")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
