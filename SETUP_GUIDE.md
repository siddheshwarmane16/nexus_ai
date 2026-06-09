# Chat Application Setup Guide

## Overview
This is an improved AI chat application built with React and Tailwind CSS. It integrates with Google's OpenRouter API for AI-powered responses.

## ✅ Completed Improvements

1. **Removed Full Page Scrollbar** - Only message area scrolls
2. **Separated Messages** - User messages on RIGHT (blue), AI messages on LEFT (dark)
3. **Connected OpenRouter API** - Real AI responses using Google's OpenRouter gpt-3.5-turbo model
4. **Functional Send Button** - Click or press Enter to send messages
5. **Loading State** - Animated dots show when AI is generating response
6. **Proper Chat Scrolling** - Auto-scrolls to latest messages
7. **ChatGPT-like Layout** - Modern, clean interface
8. **React useState** - Uses state management for messages
9. **Modern Dark UI** - Beautiful dark theme with gradient accents

## 🔧 Setup Instructions

### Step 1: Get Your OpenRouter API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy your API key

### Step 2: Configure Environment Variable

1. Open the `.env` file in the frontend directory
2. Replace `your_openrouter_api_key_here` with your actual API key:
   ```
   VITE_OPENROUTER_API_KEY=your_actual_api_key_here
   ```
3. Save the file

### Step 3: Restart Development Server

If the dev server is running, you'll need to restart it:

```bash
# Stop the server (Ctrl+C)
# Then start it again
npm run dev
```

## 🚀 How to Use

1. Type your message in the input field
2. Click "Send" or press Enter
3. Wait for the AI response (you'll see animated dots)
4. Continue chatting!

## 📁 Project Structure

```
frontend/
├── src/
│   ├── api/
│   │   └── gemini.js          # OpenRouter API integration
│   ├── App.jsx                # Main chat component
│   ├── index.css              # Global styles (no full-page scroll)
│   └── main.jsx               # Entry point
├── .env                       # Your OpenRouter API key (gitignored)
├── .env.example               # Template for .env
└── vite.config.js            # Vite configuration
```

## 🔒 Security Note

- **NEVER commit your `.env` file** - It's already in .gitignore
- Always use `.env.example` as template
- Keep your API key private

## 🐛 Troubleshooting

### Button is disabled when typing
- This is intentional - the button only enables when you have text

### "Failed to get response" error
- Check that your API key is correctly set in `.env`
- Make sure you're connected to the internet
- Verify the API key has permission to use OpenRouter API

### Messages not scrolling properly
- The app should auto-scroll to new messages
- Try refreshing the page if it doesn't work

## 📚 API Documentation

The app uses:
- **Model**: OpenRouter gpt-3.5-turbo (fast and efficient)
- **API**: Google Generative AI REST API
- **Documentation**: https://ai.google.dev/tutorials/python_quickstart

## 🎨 Customization

You can customize:
- Message colors in `App.jsx` (Tailwind classes)
- API model in `src/api/gemini.js` (change model name)
- System prompts by modifying the `callGeminiAPI` function

## 📝 Notes

- Initial messages are hardcoded as examples
- All messages are stored in React state (not persisted)
- Chat resets on page refresh
- Loading indicator shows 3 animated dots

Enjoy your AI chat application! 🎉


