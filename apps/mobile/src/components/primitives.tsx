import type { PropsWithChildren } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type ScreenScaffoldProps = PropsWithChildren<{
  readonly title: string;
  readonly description?: string;
}>;

export function ScreenScaffold({
  title,
  description,
  children,
}: ScreenScaffoldProps) {
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {description ? <Text>{description}</Text> : null}
      <View style={styles.content}>{children}</View>
    </ScrollView>
  );
}

type ActionButtonProps = {
  readonly label: string;
  readonly onPress: () => void;
  readonly isDisabled?: boolean;
  readonly accessibilityHint?: string;
};

export function ActionButton({
  label,
  onPress,
  isDisabled = false,
  accessibilityHint,
}: ActionButtonProps) {
  return (
    <Pressable
      accessibilityHint={accessibilityHint}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      style={styles.action}
    >
      <Text>{label}</Text>
    </Pressable>
  );
}

type StateMessageProps = {
  readonly message: string;
  readonly status?: "info" | "success" | "warning" | "error";
};

export function StateMessage({ message, status = "info" }: StateMessageProps) {
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole={status === "error" ? "alert" : "text"}
    >
      <Text>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  action: {
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  content: {
    gap: 12,
  },
  screen: {
    gap: 16,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
  },
});
