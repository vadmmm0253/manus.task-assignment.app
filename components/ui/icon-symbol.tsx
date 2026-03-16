// Fallback for using MaterialIcons on Android and web.

import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { SymbolWeight, SymbolViewProps } from "expo-symbols";
import { ComponentProps } from "react";
import { OpaqueColorValue, type StyleProp, type TextStyle } from "react-native";

type IconMapping = Record<SymbolViewProps["name"], ComponentProps<typeof MaterialIcons>["name"]>;
type IconSymbolName = keyof typeof MAPPING;

const MAPPING = {
  // Navigation
  "house.fill": "home",
  "paperplane.fill": "send",
  "chevron.left.forwardslash.chevron.right": "code",
  "chevron.right": "chevron-right",
  "chevron.left": "chevron-left",
  // Calendar
  "calendar": "calendar-today",
  "calendar.badge.plus": "event",
  // Tasks
  "checklist": "checklist",
  "checkmark.circle.fill": "check-circle",
  "checkmark.circle": "radio-button-unchecked",
  "square.and.pencil": "edit",
  "trash": "delete",
  "plus": "add",
  "plus.circle.fill": "add-circle",
  // Users
  "person.2.fill": "group",
  "person.fill": "person",
  "person.crop.circle": "account-circle",
  "person.crop.circle.fill": "account-circle",
  "person.badge.plus": "person-add",
  // Shuffle / Assign
  "shuffle": "shuffle",
  "arrow.clockwise": "refresh",
  "bolt.fill": "bolt",
  // Status
  "xmark": "close",
  "xmark.circle.fill": "cancel",
  "info.circle": "info",
  "exclamationmark.triangle": "warning",
  // Settings
  "gear": "settings",
  "ellipsis": "more-horiz",
  "ellipsis.circle": "more-horiz",
  // Misc
  "magnifyingglass": "search",
  "star.fill": "star",
  "tag.fill": "label",
  "building.2.fill": "business",
} as IconMapping;

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={MAPPING[name]} style={style} />;
}
