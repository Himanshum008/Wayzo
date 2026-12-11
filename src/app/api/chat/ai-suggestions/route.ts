import axios from "axios";
import { NextRequest, NextResponse } from "next/server";

const FALLBACK_SUGGESTIONS: Record<"DRIVER" | "USER", string[]> = {
    DRIVER: [
        "I am on my way to your pickup location.",
        "I have arrived at the pickup point.",
        "Running about 5 minutes behind due to traffic.",
        "Could you please share your exact landmark?",
        "Please take your time, I am waiting nearby.",
        "Thank you, see you shortly!",
    ],
    USER: [
        "Okay, thank you for the update!",
        "I am waiting near the main entrance.",
        "How many minutes away are you?",
        "Got it, I will be right out.",
        "Could you call me when you arrive?",
        "Thanks, see you soon!",
    ],
};

function normalizeRole(role: unknown): "DRIVER" | "USER" {
    return String(role ?? "").toUpperCase() === "DRIVER" ? "DRIVER" : "USER";
}

function parseSuggestions(rawText: unknown): string[] {
    if (typeof rawText !== "string") return [];

    const cleaned = rawText
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

    try {
        const parsed = JSON.parse(cleaned) as { suggestions?: unknown };
        if (!Array.isArray(parsed?.suggestions)) return [];

        return parsed.suggestions
            .filter((item): item is string => typeof item === "string")
            .map((item) => item.trim())
            .filter(Boolean)
            .slice(0, 6);
    } catch {
        return [];
    }
}

export async function POST(req: NextRequest) {
    let fallbackRole: "DRIVER" | "USER" = "USER";

    try {
        const { lastMessage, role } = await req.json();
        fallbackRole = normalizeRole(role);

        const geminiUrl = process.env.GEMINI_API_URL;
        if (!geminiUrl) {
            return NextResponse.json(
                {
                    suggestions: FALLBACK_SUGGESTIONS[fallbackRole],
                    fallback: true,
                    message: "GEMINI_API_URL is not configured",
                },
                { status: 200 },
            );
        }

        const prompt = `You are an AI reply suggestion system for a vehicle booking chat app.
Generate short, smart, human-like quick reply suggestions based on:
- ROLE (DRIVER or USER)
- RECENT_MESSAGE

Rules:
- Return exactly 6 suggestions
- Keep replies short (3-12 words)
- Match the conversation context and tone
- Driver replies should sound professional and helpful
- User replies should sound natural and realistic
- Avoid repetition
- Return ONLY valid JSON 

Output format:
{
  "suggestions": [
    "Reply 1",
    "Reply 2",
    "Reply 3",
    "Reply 4",
    "Reply 5",
    "Reply 6"
  ]
}

Input:
ROLE: ${role}
RECENT_MESSAGE: ${lastMessage}`;

        const response = await axios.post(geminiUrl, {
            contents: [
                {
                    parts: [{ text: prompt }],
                },
            ],
            generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.7,
            },
        });

        const rawText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        const suggestions = parseSuggestions(rawText);

        if (suggestions.length === 0) {
            return NextResponse.json(
                {
                    suggestions: FALLBACK_SUGGESTIONS[fallbackRole],
                    fallback: true,
                },
                { status: 200 },
            );
        }

        return NextResponse.json({ suggestions, fallback: false }, { status: 200 });
    } catch (error) {
        if (axios.isAxiosError(error)) {
            const status = error.response?.status;
            console.error(
                "Gemini AI suggestion request failed:",
                status,
                error.response?.data ?? error.message,
            );

            if (status === 429 || (status !== undefined && status >= 500)) {
                return NextResponse.json(
                    {
                        suggestions: FALLBACK_SUGGESTIONS[fallbackRole],
                        fallback: true,
                        rateLimited: status === 429,
                    },
                    { status: 200 },
                );
            }
        } else {
            console.error("get ai suggestion error:", error);
        }

        return NextResponse.json(
            { message: "Unable to generate AI suggestions right now." },
            { status: 500 },
        );
    }
}
