"use client";

import axios from "axios";
import { Send, Sparkles, X } from "lucide-react";
import React, { FormEvent, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getSocket } from "@/lib/socket";

type Message = {
  _id?: string;
  bookingId: string;
  sender: "user" | "driver";
  text: string;
  createdAt: Date | string;
};

type RideChatProps = {
  currentRole: Message["sender"];
  bookingId: string;
  userName: string;
  driverName: string;
};

function RideChat({
  currentRole,
  bookingId,
  userName,
  driverName,
}: RideChatProps) {
  const otherName = currentRole === "user" ? driverName : userName;
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showAI, setShowAI] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [lastSuggestedFor, setLastSuggestedFor] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(()=>{
    messagesEndRef.current?.scrollIntoView({behavior:"smooth"})
  },[messages])

    useEffect(() => {
      if (!bookingId) return;
      async function loadMessages() {
        try {
          const { data } = await axios.post<Message[]>("/api/chat/get-all", {
            bookingId,
          });
          setMessages([...data].reverse());
          setLastSuggestedFor(data[0]?.text ?? null);
        } catch (error) {
          console.error("Unable to load ride messages", error);
        }
      }
      loadMessages();
    }, [bookingId]);

  const getAISuggestions = async (forceRefresh = false) => {
    if (aiLoading) return;

    const lastMessage = messages[messages.length - 1]?.text ?? "";

    if (!forceRefresh && showAI) {
      setShowAI(false);
      return;
    }

    if (
      !forceRefresh &&
      lastSuggestedFor === lastMessage &&
      suggestions.length > 0
    ) {
      setShowAI(true);
      return;
    }

    setAiLoading(true);
    setAiNotice(null);
    setShowAI(true);
    try {
      const { data } = await axios.post<{
        suggestions?: string[];
        fallback?: boolean;
        rateLimited?: boolean;
      }>("/api/chat/ai-suggestions", {
        role: currentRole,
        lastMessage,
      });
      const nextSuggestions = Array.isArray(data?.suggestions)
        ? data.suggestions
        : [];
      setSuggestions(nextSuggestions);
      setLastSuggestedFor(lastMessage);
      if (data?.rateLimited) {
        setAiNotice("AI rate limit reached — showing quick replies");
      } else if (data?.fallback) {
        setAiNotice("Showing quick replies");
      }
    } catch (error) {
      setSuggestions([]);
      setAiNotice("Unable to load AI suggestions right now.");
      console.error(
        "Unable to load AI chat suggestions",
        axios.isAxiosError(error) ? error.response?.data : error,
      );
    } finally {
      setAiLoading(false);
    }
  };

  const formatTime = (dateInput: Date | string) =>
    new Date(dateInput).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const messageText = text.trim();
    if (!messageText || !bookingId || sending) return;

    setSending(true);
    try {
      const { data } = await axios.post<Message>("/api/chat/send", {
        sender: currentRole,
        text: messageText,
        bookingId,
      });
      setMessages((prev) =>
        data._id && prev.some((m) => m._id === data._id) ? prev : [...prev, data],
      );
      setText("");
      const socket = getSocket();
      socket.emit("chat-message", data);
    } catch (error) {
      console.error("Unable to send ride message", error);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (!bookingId) return;
    const socket = getSocket();

    const joinRide = () => {
      socket.emit("join-ride", bookingId);
    };

    const handler = (data: Message) => {
      if (!data || String(data.bookingId) !== String(bookingId)) return;
      setMessages((prev) =>
        data._id && prev.some((m) => m._id === data._id) ? prev : [...prev, data],
      );
    };

    joinRide();
    socket.on("connect", joinRide);
    socket.on("chat-message", handler);

    return () => {
      socket.off("connect", joinRide);
      socket.off("chat-message", handler);
    };
  }, [bookingId]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-zinc-100 bg-white">
      <div className="flex shrink-0 items-center gap-3 border-b border-zinc-100 bg-white px-4 py-3">
        <div className="relative shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 text-xs font-bold text-white">
            {otherName.charAt(0).toUpperCase()}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold leading-none text-zinc-900">
            {otherName}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-emerald-500">
            Active Now
          </p>
        </div>
      </div>

      <div
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-white px-4 py-4"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100">
              <Send size={16} className="text-zinc-400" />
            </div>
            <p className="text-sm text-zinc-500">No messages yet</p>
            <p className="text-xs text-zinc-400">Start the conversation below</p>
          </div>
        ) : (
          messages.map((message, index) => {
            const isMine = message.sender === currentRole;
            return (
              <motion.div
                key={message._id ?? `${message.createdAt}-${index}`}
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className={`flex items-end gap-2 ${
                  isMine ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                    isMine
                      ? "rounded-br-sm bg-zinc-950 text-white"
                      : "rounded-bl-sm border border-zinc-100 bg-zinc-50 text-zinc-900"
                  }`}
                >
                  <p className="wrap-break-word">{message.text}</p>
                  <span
                    className={`mt-1 block text-[8px] ${
                      isMine ? "text-zinc-200" : "text-zinc-500"
                    }`}
                  >
                    {formatTime(message.createdAt)}
                  </span>
                </div>
              </motion.div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <AnimatePresence>
        {showAI && messages.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="shrink-0 overflow-hidden border-t border-zinc-100 bg-white"
          >
            <div className="px-4 pb-2 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={12} className="text-violet-500" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    {aiNotice ?? "AI Suggestions"}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Close AI suggestions"
                  onClick={() => setShowAI(false)}
                >
                  <X
                    size={14}
                    className="text-zinc-400 hover:text-zinc-600"
                  />
                </button>
              </div>

              {aiLoading ? (
                <div className="flex flex-col gap-1.5">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-8 rounded-xl bg-zinc-100 animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <div className="flex max-h-28 flex-col gap-1.5 overflow-y-auto">
                  {suggestions.map((suggestion, index) => (
                    <button
                      key={`${suggestion}-${index}`}
                      type="button"
                      onClick={() => {
                        setText(suggestion);
                        setShowAI(false);
                      }}
                      className="rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-left text-xs text-zinc-700 transition-colors hover:border-violet-200 hover:bg-violet-50"
                    >
                      {suggestion}
                    </button>
                  ))}
                  {suggestions.length === 0 && (
                    <p className="py-2 text-xs text-zinc-400">
                      No suggestions available.
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => getAISuggestions(true)}
                    className="mt-1 text-center text-[11px] font-semibold text-violet-500 transition-colors hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Refresh Suggestions
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <form
        onSubmit={sendMessage}
        className="flex shrink-0 items-center gap-2 bg-white px-4 pb-4 pt-2"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-zinc-100 py-1.5 pl-2 pr-1.5">
          {messages.length > 0 && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              disabled={aiLoading}
              onClick={() => getAISuggestions(false)}
              aria-label="Get AI suggestions"
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                showAI
                  ? "bg-violet-600 text-white"
                  : "border border-zinc-200 bg-white text-violet-500 hover:bg-violet-50"
              }`}
            >
              <Sparkles size={14} />
            </motion.button>
          )}
          <input
            value={text}
            placeholder="Message..."
            type="text"
            onChange={(event) => setText(event.target.value)}
            className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
          />
          <motion.button
            type="submit"
            whileTap={{ scale: 0.88 }}
            disabled={!text.trim() || sending}
            aria-label="Send message"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all ${
              text.trim()
                ? "bg-zinc-950 text-white hover:bg-zinc-800"
                : "cursor-not-allowed bg-transparent text-zinc-300"
            }`}
          >
            <Send size={14} />
          </motion.button>
        </div>
      </form>
    </div>
  );
}

export default RideChat;
