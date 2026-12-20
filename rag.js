const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  try {
    const response = await axios.post(url, {
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    });

    const answer =
      response.data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "No response generated.";

    return answer.trim();
  } catch (err) {
    const apiMsg =
      err.response?.data?.error?.message ||
      JSON.stringify(err.response?.data) ||
      err.message;
    console.error("Gemini API error:", apiMsg);
    throw new Error(apiMsg);
  }
