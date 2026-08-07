import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  SafeAreaView,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import type { BottomSheetProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function BottomSheet({
  isOpen,
  title,
  accessibilityLabel,
  content,
  onDismiss,
  testID,
}: BottomSheetProps<React.ReactNode>) {
  const theme = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        overlay: {
          flex: 1,
          backgroundColor: theme.colors.overlay,
          justifyContent: "flex-end",
        },
        sheet: {
          backgroundColor: theme.colors.background.surface,
          borderTopLeftRadius: theme.radius.lg,
          borderTopRightRadius: theme.radius.lg,
          padding: theme.spacing.md,
          maxHeight: "80%",
        },
        header: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: theme.spacing.md,
        },
        title: {
          ...theme.typography.headingMedium,
          color: theme.colors.content.primary,
        },
        closeButton: {
          padding: theme.spacing.xs,
          minHeight: theme.touchTarget.minimum,
          minWidth: theme.touchTarget.minimum,
          alignItems: "center",
          justifyContent: "center",
        },
      }),
    [theme],
  );

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onRequestClose={onDismiss}
      testID={testID}
      accessibilityLabel={accessibilityLabel || title}
    >
      <TouchableWithoutFeedback onPress={onDismiss}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <SafeAreaView style={styles.sheet}>
              <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={onDismiss}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                >
                  <Feather
                    name="x"
                    size={theme.iconSize.md}
                    color={theme.colors.content.primary}
                  />
                </TouchableOpacity>
              </View>
              {content}
            </SafeAreaView>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
