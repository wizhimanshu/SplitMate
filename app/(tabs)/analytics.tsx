import AsyncStorage from "@react-native-async-storage/async-storage";
import * as MediaLibrary from "expo-media-library";

import React, { useCallback, useRef, useState } from "react";

import {
  Alert,
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import Checkbox from "expo-checkbox";

import { BarChart, PieChart } from "react-native-chart-kit";

import { getExpenses, getFriendSplitAnalytics } from "../../database/db";

import { useFocusEffect } from "expo-router";

import ViewShot from "react-native-view-shot";

const screenWidth = Dimensions.get("window").width;

export default function Analytics() {
  const chartRef = useRef<ViewShot | null>(null);

  const [expenses, setExpenses] = useState<any[]>([]);
  const [friendSplits, setFriendSplits] = useState<any[]>([]);
  const [selectedFriends, setSelectedFriends] = useState<any>({});
  const [total, setTotal] = useState(0);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        const storedUser = await AsyncStorage.getItem("user");

        if (!storedUser) return;

        const user = JSON.parse(storedUser);

        // Load expenses
        const expenseData = getExpenses(user.id);

        setExpenses(expenseData);

        const sum = expenseData.reduce(
          (acc: number, item: any) => acc + Number(item.amount),
          0,
        );

        setTotal(sum);

        // Load friend splits
        const splitData = getFriendSplitAnalytics(user.id);

        setFriendSplits(splitData);

        // auto select all friends
        const initialSelection: any = {};

        splitData.forEach((f: any) => {
          initialSelection[f.friendId] = true;
        });

        setSelectedFriends(initialSelection);
      };

      loadData();
    }, []),
  );

  const toggleFriend = (id: number) => {
    setSelectedFriends((prev: any) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Bar chart data
  const chartData = {
    labels: expenses.map((e) =>
      new Date(e.date).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
      }),
    ),

    datasets: [
      {
        data: expenses.map((e) => Number(e.amount)),
      },
    ],
  };

  // Pie chart data
  const pieData = friendSplits
    .filter((f) => selectedFriends[f.friendId])
    .map((f, index) => ({
      name: f.name,
      amount: Number(Number(f.total).toFixed(2)),

      color: ["#FF6384", "#36A2EB", "#FFCE56", "#4BC0C0", "#9966FF"][index % 5],

      legendFontColor: "#000",
      legendFontSize: 14,
    }));

  // Download graph
  const downloadGraph = async () => {
    try {
      const permission = await MediaLibrary.requestPermissionsAsync();

      if (!permission.granted) {
        Alert.alert("Permission required");
        return;
      }

      const uri = await chartRef.current?.capture();

      if (!uri) return;

      await MediaLibrary.saveToLibraryAsync(uri);

      Alert.alert("Saved to gallery");
    } catch {
      Alert.alert("Save failed");
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Analytics</Text>

      <Text style={styles.total}>Total Spent: ₹{total}</Text>

      <View style={styles.chartCard}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingRight: 20 }}
        >
          <ViewShot ref={chartRef}>
            <BarChart
              data={chartData}
              width={Math.max(screenWidth - 40, expenses.length * 90)}
              height={400}
              fromZero
              showValuesOnTopOfBars
              chartConfig={{
                backgroundGradientFrom: "#f8fafc",
                backgroundGradientTo: "#f8fafc",
                decimalPlaces: 0,
                color: () => "#007AFF",
                labelColor: () => "#000",
              }}
              style={{
                borderRadius: 16,
              }}
              verticalLabelRotation={35}
            />
          </ViewShot>
        </ScrollView>
      </View>

      <TouchableOpacity style={styles.downloadButton} onPress={downloadGraph}>
        <Text style={styles.downloadText}>Download Graph</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Friend Split Analytics</Text>

      {/* Friend Filters */}

      {friendSplits.map((f: any) => (
        <View key={f.friendId} style={styles.friendRow}>
          <Checkbox
            value={selectedFriends[f.friendId]}
            onValueChange={() => toggleFriend(f.friendId)}
          />

          <Text style={styles.friendName}>
            {f.name} — ₹{Number(f.total).toFixed(2)}
          </Text>
        </View>
      ))}

      {/* Pie Chart */}

      {pieData.length > 0 && (
        <PieChart
          data={pieData}
          width={screenWidth}
          height={220}
          accessor={"amount"}
          backgroundColor={"transparent"}
          chartConfig={{
            color: () => "#000",
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#fff",
  },

  title: {
    fontSize: 28,
    marginTop: 20,
    fontWeight: "800",
  },

  total: {
    fontSize: 18,
    fontWeight: "700",
    marginVertical: 10,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginTop: 20,
  },

  friendRow: {
    marginTop: 5,
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 5,
  },

  friendName: {
    marginLeft: 10,
    fontSize: 16,
  },

  downloadButton: {
    backgroundColor: "#007AFF",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginVertical: 15,
  },

  downloadText: {
    color: "#fff",
    fontWeight: "700",
  },
  chartCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 20,
    padding: 10,
    marginTop: 10,

    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
});
