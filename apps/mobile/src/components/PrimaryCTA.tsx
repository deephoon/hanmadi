import React from "react";
import type { PrimaryCTAProps } from "@hanmadi/design-tokens";
import { AppButton } from "./AppButton";

export function PrimaryCTA({
  label,
  onPress,
  isDisabled = false,
  testID,
}: PrimaryCTAProps) {
  return (
    <AppButton
      {...(testID !== undefined ? { testID } : {})}
      label={label}
      intent="primary"
      size="large"
      isDisabled={isDisabled}
      isLoading={false}
      onPress={onPress}
    />
  );
}
