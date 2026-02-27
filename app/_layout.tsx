import { Stack } from "expo-router";
import { useEffect } from "react";
import { initDatabase } from "../database/db";

export default function RootLayout() {

  useEffect(() => {
    try {
      initDatabase();
      console.log("Database initialized");
    } catch (e) {
      console.log("DB error:", e);
    }
  }, []);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}