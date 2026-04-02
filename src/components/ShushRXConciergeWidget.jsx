import React, { useMemo, useRef, useState } from "react";

const BUSINESS = {
  name: "ShushRX",
  address: "393 Totten Pond Rd. Suite 102, Waltham, MA 02451",
  phone: "(781) 779-4940",
  email: "Info@shushrx.com",
  cancellationPolicy: "48-hour cancellation policy",
};

const SERVICE_ALIASES = {
  botox: ["botox", "botx", "tox"],
  filler: ["filler", "filer", "dermal"],
  laser: ["laser", "lazer"],
  skin: ["skin", "facial", "texture", "pores", "redness", "scar", "pigment"],
  weight: ["weight", "semaglutide", "tirzepatide", "glp", "medical weight"],
  prp: ["prp", "platelet"],
  peel: ["peel", "chemical peel"],
  aquagold: ["aquagold", "aqua gold"],
  kybella: ["kybella"],
  vitamin: ["vitamin", "b12", "injection", "shots", "shot"],
};

const SERVICE_GUIDANCE = {
  botox:
    "Botox is great for softening expression lines (forehead, frown lines, crow’s feet) while keeping a natural look. Most guests notice results in about 3–7 days, with full effect around 2 weeks. Downtime is minimal.",
  filler:
    "Dermal filler is typically tailored by area (lips, cheeks, jawline, under-eyes) and your goal—subtle refinement or more volume. Mild swelling or bruising can happen for a few days.",
  laser:
    "Laser treatments can target different concerns, such as unwanted hair, pigmentation, redness, or visible vessels. The best option depends on your primary concern and skin profile.",
  skin:
    "For skin treatments, we personalize based on concerns like texture, pores, redness, scarring, or uneven pigment. A quick consult helps match the right treatment plan.",
  weight:
    "Medical weight management starts with a clinical consultation to review goals, history, and the right plan for you. We focus on safe, medically guided progress.",
  prp:
    "PRP uses your own platelet-rich plasma to support rejuvenation and healing. It’s commonly used for skin revitalization and hair support, depending on goals.",
  peel:
    "Chemical peels help improve tone, texture, and clarity. Depth and recovery vary by peel strength, so we choose one based on your skin goals and schedule.",
  aquagold:
    "Aquagold is a glow-focused microinfusion treatment often used to refine texture, improve hydration, and give skin a polished, camera-ready finish.",
  kybella:
    "Kybella is an injectable treatment used to reduce fullness under the chin over a series of sessions. Temporary swelling is common after treatment.",
  vitamin:
    "We offer injection-style wellness options, including vitamin support where appropriate. A quick intake helps us recommend what fits your goals.",
};

const PROMPT_VARIANTS = {
  name: [
    "May I have your name so our concierge team can follow up?",
    "What name should we use for your request?",
  ],
  contact: [
    "What’s the best phone or email to reach you?",
    "Where should we send your follow-up—phone or email?",
  ],
  service: [
    "Which service are you most interested in?",
    "What treatment would you like to explore?",
  ],
  timing: [
    "What timing window do you prefer (for example: weekday afternoons, Saturday morning, or after 3 pm)?",
    "What day/time window works best for you? Flexible phrasing is perfect.",
  ],
};

const DISCLAIMER =
  "Appointment requests are reviewed by our team and confirmed after follow-up. This chat does not guarantee a booked time.";

const initialBotMessage = {
  role: "assistant",
  text: "Welcome to ShushRX Concierge. I can help with treatments, downtime, and appointment requests. How may I assist you today?",
};

function normalizeText(input) {
  const replacements = [
    [/\bappt\b|\bapt\b/gi, "appointment"],
    [/\btmrw\b|\btommorow\b/gi, "tomorrow"],
    [/\bavailibility\b|\bavailble\b/gi, "availability"],
    [/\bmornin\b/gi, "morning"],
    [/\bafternon\b/gi, "afternoon"],
    [/\bbotx\b/gi, "botox"],
    [/\bfiler\b/gi, "filler"],
    [/\blazer\b/gi, "laser"],
  ];

  return replacements.reduce((acc, [pattern, replacement]) => acc.replace(pattern, replacement), input.toLowerCase()).trim();
}

function detectService(text) {
  for (const [service, aliases] of Object.entries(SERVICE_ALIASES)) {
    if (aliases.some((alias) => text.includes(alias))) return service;
  }
  return null;
}

