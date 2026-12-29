import { io } from "socket.io-client";
import { BASE_URL } from "./constants";
import { refreshSession } from "./api";

let socket = null;

export const createSocketConnection = () => {
  if (socket) return socket;

  const instance = io(BASE_URL, {
    path: "/socket.io",
    withCredentials: true,
  });

  // The server checks the access cookie on every (re)connect; refresh once if it expired.
  let retried = false;
  instance.on("connect", () => (retried = false));
  instance.on("connect_error", async (err) => {
    if (err.message !== "unauthorized" || retried) return;
    retried = true;
    try {
      await refreshSession();
      if (socket === instance) instance.connect();
    } catch {
      // Session is over; the next API call signs the user out.
    }
  });

  socket = instance;
  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};
