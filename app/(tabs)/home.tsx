import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  addFriend,
  deleteFriend,
  getFriends,
  updateFriend,
} from "../../database/db";

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [friends, setFriends] = useState<any[]>([]);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingPhone, setEditingPhone] = useState("");

  const loadFriends = async () => {
    const storedUser = await AsyncStorage.getItem("user");

    if (!storedUser) return;

    const parsedUser = JSON.parse(storedUser);

    setUser(parsedUser);

    const data = getFriends(parsedUser.id);

    setFriends(data);
  };

  const startEdit = (friend: any) => {
    setEditingId(friend.id);

    setEditingName(friend.name);

    setEditingPhone(friend.phone);
  };

  const saveEdit = () => {
    if (!editingName || !editingPhone) return;

    updateFriend(editingId!, editingName, editingPhone);

    setEditingId(null);

    loadFriends();
  };

  const handleDelete = (id: number) => {
    deleteFriend(id);

    loadFriends();
  };

  useEffect(() => {
    const loadUser = async () => {
      const storedUser = await AsyncStorage.getItem("user");

      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);

        setUser(parsedUser);

        const data = getFriends(parsedUser.id);

        setFriends(data);
      }
    };

    loadUser();
  }, []);

  useEffect(() => {
    loadFriends();
  }, []);

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem("user");

      // navigate to login and reset stack properly
      router.replace("/");
    } catch (error) {
      console.log("Logout failed:", error);
    }
  };

  const handleAddFriend = () => {
    if (!name || !phone) return;

    addFriend(user.id, name, phone);

    setName("");

    setPhone("");

    loadFriends();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>
          Hi, {user?.name}!
        </Text>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Friends Title */}
      <Text style={styles.title}>Friends</Text>

      <TextInput
        placeholder="Friend Name"
        style={styles.input}
        value={name}
        onChangeText={setName}
        
      />

      <TextInput
        placeholder="Phone"
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        keyboardType="numeric"
      />

      <TouchableOpacity style={styles.button} onPress={handleAddFriend}>
        <Text style={styles.buttonText}>Add Friend</Text>
      </TouchableOpacity>

      <FlatList
        data={friends}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.friend}>
            {editingId === item.id ? (
              <>
                <TextInput
                  style={styles.input}
                  value={editingName}
                  onChangeText={setEditingName}
                />

                <TextInput
                  style={styles.input}
                  value={editingPhone}
                  onChangeText={setEditingPhone}
                />

                <TouchableOpacity style={styles.button} onPress={saveEdit}>
                  <Text style={styles.buttonText}>Save</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.friendName}>{item.name}</Text>

                <Text>{item.phone}</Text>

                <View
                  style={{
                    flexDirection: "row",
                    marginTop: 5,
                  }}
                >
                  <TouchableOpacity
                    style={styles.smallButton}
                    onPress={() => startEdit(item)}
                  >
                    <Text style={styles.smallButtonText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.smallButton, { backgroundColor: "red" }]}
                    onPress={() => handleDelete(item.id)}
                  >
                    <Text style={styles.smallButtonText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        )}
      />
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
    marginBottom: 10,
  },

  logoutButton: {
    alignSelf: "flex-end",
    marginTop:0,
    marginBottom: 15,
  },

  logoutText: {
    color: "#000",
    fontWeight: "700",
  },

  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    color:"#161515"
  },

  button: {
    backgroundColor: "#000",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 20,
  },

  buttonText: {
    color: "#fff",
    fontWeight: "700",
  },

  friend: {
    padding: 15,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },

  friendName: {
    fontWeight: "700",
  },

  smallButton: {
    backgroundColor: "#000",

    padding: 8,

    borderRadius: 6,

    marginRight: 10,

    marginTop: 5,
  },

  smallButtonText: {
    color: "#fff",

    fontSize: 12,
  },
    header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 10,
  },

  greeting: {
    fontSize: 24,
    fontWeight: "700",
  },

});
