import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { createSocketConnection } from "../../utils/socket";
import { useSelector } from "react-redux";
import api from "../../utils/api";

const toMessage = (m) => ({
  _id: m._id,
  senderId: m.senderId?._id ?? m.senderId,
  firstName: m.senderId?.firstName ?? m.firstName,
  lastName: m.senderId?.lastName ?? m.lastName,
  photoUrl: m.senderId?.photoUrl ?? m.photoUrl,
  text: m.text,
  createdAt: m.createdAt,
});

// Merge history with live messages without duplicates.
const merge = (a, b) =>
  [...new Map([...a, ...b].map((m) => [m._id, m])).values()].sort(
    (x, y) => new Date(x.createdAt) - new Date(y.createdAt),
  );

const Conversation = ({ targetUserId }) => {
  const location = useLocation();
  const [targetUser, setTargetUser] = useState(location.state?.targetUser);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [status, setStatus] = useState("loading");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const user = useSelector((store) => store.user);
  const userId = user?._id;
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (targetUser) return;
    api
      .get(`/profile/${targetUserId}`)
      .then((res) => setTargetUser(res.data.data))
      .catch(() => {});
  }, [targetUserId]);

  const loadHistory = async () => {
    try {
      const res = await api.get("/chat/" + targetUserId);
      const history = res.data.data.messages.map(toMessage);
      setMessages((prev) => merge(history, prev));
      setStatus("ready");
    } catch (err) {
      setChatError(
        err.response?.data?.message || "Could not load this conversation.",
      );
      setStatus("error");
    }
  };

  useEffect(() => {
    if (!userId) return;
    const socket = createSocketConnection();

    // Runs on first load and after every reconnect, to pick up missed messages.
    const join = () => {
      socket.emit("joinChat", { targetUserId });
      loadHistory();
    };
    const receive = (m) => {
      const ids = [m.senderId, m.receiverId];
      if (!ids.includes(userId) || !ids.includes(targetUserId)) return;
      setMessages((prev) => merge(prev, [toMessage(m)]));
    };

    socket.on("connect", join);
    socket.on("messageReceived", receive);
    socket.on("chatError", setChatError);
    if (socket.connected) join();
    else loadHistory();

    return () => {
      socket.emit("leaveChat", { targetUserId });
      socket.off("connect", join);
      socket.off("messageReceived", receive);
      socket.off("chatError", setChatError);
    };
  }, [userId, targetUserId]);

  const retry = () => {
    setStatus("loading");
    setChatError("");
    loadHistory();
  };

  const sendMessage = () => {
    const text = newMessage.trim();
    if (!text || sending) return;
    setSending(true);
    setChatError("");
    createSocketConnection()
      .timeout(8000)
      .emit("sendMessage", { targetUserId, text }, (err, res) => {
        setSending(false);
        // The draft stays in the box unless the server confirms it.
        if (err || !res?.ok) {
          setChatError(res?.error || "Message not sent. Check your connection.");
        } else {
          setNewMessage("");
        }
      });
  };

  const formatTime = (date) =>
    new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  const getAvatar = (photoUrl, name) =>
    photoUrl ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6d28d9&color=fff`;

  return (
    <div className="max-w-3xl mx-auto px-4 pt-6 pb-6 h-[calc(100vh-58px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-[#1e1d28] mb-4">
        {targetUser && (
          <Link
            to={`/app/profile/${targetUserId}`}
            state={{ targetUser }}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity no-underline">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-[#2d2b40] flex-shrink-0">
              <img
                src={getAvatar(
                  targetUser.photoUrl,
                  `${targetUser.firstName} ${targetUser.lastName}`,
                )}
                alt={targetUser.firstName}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="font-['Outfit'] font-bold text-[15px] text-white">
                {targetUser.firstName} {targetUser.lastName}
              </h1>
              <p className="text-[11px] text-[#6b6880]">View profile</p>
            </div>
          </Link>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-4 pr-1">
        {messages.map((msg) => {
          const isMe = msg.senderId === userId;
          return (
            <div
              key={msg._id}
              className={`flex items-end gap-2 ${isMe ? "flex-row-reverse" : "flex-row"}`}>
              {/* Avatar */}
              <div className="w-7 h-7 rounded-full overflow-hidden border border-[#2d2b40] flex-shrink-0">
                <img
                  src={getAvatar(
                    msg.photoUrl,
                    `${msg.firstName} ${msg.lastName}`,
                  )}
                  alt={msg.firstName}
                  className="w-full h-full object-cover"
                />
              </div>
              {/* Bubble */}
              <div
                className={`max-w-[70%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-1`}>
                <div
                  className={`px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed ${
                    isMe ?
                      "bg-violet-700 text-white rounded-br-sm"
                    : "bg-[#1a1928] border border-[#2d2b40] text-[#e8e6f0] rounded-bl-sm"
                  }`}>
                  {msg.text}
                </div>
                <span className="text-[10px] text-[#4a4760] px-1">
                  {isMe ? "You" : msg.firstName} ·{" "}
                  {msg.createdAt ? formatTime(msg.createdAt) : ""}
                </span>
              </div>
            </div>
          );
        })}
        {status === "loading" && (
          <p role="status" className="text-[13px] text-[#8b88a3] text-center">
            Loading conversation...
          </p>
        )}
        {status === "error" && (
          <button onClick={retry} className="text-[13px] text-violet-400 bg-transparent border-none cursor-pointer">
            Try again
          </button>
        )}
        {status === "ready" && messages.length === 0 && (
          <p className="text-[13px] text-[#8b88a3] text-center">No messages yet. Say hello.</p>
        )}
        <div ref={messagesEndRef} />
      </div>

      {chatError && (
        <p role="alert" className="text-[13px] text-red-400 mt-2">
          {chatError}
        </p>
      )}

      {/* Input */}
      <div className="flex gap-2 pt-4 border-t border-[#1e1d28] mt-4">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          aria-label="Message"
          maxLength={2000}
          placeholder="Type a message..."
          className="flex-1 bg-[#13121c] border border-[#2d2b40] text-[#e8e6f0] placeholder-[#3a3850] rounded-lg px-4 py-2.5 text-[13px] focus:outline-none focus:border-violet-600 transition-colors"
        />
        <button
          onClick={sendMessage}
          disabled={sending}
          className="px-4 py-2.5 bg-violet-700 hover:bg-violet-600 text-white text-[13px] font-medium rounded-lg transition-all cursor-pointer border-none flex-shrink-0">
          {sending ? "Sending..." : "Send"}
        </button>
      </div>
    </div>
  );
};

// A key per conversation resets all state when switching chats.
const Chat = () => {
  const { targetUserId } = useParams();
  return <Conversation key={targetUserId} targetUserId={targetUserId} />;
};

export default Chat;
