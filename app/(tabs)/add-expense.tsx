import AsyncStorage from "@react-native-async-storage/async-storage";
import Checkbox from "expo-checkbox";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Linking,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { addExpense, addSplit, getFriends } from "../../database/db";

export default function AddExpense() {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");

  const [user, setUser] = useState<any>(null);

  // COMBINED LIST (admin + friends)
  const [members, setMembers] = useState<any[]>([]);

  const [selectedMembers, setSelectedMembers] = useState<
    Record<number, boolean>
  >({});

  const [percentages, setPercentages] = useState<Record<number, number>>({});

  const [splitResult, setSplitResult] = useState<any[]>([]);

  const [mode, setMode] = useState<"equal" | "manual">("equal");

  // LOAD USER + FRIENDS
  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        const storedUser = await AsyncStorage.getItem("user");

        if (!storedUser) return;

        const parsedUser = JSON.parse(storedUser);

        setUser(parsedUser);

        const friends = getFriends(parsedUser.id);

        // ADMIN ENTRY
        const admin = {
          id: 0,
          name: parsedUser.name,
          phone: parsedUser.phone,
          isAdmin: true,
        };

        setMembers([admin, ...friends]);
      };

      loadData();
    }, []),
  );

  // SELECT MEMBER
  const toggleMember = (id: number) => {
    setSelectedMembers((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // MANUAL %
  const handlePercentageChange = (id: number, value: string) => {
    const percent = Number(value) || 0;

    setPercentages((prev) => ({
      ...prev,
      [id]: percent,
    }));
  };

  // WHATSAPP
  const sendWhatsApp = (
    phone: string,
    name: string,
    amount: number,
    title: string,
  ) => {
    const now = new Date();

    const msg = `SplitMate Expense

Title: ${title}
Amount: ₹${amount.toFixed(2)}

Date: ${now.toLocaleDateString()}
Time: ${now.toLocaleTimeString()}

Hi ${name}, your split is ₹${amount.toFixed(2)}.`;

    const url = `whatsapp://send?phone=91${phone}&text=${encodeURIComponent(msg)}`;

    Linking.openURL(url);
  };

  // UPI
  const sendUPI = (
    phone: string,
    name: string,
    amount: number,
    title: string,
  ) => {
    const upiId = `${phone}@upi`;

    const url = `upi://pay?pa=${upiId}&pn=${name}&am=${amount}&tn=${title}`;

    Linking.openURL(url);
  };

  // SPLIT LOGIC
  const handleSplit = () => {
    if (!title || !amount) {
      Alert.alert("Enter title and amount");

      return;
    }

    const totalAmount = Number(amount);

    const selected = members.filter((m) => selectedMembers[m.id]);

    if (selected.length === 0) {
      Alert.alert("Select members");

      return;
    }

    // SAVE EXPENSE
    const expense = addExpense(
      user.id,
      title,
      totalAmount,
      new Date().toISOString(),
    );

    const expenseId = expense.lastInsertRowId;

    const results: any[] = [];

    // EQUAL SPLIT
    if (mode === "equal") {
      const splitAmount = totalAmount / selected.length;

      selected.forEach((member) => {
        if (!member.isAdmin) {
          addSplit(expenseId, member.id, splitAmount);
        }

        results.push({
          name: member.name,
          phone: member.phone,
          amount: splitAmount,
        });
      });
    }

    // MANUAL SPLIT
    else {
      let totalPercent = 0;

      selected.forEach((member) => {
        totalPercent += percentages[member.id] || 0;
      });

      if (totalPercent !== 100) {
        Alert.alert(`Total must be 100%. Current: ${totalPercent}`);

        return;
      }

      selected.forEach((member) => {
        const percent = percentages[member.id] || 0;

        const splitAmount = (totalAmount * percent) / 100;

        if (!member.isAdmin) {
          addSplit(expenseId, member.id, splitAmount);
        }

        results.push({
          name: member.name,
          phone: member.phone,
          amount: splitAmount,
        });
      });
    }

    setSplitResult(results);

    Alert.alert("Split successful");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Add Expense</Text>

      <TextInput
        placeholder="Expense title"
        style={styles.input}
        value={title}
        onChangeText={setTitle}
      />

      <TextInput
        placeholder="Amount"
        style={styles.input}
        value={amount}
        onChangeText={setAmount}
        keyboardType="numeric"
      />

      {/* MODE SWITCH */}
      <View style={styles.modeContainer}>
        <TouchableOpacity
          style={[styles.modeButton, mode === "equal" && styles.activeMode]}
          onPress={() => setMode("equal")}
        >
          <Text>Equal</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeButton, mode === "manual" && styles.activeMode]}
          onPress={() => setMode("manual")}
        >
          <Text>Manual %</Text>
        </TouchableOpacity>
      </View>

      {/* MEMBERS LIST */}
      <FlatList
        data={members}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.friendRow}>
            <Checkbox
              value={selectedMembers[item.id] || false}
              onValueChange={() => toggleMember(item.id)}
            />

            <Text style={styles.friendName}>{item.name}</Text>

            {mode === "manual" && selectedMembers[item.id] && (
              <TextInput
                style={styles.percentInput}
                placeholder="%"
                keyboardType="numeric"
                value={
                  percentages[item.id] ? percentages[item.id].toString() : ""
                }
                onChangeText={(value) => handlePercentageChange(item.id, value)}
              />
            )}
          </View>
        )}
      />

      {/* SPLIT BUTTON */}
      <TouchableOpacity style={styles.button} onPress={handleSplit}>
        <Text style={styles.buttonText}>Split Expense</Text>
      </TouchableOpacity>

      {/* RESULT */}
      {splitResult.map((item, index) => (
        <View key={index} style={styles.resultRow}>
          <Text>
            {item.name}
            {" — ₹"}
            {item.amount.toFixed(2)}
          </Text>

          <View style={{ flexDirection: "row" }}>
            <TouchableOpacity
              style={styles.smallButton}
              onPress={() =>
                sendWhatsApp(item.phone, item.name, item.amount, title)
              }
            >
              <Text style={styles.smallButtonText}>WhatsApp</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.smallButton}
              onPress={() => sendUPI(item.phone, item.name, item.amount, title)}
            >
              <Text style={styles.smallButtonText}>Pay</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#fff",
  },

  title: {
    marginTop: 20,
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 20,
  },

  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    color: "#161515",
  },

  modeContainer: {
    flexDirection: "row",
    marginBottom: 15,
  },

  modeButton: {
    padding: 10,
    borderWidth: 1,
    borderColor: "#000",
    borderRadius: 10,
    marginRight: 10,
  },

  activeMode: {
    backgroundColor: "#ddd",
  },

  friendRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },

  friendName: {
    marginLeft: 10,
    flex: 1,
  },

  percentInput: {
    width: 60,
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 5,
    borderRadius: 5,
  },

  button: {
    backgroundColor: "#000",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 20,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "700",
  },

  resultRow: {
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  smallButton: {
    backgroundColor: "#000",
    padding: 8,
    borderRadius: 8,
    marginLeft: 5,
  },

  smallButtonText: {
    color: "#fff",
    fontSize: 12,
  },
});
