import fs from "fs";

export const transcribeAudio = async (filePath) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured");
    }

    const { default: OpenAI } = await import("openai");

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const transcription =
      await openai.audio.transcriptions.create({
        file: fs.createReadStream(filePath),
        model: "whisper-1",
      });

    return transcription.text;
  } catch (error) {
    console.error(
      "Speech-to-Text Error:",
      error.message
    );

    if (error.message === "OPENAI_API_KEY is not configured") {
      throw new Error(
        "Paid backend STT is disabled because OPENAI_API_KEY is missing. Use browser STT mode."
      );
    }

    throw new Error("Failed to transcribe audio.");
  }
};