function extractTiming(text) {
  const timingSignals = [
    /weekday(s)? afternoon(s)?/,
    /saturday morning/,
    /after\s?\d{1,2}(?::\d{2})?\s?(am|pm)?/,
    /first available/,
    /next week/,
    /tomorrow/,
    /morning|afternoon|evening/,
  ];
  return timingSignals.some((r) => r.test(text)) ? text : null;
}

function classifyIntent(text, bookingActive) {
  if (/\b(book|booking|appointment|schedule|availability|available)\b/.test(text)) return "booking";
  if (/\b(price|cost|pricing|how much)\b/.test(text)) return "pricing";
  if (/\b(downtime|recovery|heal|swelling|bruising)\b/.test(text)) return "downtime";
  if (/\b(address|location|phone|email|contact|cancel)\b/.test(text)) return "business_info";
  if (/\b(tell me more|how long|what about downtime|what is it good for)\b/.test(text)) return "follow_up";
  if (detectService(text)) return "service_question";
  return bookingActive ? "booking_followup" : "general";
}

function nextMissingField(booking) {
  if (!booking.name) return "name";
  if (!booking.contact) return "contact";
  if (!booking.service) return "service";
  if (!booking.timing) return "timing";
  return null;
}

function pickPrompt(field, promptCounts) {
  const variants = PROMPT_VARIANTS[field] || [];
  if (!variants.length) return "";
  const idx = promptCounts[field] % variants.length;
  return variants[idx];
}

