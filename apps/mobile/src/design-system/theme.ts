import type { DesignTokens, TypographyTokens } from "@hanmadi/design-tokens";

const spacing = {
  none: 0 as const,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

const radius = {
  none: 0 as const,
  sm: 4,
  md: 8,
  lg: 12,
  full: 9999,
};

const typography: TypographyTokens = {
  displayTempo: {
    fontFamily: "System",
    fontSize: 72,
    fontWeight: "700",
    letterSpacing: -1.5,
    lineHeight: 80,
  },
  headingLarge: {
    fontFamily: "System",
    fontSize: 32,
    fontWeight: "700",
    letterSpacing: -0.5,
    lineHeight: 40,
  },
  headingMedium: {
    fontFamily: "System",
    fontSize: 24,
    fontWeight: "600",
    letterSpacing: -0.3,
    lineHeight: 32,
  },
  title: {
    fontFamily: "System",
    fontSize: 18,
    fontWeight: "600",
    letterSpacing: -0.2,
    lineHeight: 24,
  },
  bodyStrong: {
    fontFamily: "System",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: -0.1,
    lineHeight: 24,
  },
  body: {
    fontFamily: "System",
    fontSize: 16,
    fontWeight: "400",
    letterSpacing: -0.1,
    lineHeight: 24,
  },
  label: {
    fontFamily: "System",
    fontSize: 14,
    fontWeight: "500",
    letterSpacing: 0,
    lineHeight: 20,
  },
  caption: {
    fontFamily: "System",
    fontSize: 12,
    fontWeight: "400",
    letterSpacing: 0,
    lineHeight: 16,
  },
  countVoice: {
    fontFamily: "System",
    fontSize: 48,
    fontWeight: "800",
    letterSpacing: -1,
    lineHeight: 56,
  },
  numeric: {
    fontFamily: "System",
    fontSize: 16,
    fontWeight: "500",
    letterSpacing: 0.5, // Tabular numerals usually benefit from slight tracking
    lineHeight: 24,
  },
};

const motion = {
  duration: {
    instant: 0,
    fast: 150,
    normal: 250,
    slow: 350,
  },
  easing: {
    standard: "cubic-bezier(0.4, 0.0, 0.2, 1)",
    enter: "cubic-bezier(0.0, 0.0, 0.2, 1)",
    exit: "cubic-bezier(0.4, 0.0, 1, 1)",
  },
  reducedMotionDuration: 0,
};

const iconSize = {
  sm: 16,
  md: 24,
  lg: 32,
};

const touchTarget = {
  minimum: 44,
  comfortable: 48,
};

const zIndex = {
  base: 0,
  sticky: 100,
  overlay: 200,
  modal: 300,
  toast: 400,
};

export const lightTheme: DesignTokens = {
  colors: {
    background: {
      canvas: "#F9FAFB",
      surface: "#FFFFFF",
      elevated: "#FFFFFF",
      inverse: "#111827",
    },
    content: {
      primary: "#111827",
      secondary: "#4B5563",
      inverse: "#F9FAFB",
      disabled: "#9CA3AF",
    },
    action: {
      primary: "#111827",
      primaryPressed: "#374151",
      secondary: "#E5E7EB",
      secondaryPressed: "#D1D5DB",
      disabled: "#F3F4F6",
    },
    border: {
      subtle: "#F3F4F6",
      strong: "#E5E7EB",
      focus: "#111827",
    },
    status: {
      info: "#3B82F6",
      success: "#10B981",
      warning: "#F59E0B",
      error: "#EF4444",
    },
    accentBeat: "#3B82F6",
    overlay: "rgba(0, 0, 0, 0.4)",
  },
  typography,
  spacing,
  radius,
  shadow: {
    none: {
      color: "#000000",
      opacity: 0,
      radius: 0,
      offsetX: 0,
      offsetY: 0,
      elevation: 0,
    },
    surface: {
      color: "#000000",
      opacity: 0.05,
      radius: 4,
      offsetX: 0,
      offsetY: 2,
      elevation: 2,
    },
    overlay: {
      color: "#000000",
      opacity: 0.1,
      radius: 16,
      offsetX: 0,
      offsetY: 8,
      elevation: 8,
    },
  },
  motion,
  iconSize,
  touchTarget,
  zIndex,
};

export const darkTheme: DesignTokens = {
  ...lightTheme,
  colors: {
    background: {
      canvas: "#0F172A",
      surface: "#1E293B",
      elevated: "#334155",
      inverse: "#F8FAFC",
    },
    content: {
      primary: "#F8FAFC",
      secondary: "#94A3B8",
      inverse: "#0F172A",
      disabled: "#475569",
    },
    action: {
      primary: "#F8FAFC",
      primaryPressed: "#E2E8F0",
      secondary: "#334155",
      secondaryPressed: "#475569",
      disabled: "#1E293B",
    },
    border: {
      subtle: "#1E293B",
      strong: "#334155",
      focus: "#F8FAFC",
    },
    status: {
      info: "#3B82F6",
      success: "#10B981",
      warning: "#F59E0B",
      error: "#EF4444",
    },
    accentBeat: "#60A5FA",
    overlay: "rgba(0, 0, 0, 0.6)",
  },
  shadow: {
    ...lightTheme.shadow,
    surface: {
      ...lightTheme.shadow.surface,
      color: "#000000",
      opacity: 0.3,
    },
    overlay: {
      ...lightTheme.shadow.overlay,
      color: "#000000",
      opacity: 0.5,
    },
  },
};
