import React from "react";
import { TextInput, StyleSheet } from "react-native";

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export default function NoteEditor({ value, onChange, placeholder }: Props) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      multiline
      textAlignVertical="top"
      style={styles.editor}
    />
  );
}

const styles = StyleSheet.create({
  editor: { minHeight: 160, fontSize: 15, lineHeight: 23, color: "#28332e", padding: 0 },
});