export default function ShushRXConciergeWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([initialBotMessage]);
  const [activeTopic, setActiveTopic] = useState(null);
  const [booking, setBooking] = useState({ name: "", contact: "", service: "", timing: "" });
  const [bookingActive, setBookingActive] = useState(false);
  const [promptCounts, setPromptCounts] = useState({ name: 0, contact: 0, service: 0, timing: 0 });
  const [lastPromptKey, setLastPromptKey] = useState("");
  const listRef = useRef(null);

  const serviceList = useMemo(
    () =>
      [
        "Botox",
        "Dermal filler",
        "Laser treatments",
        "Skin treatments",
        "Medical weight management",
        "PRP",
        "Chemical peels",
        "Aquagold",
        "Kybella",
        "Vitamin/injection-style services",
      ].join(", "),
    []
  );

  const pushAssistant = (text) => {
    setMessages((prev) => [...prev, { role: "assistant", text }]);
    setTimeout(() => {
      if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    }, 0);
  };

  const handleBookingProgress = (normalized, detectedService) => {
    const update = { ...booking };

    if (!update.name && /^[a-z ,.'-]{2,}$/i.test(normalized) && !/\b(book|price|downtime|service|appointment)\b/.test(normalized)) {
      update.name = normalized.replace(/\b(my name is|i am|it's)\b/g, "").trim();
    }

    if (!update.contact) {
      const email = normalized.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0];
      const phone = normalized.match(/\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/)?.[0];
      update.contact = email || phone || update.contact;
    }

    if (!update.service && detectedService) update.service = detectedService;
    if (!update.timing) update.timing = extractTiming(normalized) || "";

    setBooking(update);

    const missing = nextMissingField(update);
    if (missing) {
      const prompt = pickPrompt(missing, promptCounts);
      const promptKey = `${missing}:${prompt}`;
      if (promptKey === lastPromptKey) return;

      setPromptCounts((prev) => ({ ...prev, [missing]: prev[missing] + 1 }));
      setLastPromptKey(promptKey);
      pushAssistant(prompt);
      return;
    }

    setBookingActive(false);
    setLastPromptKey("done");
    pushAssistant(
      `Perfect, ${update.name.split(" ")[0] || "thank you"}. I have your request for ${update.service} with preferred timing: "${update.timing}". ${DISCLAIMER}`
    );
  };

  const respond = (raw) => {
    const normalized = normalizeText(raw);
    const detectedService = detectService(normalized);
    const intent = classifyIntent(normalized, bookingActive);

    if (detectedService) setActiveTopic(detectedService);

    if (intent === "business_info") {
      if (normalized.includes("cancel")) return pushAssistant(`Our policy is a ${BUSINESS.cancellationPolicy}.`);
      return pushAssistant(
        `${BUSINESS.name} is located at ${BUSINESS.address}. Phone: ${BUSINESS.phone}. Email: ${BUSINESS.email}.`
      );
    }

    if (intent === "pricing") {
      pushAssistant(
        "Pricing depends on treatment area, dosage, and your goals. I can help you request a tailored quote—would you like me to start an appointment request?"
      );
      return;
    }

    if (intent === "downtime") {
      const topic = detectedService || activeTopic;
      if (topic === "botox") return pushAssistant("Botox downtime is usually minimal. Most guests return to normal activities the same day.");
      if (topic === "filler") return pushAssistant("Filler can involve mild swelling or bruising for a few days, depending on area and sensitivity.");
      if (topic === "laser") return pushAssistant("Laser recovery depends on the device and concern. Some are minimal downtime, while others involve short redness or flaking.");
      return pushAssistant("Downtime varies by treatment. If you share your target service, I can give a more precise expectation.");
    }

    if (intent === "service_question" || intent === "follow_up") {
      const topic = detectedService || activeTopic;
      if (topic && SERVICE_GUIDANCE[topic]) {
        const addOn = bookingActive ? " If you’d like, I can continue your appointment request after this." : "";
        return pushAssistant(`${SERVICE_GUIDANCE[topic]}${addOn}`);
      }
      return pushAssistant(`We currently support ${serviceList}. Which one are you considering?`);
    }

    if (intent === "booking" || intent === "booking_followup") {
      if (!bookingActive) {
        setBookingActive(true);
        pushAssistant(
          `Absolutely—I can collect your request and our team will confirm availability. ${DISCLAIMER}`
        );
      }
      return handleBookingProgress(normalized, detectedService);
    }

    pushAssistant(
      "I can help with services, downtime, pricing guidance, or appointment requests. What would you like to explore?"
    );
  };

  const onSend = () => {
    const value = input.trim();
    if (!value) return;

    setMessages((prev) => [...prev, { role: "user", text: value }]);
    setInput("");
    respond(value);
  };

  return (
    <div style={{ position: "fixed", right: 20, bottom: 20, zIndex: 9999, fontFamily: "Inter, system-ui, sans-serif" }}>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            border: "none",
            borderRadius: 999,
            background: "linear-gradient(135deg, #1f1b2e, #4d3b7a)",
            color: "#f8f4ff",
            padding: "14px 18px",
            boxShadow: "0 10px 30px rgba(20,10,40,.35)",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          ShushRX Concierge
        </button>
      )}

      {isOpen && (
        <div
          style={{
            width: 360,
            height: 560,
            background: "#120f1c",
            border: "1px solid rgba(255,255,255,.08)",
            borderRadius: 18,
            boxShadow: "0 20px 50px rgba(0,0,0,.4)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            color: "#efe9ff",
          }}
        >
          <div style={{ padding: "14px 16px", background: "linear-gradient(135deg, #2e214b, #1a1430)", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
            <div style={{ fontWeight: 700 }}>ShushRX Luxury Concierge</div>
            <div style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>{DISCLAIMER}</div>
          </div>

          <div ref={listRef} style={{ flex: 1, padding: 14, overflowY: "auto", background: "radial-gradient(circle at top, #1a1530, #120f1c 40%)" }}>
            {messages.map((m, i) => (
              <div key={`${m.role}-${i}`} style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start", marginBottom: 10 }}>
                <div
                  style={{
                    maxWidth: "82%",
                    padding: "10px 12px",
                    borderRadius: 12,
                    lineHeight: 1.35,
                    fontSize: 14,
                    background: m.role === "user" ? "#5f46a5" : "#241b3f",
                    border: "1px solid rgba(255,255,255,.09)",
                  }}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 8, padding: 12, borderTop: "1px solid rgba(255,255,255,.08)", background: "#171226" }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && onSend()}
              placeholder="Ask about services or request an appointment..."
              style={{
                flex: 1,
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,.12)",
                background: "#0f0b1a",
                color: "#f5eeff",
                padding: "10px 12px",
                outline: "none",
              }}
            />
            <button
              onClick={onSend}
              style={{
                border: "none",
                borderRadius: 10,
                background: "#7b5fd3",
                color: "white",
                fontWeight: 600,
                padding: "10px 14px",
                cursor: "pointer",
              }}
            >
              Send
            </button>
            <button
              onClick={() => setIsOpen(false)}
              style={{
                border: "1px solid rgba(255,255,255,.2)",
                borderRadius: 10,
                background: "transparent",
                color: "#d8cfff",
                padding: "10px 12px",
                cursor: "pointer",
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
