"use client";

import { useState, useEffect, useRef } from "react";
import { Send, MoreVertical, Phone, Video, Smile, Plus, Mic, ChevronLeft } from "lucide-react";

interface Message {
  id: string;
  content: string;
  role: "user" | "assistant" | "model";
  createdAt: string;
  isTranslated?: boolean;
  delayedUntil?: string; // ISO string for when this message should "arrive"
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [visibleMessages, setVisibleMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Update visibility based on time
  useEffect(() => {
    const checkVisibility = () => {
      const now = new Date();

      // Filter messages that should be visible
      const visible = messages.filter(m => !m.delayedUntil || new Date(m.delayedUntil) <= now);

      // Check if any message is currently "delayed" (pending arrival)
      // We consider it "typing" if there is a message that is NOT yet visible
      const hasPending = messages.some(m => m.delayedUntil && new Date(m.delayedUntil) > now);

      setVisibleMessages(visible);
      setIsTyping(hasPending);
    };

    // Check immediately and then every second
    checkVisibility();
    const interval = setInterval(checkVisibility, 1000);
    return () => clearInterval(interval);
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load from LocalStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("chat_messages");
    if (saved) {
      try {
        setMessages(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load messages", e);
      }
    }

    const savedTranslations = localStorage.getItem("chat_translations");
    if (savedTranslations) {
      try {
        setTranslations(JSON.parse(savedTranslations));
      } catch (e) {
        console.error("Failed to load translations", e);
      }
    }
  }, []);

  // Save to LocalStorage whenever messages change
  useEffect(() => {
    localStorage.setItem("chat_messages", JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem("chat_translations", JSON.stringify(translations));
  }, [translations]);

  const sendMessage = async () => {
    if (!inputText.trim()) return;

    const tempId = Date.now().toString();
    const newMsg: Message = {
      id: tempId,
      content: inputText,
      role: "user",
      createdAt: new Date().toISOString(),
    };

    const newMessages = [...messages, newMsg];
    setMessages(newMessages);
    setInputText("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Send history/context to the stateless API
        body: JSON.stringify({
          content: newMsg.content,
          history: newMessages.slice(-10) // Send last 10 messages for context
        }),
      });

      if (res.ok) {
        const botMsg = await res.json();
        setMessages((prev) => [...prev, botMsg]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTranslateInput = async () => {
    if (!inputText.trim()) return;

    // Visual feedback
    const originalText = inputText;
    setInputText("Translating...");

    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: originalText, targetLang: 'es' }),
      });
      const data = await res.json();
      if (data.translation) {
        setInputText(data.translation);
      } else {
        setInputText(originalText);
      }
    } catch (e) {
      console.error(e);
      setInputText(originalText);
    }
  };

  const handleTranslate = async (msgId: string, text: string) => {
    if (translations[msgId]) return; // Already translated

    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (data.translation) {
        setTranslations((prev) => ({ ...prev, [msgId]: data.translation }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto bg-[#efe7dd] relative overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="bg-[#008069] text-white p-3 flex items-center justify-between shadow-sm z-10">
        <div className="flex items-center gap-3">
          <ChevronLeft className="w-6 h-6 cursor-pointer" />
          <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center overflow-hidden">
            <img
              src="https://i.pinimg.com/1200x/0c/60/07/0c6007d4a904c13d8ec42a9fd7265fde.jpg"
              alt="Lucía"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col">
            <h1 className="font-semibold text-lg leading-tight">Lucía</h1>
            <span className="text-xs opacity-80">Online</span>
          </div>
        </div>
        <div className="flex gap-4">
          <Video className="w-6 h-6" />
          <Phone className="w-6 h-6" />
          <MoreVertical className="w-6 h-6" />
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-repeat opacity-100">
        <div className="flex flex-col gap-2">
          {visibleMessages.map((msg) => {
            const isMe = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex ${isMe ? "justify-end" : "justify-start"} mb-1`}
              >
                <div
                  className={`relative max-w-[80%] p-2 rounded-lg text-sm shadow-sm ${isMe
                    ? "bg-[#d9fdd3] rounded-tr-none text-gray-900"
                    : "bg-white rounded-tl-none text-gray-900"
                    }`}
                >
                  <p className="whitespace-pre-wrap leading-snug pr-2 text-[15px]">
                    {msg.content}
                  </p>

                  {/* Translation Section */}
                  {!isMe && (
                    <div className="mt-1">
                      {translations[msg.id] ? (
                        <div className="text-xs text-gray-600 border-t border-gray-100 pt-1 italic font-medium">
                          {translations[msg.id]}
                        </div>
                      ) : (
                        <button
                          onClick={() => handleTranslate(msg.id, msg.content)}
                          className="text-[10px] text-blue-500 hover:underline font-medium mt-1"
                        >
                          Translate
                        </button>
                      )}
                    </div>
                  )}

                  <div className="text-[10px] text-gray-500 text-right mt-1 flex justify-end items-center gap-1">
                    {formatTime(msg.createdAt)}
                    {isMe && <span className="text-blue-500">✓✓</span>}
                  </div>
                </div>
              </div>
            );
          })}

          {(isLoading || isTyping) && (
            <div className="flex justify-start mb-1 animate-fade-in">
              <div className="bg-white p-3 rounded-lg rounded-tl-none shadow-sm flex items-center gap-1 h-9">
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce"></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-[#f0f2f5] p-2 flex items-center gap-2 pb-safe">
        <Plus
          className="w-6 h-6 text-[#54656f] cursor-pointer hover:text-[#008069] transition-colors"
          onClick={handleTranslateInput}
        />

        <div className="flex-1 bg-white rounded-lg flex items-center px-3 py-2 shadow-sm">
          <input
            type="text"
            className="flex-1 outline-none text-sm text-gray-900 placeholder:text-gray-500 bg-transparent"
            placeholder="Type a message..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <Smile className="w-5 h-5 text-[#8696a0] cursor-pointer hover:text-gray-600" />
        </div>

        {inputText.trim() ? (
          <button
            onClick={sendMessage}
            className="p-2 bg-[#008069] rounded-full text-white shadow-md hover:bg-[#006d59] transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        ) : (
          <Mic className="w-6 h-6 text-[#54656f]" />
        )}
      </div>
    </div>
  );
}
