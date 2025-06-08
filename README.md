# Image-to-Image Testing Project

This project demonstrates the use of Google's Gemini API for image-to-image generation. It takes an input image and generates a new image based on a text prompt.

## Prerequisites

- Node.js (v16 or higher)
- A Google Gemini API key

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a `.env` file in the project root and add your Gemini API key:
   ```
   Gemini_Key=your-api-key-here
   ```

3. Create an `images` directory in the project root and place your input image as `input.png` in it.

## Usage

Run the project:
```bash
npm start
```

The generated image will be saved as `gemini-native-image.png` in the `images` directory.

## Project Structure

- `src/index.ts`: Main application code
- `images/`: Directory for input and output images
- `.env`: Environment variables file (create this file and add your API key)
- `package.json`: Project dependencies and scripts
- `tsconfig.json`: TypeScript configuration

## Notes

- The current prompt is set to "Can you add a llama next to the image?"
- You can modify the prompt in `src/index.ts` to generate different variations
- Make sure your input image is in PNG format
- Never commit your `.env` file to version control 