import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { createUser, loginUser } from "../database/db";

export default function Login() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isSignup, setIsSignup] = useState(false);

  // Auto login if session exists
  useEffect(() => {
    const checkLogin = async () => {
      try {
        const user = await AsyncStorage.getItem("user");

        if (user) {
          router.replace("/(tabs)/home");
        }
      } catch (e) {
        console.log("Session error:", e);
      }
    };

    checkLogin();
  }, []);

  const handleSignup = () => {
    if (!name || !phone || !password) {
      Alert.alert("Error", "Fill all fields");
      return;
    }

    try {
      createUser(name, phone, password);

      Alert.alert("Success", "Account created");

      setIsSignup(false);
    } catch {
      Alert.alert("Error", "User already exists");
    }
  };

  const handleLogin = async () => {
    if (!phone || !password) {
      Alert.alert("Error", "Enter phone and password");

      return;
    }

    const user = loginUser(phone, password);

    if (user) {
      await AsyncStorage.setItem("user", JSON.stringify(user));

      router.replace("/(tabs)/home");
    } else {
      Alert.alert("Error", "Invalid credentials");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SplitMate</Text>
      <View style={styles.card}>
        {isSignup && (
          <>
            <Text style={styles.label}>Name</Text>
            <TextInput
              placeholder="Enter your name"
              placeholderTextColor="#888"
              style={styles.input}
              value={name}
              onChangeText={setName}
            />
          </>
        )}

        <Text style={styles.label}>Phone Number</Text>
        <TextInput
          placeholder="Enter phone number"
          placeholderTextColor="#888"
          style={styles.input}
          value={phone}
          onChangeText={setPhone}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          placeholder="Enter password"
          placeholderTextColor="#888"
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity
          style={styles.button}
          onPress={isSignup ? handleSignup : handleLogin}
        >
          <Text style={styles.buttonText}>
            {isSignup ? "Create Account" : "Login"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setIsSignup(!isSignup)}>
          <Text style={styles.link}>
            {isSignup ? "Already have an account? Login" : "Create new account"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  card: {
    width: "85%",
    padding: 25,
    borderRadius: 30,
    backgroundColor: "#f5f5f5",
    elevation: 5,
  },

  title: {
    fontSize: 36,
    fontWeight: "800",
    marginBottom: 40,
    textAlign: "center",
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 6,
  },

  input: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 18,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#ddd",
  },

  button: {
    backgroundColor: "#000",
    padding: 15,
    borderRadius: 18,
    alignItems: "center",
    marginTop: 10,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },

  link: {
    marginTop: 18,
    textAlign: "center",
    color: "#000",
    fontWeight: "600",
  },
});
