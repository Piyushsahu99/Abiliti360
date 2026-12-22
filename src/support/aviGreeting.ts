export function greeting(hi: boolean) {
  return hi
    ? "नमस्ते, मैं अवि हूँ, आपका एबिलिटी थ्री सिक्स्टी सहायक। नौकरी, छात्रवृत्ति, उपकरण या यात्रा के बारे में पूछें। जैसे, मुझे व्हीलचेयर कैसे मिलेगी?"
    : "Hi, I’m Avi, your Abiliti360 guide. Ask about jobs, scholarships, equipment or travel. Try asking, how can I get a wheelchair?";
}
export function isGreeting(text: string) {
  return /^(?:(?:hi|hello|hey|namaste|हाय|हेलो|हैलो|नमस्ते)(?:[ ,]+(?:avi|अवि))?|who are you|what can you do|आप कौन हैं|आप क्या कर सकते हैं)[.!?। ]*$/iu.test(
    text.trim(),
  );
}
