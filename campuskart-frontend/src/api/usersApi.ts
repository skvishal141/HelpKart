import { apiClient } from "./client";

export async function updatePhoneVisibility(isPhoneVisible: boolean): Promise<string> {
  const { data } = await apiClient.patch<string>("/api/users/privacy", { isPhoneVisible });
  return data;
}
