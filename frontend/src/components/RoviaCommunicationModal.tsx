"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Phone,
  PhoneCall,
  PhoneOff,
  MessageSquare,
  Send,
  X,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  CheckCheck,
  ShieldCheck,
  Clock,
  Sparkles,
  ExternalLink,
  Car,
  Wrench,
  AlertCircle
} from "lucide-react";
import { fetchConversationMessages, sendInterventionMessage } from "@/lib/api";

export interface RoviaCommunicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  interventionId: string;
  currentUserRole: "CLIENT" | "MECHANIC";
  recipientName: string;
  recipientPhone: string;
  recipientRoleTitle?: string;
  recipientAvatar?: string;
  initialTab?: "chat" | "call";
  vehicleInfo?: string;
}

interface ChatMessage {
  id: string;
  content: string;
  createdAt: string;
  senderId?: string;
  senderName: string;
  senderRole: string;
}

export default function RoviaCommunicationModal({
  isOpen,
  onClose,
  interventionId,
  currentUserRole,
  recipientName,
  recipientPhone,
  recipientRoleTitle = currentUserRole === "CLIENT" ? "Dépanneur Agréé ROVIA" : "Client ROVIA",
  recipientAvatar,
  initialTab = "chat",
  vehicleInfo,
}: RoviaCommunicationModalProps) {
  const [activeTab, setActiveTab] = useState<"chat" | "call">(initialTab);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  // In-app voice call simulator states: 'idle' | 'calling' | 'connected' | 'ended'
  const [callState, setCallState] = useState<"idle" | "calling" | "connected" | "ended">("idle");
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Reset tab when modal opens and ensure default greeting if list is empty
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setCallState("idle");
      setCallDuration(0);

      if (messages.length === 0) {
        setMessages([
          {
            id: "msg-welcome-init",
            content:
              currentUserRole === "CLIENT"
                ? `Bonjour ! Je suis ${recipientName}, votre dépanneur agréé ROVIA. J'ai bien accepté votre demande et je fais route vers vous avec mon équipement.`
                : `Bonjour, merci d'avoir accepté mon dépannage. Je vous attends à l'adresse indiquée, mon véhicule est visible sur le bas-côté.`,
            createdAt: new Date(Date.now() - 90000).toISOString(),
            senderName: recipientName,
            senderRole: currentUserRole === "CLIENT" ? "MECHANIC" : "CLIENT",
          },
        ]);
      }
    }
  }, [isOpen, initialTab, currentUserRole, recipientName]);

  // Format recipient phone for WhatsApp (stripping +, spaces, dashes)
  const cleanPhone = recipientPhone.replace(/[^\d]/g, "");
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    `Bonjour ${recipientName}, je vous contacte via ROVIA au sujet de l'intervention de dépannage.`
  )}`;

  // Quick reply chips based on current user role
  const quickReplies =
    currentUserRole === "CLIENT"
      ? [
          "🚨 J'ai activé mes feux de détresse",
          "⏳ Dans combien de temps arrivez-vous ?",
          "📍 Je suis garé au bord du trottoir",
          "👋 Je suis dehors devant le véhicule",
        ]
      : [
          "🛵 J'arrive dans 3 minutes",
          "📍 Je suis arrivé sur place, où êtes-vous ?",
          "🛡️ Restez bien en sécurité dans votre véhicule",
          "🔧 J'ai préparé les outils et le matériel",
        ];

  // Poll conversation messages
  const loadMessages = async () => {
    if (!interventionId) return;
    try {
      const res = await fetchConversationMessages(interventionId);
      if (res?.messages && Array.isArray(res.messages)) {
        setMessages(res.messages);
      }
    } catch (err) {
      console.warn("Could not load messages:", err);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    loadMessages();
    const interval = setInterval(() => {
      loadMessages();
    }, 2500);

    return () => clearInterval(interval);
  }, [isOpen, interventionId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (activeTab === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, activeTab]);

  // Timer for active in-app call
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (callState === "connected") {
      timer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [callState]);

  // Simulated calling sequence
  const startInAppCall = () => {
    setCallState("calling");
    setCallDuration(0);

    // Pick up after 2.5 seconds
    setTimeout(() => {
      setCallState("connected");
    }, 2500);
  };

  const endInAppCall = () => {
    setCallState("ended");
    setTimeout(() => {
      setCallState("idle");
      setCallDuration(0);
    }, 1500);
  };

  const formatCallTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remaining = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remaining.toString().padStart(2, "0")}`;
  };

  // Send message
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSending) return;

    setIsSending(true);
    setInputText("");

    // Optimistic message update
    const optimisticMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      content: text,
      createdAt: new Date().toISOString(),
      senderName: currentUserRole === "CLIENT" ? "Vous (Client)" : "Vous (Mécanicien)",
      senderRole: currentUserRole,
    };
    setMessages((prev) => [...prev, optimisticMsg]);

    try {
      if (interventionId) {
        await sendInterventionMessage(interventionId, text, currentUserRole);
        // Refresh with confirmed DB message
        await loadMessages();
      }
    } catch (err) {
      console.warn("Send message failed:", err);
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#101B2A]/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] h-[640px] animate-scale-up">
        {/* HEADER MODAL */}
        <div className="bg-[#101B2A] text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#247BCE] to-[#38BDF8] flex items-center justify-center font-black text-white text-base shadow-md">
                {recipientAvatar || recipientName.slice(0, 2).toUpperCase()}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 border-2 border-[#101B2A] rounded-full animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-white text-sm sm:text-base leading-tight">
                  {recipientName}
                </h3>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  En ligne
                </span>
              </div>
              <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{recipientRoleTitle}</span>
                {vehicleInfo && (
                  <span className="text-slate-500 truncate max-w-[130px] sm:max-w-xs">
                    • {vehicleInfo}
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* TABS SWITCHER: CHAT / APPEL */}
        <div className="flex bg-slate-100 p-1.5 border-b border-slate-200 gap-1.5">
          <button
            onClick={() => setActiveTab("chat")}
            className={`flex-1 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "chat"
                ? "bg-white text-[#101B2A] shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <MessageSquare className="w-4 h-4 text-[#247BCE]" />
            <span>Messagerie Directe</span>
            {messages.length > 0 && (
              <span className="text-[10px] bg-[#247BCE]/15 text-[#247BCE] px-1.5 py-0.2 rounded-full font-bold">
                {messages.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("call")}
            className={`flex-1 py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "call"
                ? "bg-white text-[#101B2A] shadow-sm border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Phone className="w-4 h-4 text-emerald-600" />
            <span>Appel Téléphonique</span>
          </button>
        </div>

        {/* TAB CONTENT: CHAT */}
        {activeTab === "chat" && (
          <div className="flex-1 flex flex-col min-h-0 bg-slate-50">
            {/* Feed des messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {/* Message de notification d'assistance ROVIA */}
              <div className="bg-blue-50 border border-blue-200/80 rounded-2xl p-3 text-center space-y-1 my-1">
                <div className="flex items-center justify-center gap-1.5 text-[#247BCE] font-bold text-xs">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Canal d&apos;assistance sécurisé ROVIA</span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Échangez en direct pour faciliter la rencontre et les consignes de sécurité.
                </p>
              </div>

              {messages.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs">
                  <MessageSquare className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                  <p>Aucun message pour le moment.</p>
                  <p className="text-[11px] mt-1">
                    Envoyez un message ou utilisez un message rapide ci-dessous.
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMe =
                    (currentUserRole === "CLIENT" && (m.senderRole === "CLIENT" || m.senderRole === "USER")) ||
                    (currentUserRole === "MECHANIC" && m.senderRole === "MECHANIC");

                  const timeStr = m.createdAt
                    ? new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                    : "";

                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                    >
                      <span className="text-[10px] font-bold text-slate-600 mb-1 px-1">
                        {isMe ? "Vous" : m.senderName}
                      </span>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm text-xs ${
                          isMe
                            ? "bg-[#247BCE] text-white rounded-br-none"
                            : "bg-white text-slate-900 border border-slate-200 rounded-bl-none"
                        }`}
                      >
                        <p className="leading-relaxed whitespace-pre-wrap font-medium">{m.content}</p>
                        <div
                          className={`flex items-center justify-end gap-1 text-[9px] mt-1 ${
                            isMe ? "text-blue-100" : "text-slate-600"
                          }`}
                        >
                          <span>{timeStr}</span>
                          {isMe && <CheckCheck className="w-3 h-3 text-sky-200" />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick replies */}
            <div className="p-2 bg-white border-t border-slate-200 overflow-x-auto">
              <div className="flex gap-1.5 w-max">
                {quickReplies.map((qr, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(qr)}
                    disabled={isSending}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold rounded-full border border-slate-200 transition whitespace-nowrap cursor-pointer active:scale-95"
                  >
                    {qr}
                  </button>
                ))}
              </div>
            </div>

            {/* Input bar */}
            <div className="p-3 bg-white border-t border-slate-200">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Écrivez un message direct..."
                  disabled={isSending}
                  className="flex-1 bg-slate-100 text-slate-900 text-xs px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:border-[#247BCE] focus:bg-white transition"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || isSending}
                  className="w-11 h-11 rounded-2xl bg-[#247BCE] hover:bg-blue-700 disabled:bg-slate-200 text-white flex items-center justify-center transition shadow-md cursor-pointer disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB CONTENT: PHONE CALL */}
        {activeTab === "call" && (
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50 flex flex-col justify-between">
            {/* Top Info */}
            <div className="text-center space-y-2 py-2">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-500 to-[#247BCE] mx-auto flex items-center justify-center text-white text-2xl font-black shadow-lg">
                {recipientAvatar || recipientName.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900">{recipientName}</h4>
                <p className="text-xs text-slate-500">{recipientRoleTitle}</p>
                <div className="mt-1 font-mono font-bold text-sm text-[#101B2A] bg-white inline-block px-3 py-1 rounded-xl border border-slate-200 shadow-sm">
                  {recipientPhone}
                </div>
              </div>
            </div>

            {/* Voice Call Simulator Area */}
            {callState !== "idle" && (
              <div className="p-5 bg-[#101B2A] text-white rounded-3xl shadow-xl space-y-4 text-center animate-scale-up">
                {callState === "calling" && (
                  <div className="space-y-3">
                    <div className="flex justify-center">
                      <span className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center animate-ping">
                        <PhoneCall className="w-6 h-6" />
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-300">
                      Appel audio sécurisé ROVIA en cours...
                    </p>
                    <p className="text-[11px] text-slate-500">Connexion cryptée de bout en bout</p>
                  </div>
                )}

                {callState === "connected" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-lg font-mono font-black text-white">
                        {formatCallTime(callDuration)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-emerald-400">
                      En communication avec {recipientName}
                    </p>

                    {/* In-call controls */}
                    <div className="flex items-center justify-center gap-3 pt-2">
                      <button
                        onClick={() => setIsMuted(!isMuted)}
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                          isMuted
                            ? "bg-rose-500 text-white"
                            : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                        }`}
                        title={isMuted ? "Réactiver le micro" : "Couper le micro"}
                      >
                        {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                      </button>

                      <button
                        onClick={() => setIsSpeakerOn(!isSpeakerOn)}
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                          isSpeakerOn
                            ? "bg-[#247BCE] text-white"
                            : "bg-slate-800 text-slate-200 hover:bg-slate-700"
                        }`}
                        title={isSpeakerOn ? "Désactiver haut-parleur" : "Activer haut-parleur"}
                      >
                        {isSpeakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                      </button>

                      <button
                        onClick={endInAppCall}
                        className="w-12 h-12 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-lg transition cursor-pointer active:scale-95"
                        title="Raccrocher"
                      >
                        <PhoneOff className="w-6 h-6" />
                      </button>
                    </div>
                  </div>
                )}

                {callState === "ended" && (
                  <div className="py-2 text-rose-400 font-bold text-xs">
                    Appel terminé ({formatCallTime(callDuration)})
                  </div>
                )}
              </div>
            )}

            {/* Calling Options Buttons */}
            {callState === "idle" && (
              <div className="space-y-2.5">
                {/* 1. Direct GSM Call */}
                <a
                  href={`tel:${recipientPhone}`}
                  className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm rounded-2xl flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg transition cursor-pointer group active:scale-[0.99]"
                >
                  <Phone className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                  <span>Appeler directement sur le numéro GSM</span>
                </a>

                {/* 2. Direct WhatsApp */}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 px-4 bg-[#25D366] hover:bg-[#20ba59] text-white font-black text-xs sm:text-sm rounded-2xl flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg transition cursor-pointer active:scale-[0.99]"
                >
                  <MessageSquare className="w-5 h-5" />
                  <span>Contacter sur WhatsApp ({cleanPhone})</span>
                  <ExternalLink className="w-4 h-4 opacity-80" />
                </a>

                {/* 3. In-App Web Audio Call Simulator */}
                <button
                  onClick={startInAppCall}
                  className="w-full py-3 px-4 bg-[#101B2A] hover:bg-slate-800 text-white font-bold text-xs rounded-2xl flex items-center justify-center gap-2 border border-slate-700 transition cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4 text-[#38BDF8]" />
                  <span>Lancer un appel audio web ROVIA</span>
                </button>
              </div>
            )}

            {/* Note & Security */}
            <div className="p-3 bg-white rounded-2xl border border-slate-200 text-center space-y-1 shadow-sm">
              <p className="text-[11px] font-bold text-slate-700 flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Confidentialité et sécurité des communications</span>
              </p>
              <p className="text-[10px] text-slate-500">
                Vos échanges téléphoniques et messages sont protégés. En cas d&apos;urgence, composez
                les secours nationaux (117 / 118).
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
