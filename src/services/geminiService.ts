/**
 * Frontend Gemini Service
 * Calls the Vercel Serverless Function at /api/gemini
 */

export async function generateGeminiContent(prompt: string): Promise<string> {
  try {
    const response = await fetch('/api/gemini', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.text;
  } catch (error) {
    console.error('Error calling Gemini API:', error);
    throw error;
  }
}
