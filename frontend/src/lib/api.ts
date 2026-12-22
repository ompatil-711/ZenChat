import axios from "axios";
import { resolveBackendUrls } from "../../config/backend-urls.mjs";

// Free hosts put idle services to sleep and take 15-30 seconds to wake; a shorter limit fails the first visit.
const api = axios.create({ timeout: 60000 });
const backendUrls = resolveBackendUrls({
  userUrl: process.env.NEXT_PUBLIC_USER_BACKEND_URL,
  chatUrl: process.env.NEXT_PUBLIC_CHAT_BACKEND_URL,
  production: process.env.NODE_ENV !== "development",
});
export const user_service = backendUrls.user;
export const chat_service = backendUrls.chat;
// Wake both services as soon as the site opens, so they are ready by the time someone signs in.
export function wakeBackends() {
  for (const url of [user_service, chat_service]) void fetch(url + "/", { mode: "no-cors", cache: "no-store" }).catch(() => {});
}
export function errorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    if (error.code === "ECONNABORTED") return "The server took too long to respond. Please try again.";
    return error.response?.data?.message || "Cannot reach the server. Check that the backend is running.";
  }
  return "Something went wrong. Please try again.";
}
export default api;

