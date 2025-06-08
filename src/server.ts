import express from 'express';
import multer from 'multer';
import path from 'path';
import { GoogleGenAI, Modality } from "@google/genai";
import * as dotenv from "dotenv";
import * as fs from 'fs';

// Load environment variables
dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '..', 'images');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Use different filenames for person and clothing images
    const filename = file.fieldname === 'personImage' ? 'person.png' : 'clothing.png';
    cb(null, filename);
  }
});

// File filter to accept only images
const fileFilter = (req: Express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  if (file.mimetype === 'image/jpeg' || file.mimetype === 'image/png') {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG and PNG images are allowed'));
  }
};

const upload = multer({ 
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.json());

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Handle virtual try-on generation
app.post('/generate', upload.fields([
  { name: 'personImage', maxCount: 1 },
  { name: 'clothingImage', maxCount: 1 }
]), async (req, res) => {
  try {
    if (!req.files || !('personImage' in req.files) || !('clothingImage' in req.files)) {
      return res.status(400).json({ error: "Both person and clothing images are required" });
    }

    const apiKey = process.env.Gemini_Key;
    if (!apiKey) {
      return res.status(500).json({ error: "API key not found" });
    }

    const ai = new GoogleGenAI({ apiKey });

    // Read both images
    const personImagePath = path.join(__dirname, '..', 'images', 'person.png');
    const clothingImagePath = path.join(__dirname, '..', 'images', 'clothing.png');

    const personImageData = fs.readFileSync(personImagePath);
    const clothingImageData = fs.readFileSync(clothingImagePath);

    const personBase64 = personImageData.toString('base64');
    const clothingBase64 = clothingImageData.toString('base64');

    // Enhanced prompt with specific instructions for preserving face and only changing clothing
    const prompt = `You are a professional photo editor specializing in virtual try-on applications. Your task is to perform a virtual try-on for the person in the first image, using the clothing from the second image.

STRICT INSTRUCTIONS:
1. CLOTHING APPLICATION:
   - Carefully analyze the clothing item's shape, texture, and fit
   - Apply the clothing while maintaining the person's body proportions
   - Ensure the clothing follows the natural contours of the body
   - Preserve the clothing's original color, pattern, and texture
   - Maintain realistic fabric draping and folds
   - Ensure the clothing appears naturally worn, not pasted on

2. PRESERVATION REQUIREMENTS:
   - Do NOT change the person's face, hair, skin, body, pose, hands, or background
   - Keep all body proportions exactly as they are in the original photo
   - Maintain the original lighting conditions and shadows
   - Preserve all background details and image quality
   - Keep the person's pose and position exactly as in the original

3. QUALITY STANDARDS:
   - The result should look like a professional Photoshop edit
   - The clothing should appear naturally integrated with the person
   - All edges and transitions should be seamless
   - The final image should maintain the original photo's resolution and quality
   - If the clothing cannot be realistically applied, return an error

4. TECHNICAL REQUIREMENTS:
   - Output must be a pixel-perfect match to the original photo except for the clothing
   - Do NOT generate a new person, new pose, or new background
   - Do NOT alter the lighting, shadows, or image quality
   - The only modification allowed is the clothing replacement

Reference the first image as the template. Focus on making the clothing look naturally worn by the person while keeping everything else identical to the original photo.`;

    // Prepare the content parts with both images
    const contents = [
      { text: prompt },
      {
        inlineData: {
          mimeType: "image/png",
          data: personBase64,
        },
      },
      {
        inlineData: {
          mimeType: "image/png",
          data: clothingBase64,
        },
      }
    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-preview-image-generation",
      contents: contents,
      config: {
        responseModalities: [Modality.TEXT, Modality.IMAGE],
        temperature: 0.0, // Maximum determinism for strict adherence
        topK: 1, // Most likely result
        topP: 1.0, // Allow only the most probable completions
      },
    });

    const candidate = response.candidates?.[0];
    if (!candidate?.content?.parts) {
      return res.status(500).json({ error: "No valid response from API" });
    }

    let generatedText = '';
    let generatedImage = null;

    for (const part of candidate.content.parts) {
      if (part.text) {
        generatedText = part.text;
      } else if (part.inlineData?.data) {
        generatedImage = part.inlineData.data;
        const buffer = Buffer.from(part.inlineData.data, "base64");
        const outputPath = path.join(__dirname, '..', 'images', 'virtual-try-on.png');
        fs.writeFileSync(outputPath, buffer);
      }
    }

    res.json({
      text: generatedText,
      image: generatedImage
    });

  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: "Failed to generate virtual try-on" });
  }
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size too large. Maximum size is 5MB' });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err.message === 'Only JPEG and PNG images are allowed') {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: 'Something went wrong' });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
}); 