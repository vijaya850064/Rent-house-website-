import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || (import.meta as any).env.VITE_GEMINI_API_KEY });

export async function getPropertyInsights(details: any) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this property listing and provide a 2-sentence investment and rental value insight for potential renters or buyers. Details: ${JSON.stringify(details)}. Format as plain text.`,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Insights temporary unavailable.";
  }
}
