import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";

export async function pickProfileImage(): Promise<string | null> {
  if (Platform.OS !== "web") {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      throw new Error("permission-denied");
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
    base64: true,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  const asset = result.assets[0];

  if (asset.base64) {
    return `data:${asset.mimeType || "image/jpeg"};base64,${asset.base64}`;
  }

  return asset.uri;
}
