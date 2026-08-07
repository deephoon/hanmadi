export type ColorTokenValue = string;
export type DimensionTokenValue = number;

export type ColorTokens = {
  readonly background: {
    readonly canvas: ColorTokenValue;
    readonly surface: ColorTokenValue;
    readonly elevated: ColorTokenValue;
    readonly inverse: ColorTokenValue;
  };
  readonly content: {
    readonly primary: ColorTokenValue;
    readonly secondary: ColorTokenValue;
    readonly inverse: ColorTokenValue;
    readonly disabled: ColorTokenValue;
  };
  readonly action: {
    readonly primary: ColorTokenValue;
    readonly primaryPressed: ColorTokenValue;
    readonly secondary: ColorTokenValue;
    readonly secondaryPressed: ColorTokenValue;
    readonly disabled: ColorTokenValue;
  };
  readonly border: {
    readonly subtle: ColorTokenValue;
    readonly strong: ColorTokenValue;
    readonly focus: ColorTokenValue;
  };
  readonly status: {
    readonly info: ColorTokenValue;
    readonly success: ColorTokenValue;
    readonly warning: ColorTokenValue;
    readonly error: ColorTokenValue;
  };
  readonly accentBeat: ColorTokenValue;
  readonly overlay: ColorTokenValue;
};

export type TypographyStyleToken = {
  readonly fontFamily: string;
  readonly fontSize: DimensionTokenValue;
  readonly fontWeight:
    | "normal"
    | "bold"
    | "100"
    | "200"
    | "300"
    | "400"
    | "500"
    | "600"
    | "700"
    | "800"
    | "900";
  readonly letterSpacing: DimensionTokenValue;
  readonly lineHeight: DimensionTokenValue;
};

export type TypographyTokens = {
  readonly displayTempo: TypographyStyleToken;
  readonly headingLarge: TypographyStyleToken;
  readonly headingMedium: TypographyStyleToken;
  readonly title: TypographyStyleToken;
  readonly body: TypographyStyleToken;
  readonly bodyStrong: TypographyStyleToken;
  readonly label: TypographyStyleToken;
  readonly caption: TypographyStyleToken;
  readonly countVoice: TypographyStyleToken;
  readonly numeric: TypographyStyleToken;
};

export type SpacingTokens = {
  readonly none: 0;
  readonly xs: DimensionTokenValue;
  readonly sm: DimensionTokenValue;
  readonly md: DimensionTokenValue;
  readonly lg: DimensionTokenValue;
  readonly xl: DimensionTokenValue;
  readonly xxl: DimensionTokenValue;
};

export type RadiusTokens = {
  readonly none: 0;
  readonly sm: DimensionTokenValue;
  readonly md: DimensionTokenValue;
  readonly lg: DimensionTokenValue;
  readonly full: DimensionTokenValue;
};

export type ShadowToken = {
  readonly color: ColorTokenValue;
  readonly opacity: number;
  readonly radius: DimensionTokenValue;
  readonly offsetX: DimensionTokenValue;
  readonly offsetY: DimensionTokenValue;
  readonly elevation: DimensionTokenValue;
};

export type ShadowTokens = {
  readonly none: ShadowToken;
  readonly surface: ShadowToken;
  readonly overlay: ShadowToken;
};

export type MotionTokens = {
  readonly duration: {
    readonly instant: DimensionTokenValue;
    readonly fast: DimensionTokenValue;
    readonly normal: DimensionTokenValue;
    readonly slow: DimensionTokenValue;
  };
  readonly easing: {
    readonly standard: string;
    readonly enter: string;
    readonly exit: string;
  };
  readonly reducedMotionDuration: DimensionTokenValue;
};

export type IconSizeTokens = {
  readonly sm: DimensionTokenValue;
  readonly md: DimensionTokenValue;
  readonly lg: DimensionTokenValue;
};

export type TouchTargetTokens = {
  readonly minimum: DimensionTokenValue;
  readonly comfortable: DimensionTokenValue;
};

export type ZIndexTokens = {
  readonly base: number;
  readonly sticky: number;
  readonly overlay: number;
  readonly modal: number;
  readonly toast: number;
};

export type DesignTokens = {
  readonly colors: ColorTokens;
  readonly typography: TypographyTokens;
  readonly spacing: SpacingTokens;
  readonly radius: RadiusTokens;
  readonly shadow: ShadowTokens;
  readonly motion: MotionTokens;
  readonly iconSize: IconSizeTokens;
  readonly touchTarget: TouchTargetTokens;
  readonly zIndex: ZIndexTokens;
};
