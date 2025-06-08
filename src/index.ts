import { GoogleGenAI, Modality } from "@google/genai";
import * as fs from "node:fs";
import * as path from "node:path";
import * as dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

async function main() {
  // Check if API key is provided
  const apiKey = process.env.Gemini_Key;
  if (!apiKey) {
    console.error("Please set the Gemini_Key in your .env file");
    process.exit(1);
  }

  const ai = new GoogleGenAI({ apiKey });

  // Create images directory if it doesn't exist
  const imagesDir = path.join(__dirname, "..", "images");
  if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir);
  }

  // Load the image from the local file system
  const imagePath = path.join(imagesDir, "input.png");
  if (!fs.existsSync(imagePath)) {
    console.error(`Input image not found at ${imagePath}`);
    console.log("Please place your input image as 'input.png' in the images directory");
    process.exit(1);
  }

  const imageData = fs.readFileSync(imagePath);
  const base64Image = imageData.toString("base64");

  // Prepare the content parts
  const contents = [
    { text: "Can you add a llama next to the image?" },
    {
      inlineData: {
        mimeType: "image/png",
        data: base64Image,
      },
    },
  ];

  try {
    // Set responseModalities to include "Image" so the model can generate an image
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-preview-image-generation",
      contents: contents,
      config: {
        responseModalities: [Modality.TEXT, Modality.IMAGE],
      },
    });

    const candidate = response.candidates?.[0];
    if (!candidate?.content?.parts) {
      console.error("No valid response received from the API");
      return;
    }

    for (const part of candidate.content.parts) {
      // Based on the part type, either show the text or save the image
      if (part.text) {
        console.log(part.text);
      } else if (part.inlineData?.data) {
        const imageData = part.inlineData.data;
        const buffer = Buffer.from(imageData, "base64");
        const outputPath = path.join(imagesDir, "gemini-native-image.png");
        fs.writeFileSync(outputPath, buffer);
        console.log(`Image saved as ${outputPath}`);
      }
    }
  } catch (error) {
    console.error("Error generating image:", error);
  }
}

main().catch(console.error); 