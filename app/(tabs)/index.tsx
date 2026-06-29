import { CalendarScreen } from "@/components/calendar";
import { useDatabase } from "@/hooks/useDatabase";
import { ActivityIndicator, View } from "react-native";

export default function HomeScreen() {
  const shiftData = useDatabase();

  if (shiftData.loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#333" />
      </View>
    );
  }

  return <CalendarScreen shiftData={shiftData} />;
}
