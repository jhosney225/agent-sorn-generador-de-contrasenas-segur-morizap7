
```javascript
const Anthropic = require("@anthropic-ai/sdk");
const readline = require("readline");

const client = new Anthropic();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

function calculateEntropy(password) {
  const charsets = {
    lowercase: /[a-z]/,
    uppercase: /[A-Z]/,
    numbers: /[0-9]/,
    symbols: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/,
  };

  let poolSize = 0;
  if (charsets.lowercase.test(password)) poolSize += 26;
  if (charsets.uppercase.test(password)) poolSize += 26;
  if (charsets.numbers.test(password)) poolSize += 10;
  if (charsets.symbols.test(password)) poolSize += 32;

  const entropy = password.length * Math.log2(poolSize);
  return {
    entropy: entropy.toFixed(2),
    poolSize,
    length: password.length,
  };
}

function getEntropyStrength(entropy) {
  if (entropy < 30) return "Muy débil";
  if (entropy < 50) return "Débil";
  if (entropy < 60) return "Regular";
  if (entropy < 80) return "Fuerte";
  if (entropy < 120) return "Muy fuerte";
  return "Extremadamente fuerte";
}

async function generatePasswordWithAI(length, includeSymbols, includeNumbers) {
  const conversationHistory = [];

  const userMessage = `Genera una contraseña segura de ${length} caracteres que cumpla con estos requisitos:
- Incluir letras mayúsculas
- Incluir letras minúsculas
${includeNumbers ? "- Incluir números" : ""}
${includeSymbols ? "- Incluir símbolos especiales seguros" : ""}
- Que sea impredecible y aleatoria
Responde SOLO con la contraseña, sin explicaciones adicionales.`;

  conversationHistory.push({
    role: "user",
    content: userMessage,
  });

  const response = await client.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 100,
    messages: conversationHistory,
  });

  const password = response.content[0].text.trim();

  conversationHistory.push({
    role: "assistant",
    content: password,
  });

  const entropyInfo = calculateEntropy(password);
  const strength = getEntropyStrength(parseFloat(entropyInfo.entropy));

  conversationHistory.push({
    role: "user",
    content: `¿Puede explicar brevemente (en 1-2 oraciones) por qué esta contraseña es segura? Considera su longitud de ${length} caracteres, su entropia de ${entropyInfo.entropy} bits, y que incluye ${["mayúsculas", "minúsculas", includeNumbers ? "números" : null, includeSymbols ? "símbolos" : null].filter(Boolean).join(", ")}.`,
  });

  const explanationResponse = await client.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 200,
    messages: conversationHistory,
  });

  const explanation = explanationResponse.content[0].text;

  return {
    password,
    entropy: entropyInfo.entropy,
    strength,
    poolSize: entropyInfo.poolSize,
    length: entropyInfo.length,
    explanation,
  };
}

async function main() {
  console.log("\n=== Generador de Contraseñas Seguras con Medidor de Entropía ===\n");
  console.log(
    "Este programa genera contraseñas seguras usando IA y calcula su entropía.\n"
  );

  try {
    const lengthInput = await question(
      "¿Cuántos caracteres debe tener la contraseña? (default: 16): "
    );
    const length = parseInt(lengthInput) || 16;

    const symbolsInput = await question(
      "¿Incluir símbolos especiales? (s/n, default: s): "
    );
    const includeSymbols = symbolsInput.toLowerCase() !== "n";

    const numbersInput = await question(
      "¿Incluir números? (s/n, default: s): "
    );
    const includeNumbers = numbersInput.toLowerCase() !== "n";

    console.log("\nGenerando contraseña segura con IA...\n");

    const result = await generatePasswordWithAI(
      length,
      includeSymbols,
      includeNumbers
    );

    console.log("=== Contraseña Generada ===");
    console.log(`Contraseña: ${result.password}`);
    console.log("\n=== Análisis de Seguridad ===");
    console.log(`Longitud: ${result.length} caracteres`);
    console.log(`Pool de caracteres: ${result.poolSize} caracteres únicos`);
    console.log(`Entropía: ${result.entropy} bits`);
    console.log(`Fortaleza: ${result.strength}`);
    console.log("\n=== Explicación de Seguridad ===");
    console.log(result.explanation);

    // Tabla de referencia
    console.log("\n=== Tabla de Referencia de Entropía ===");
    console.log("Muy débil:               < 30 bits");
    console.log("Débil:                   30-50 bits");
    console.log("Regular:                 