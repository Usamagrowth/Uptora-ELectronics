/**
 * AI Enrichment Service
 * Generates product descriptions, SEO content, and specifications using AI
 * Provider-agnostic - configured via environment variables
 */

const AI_PROVIDER = process.env.AI_PROVIDER || "openai"; // openai, anthropic, etc.
const AI_API_KEY = process.env.AI_API_KEY;
const AI_MODEL = process.env.AI_MODEL || "gpt-3.5-turbo";

/**
 * Check if AI is configured
 * @returns {boolean}
 */
export function isAIConfigured() {
  return !!(AI_PROVIDER && AI_API_KEY);
}

/**
 * Generate product title
 * @param {Object} product - Product data
 * @returns {Promise<string>} Generated title
 */
export async function generateProductTitle(product) {
  if (!isAIConfigured()) {
    return generateFallbackTitle(product);
  }

  const prompt = buildTitlePrompt(product);
  
  try {
    const response = await callAI(prompt);
    return response.trim();
  } catch (error) {
    console.error("AI title generation failed:", error);
    return generateFallbackTitle(product);
  }
}

/**
 * Generate short description
 * @param {Object} product - Product data
 * @returns {Promise<string>} Generated short description
 */
export async function generateShortDescription(product) {
  if (!isAIConfigured()) {
    return generateFallbackShortDescription(product);
  }

  const prompt = buildShortDescriptionPrompt(product);
  
  try {
    const response = await callAI(prompt);
    return response.trim();
  } catch (error) {
    console.error("AI short description generation failed:", error);
    return generateFallbackShortDescription(product);
  }
}

/**
 * Generate full description
 * @param {Object} product - Product data
 * @returns {Promise<string>} Generated full description
 */
export async function generateFullDescription(product) {
  if (!isAIConfigured()) {
    return generateFallbackFullDescription(product);
  }

  const prompt = buildFullDescriptionPrompt(product);
  
  try {
    const response = await callAI(prompt);
    return response.trim();
  } catch (error) {
    console.error("AI full description generation failed:", error);
    return generateFallbackFullDescription(product);
  }
}

/**
 * Generate selling points
 * @param {Object} product - Product data
 * @returns {Promise<Array<string>>} Generated selling points
 */
export async function generateSellingPoints(product) {
  if (!isAIConfigured()) {
    return generateFallbackSellingPoints(product);
  }

  const prompt = buildSellingPointsPrompt(product);
  
  try {
    const response = await callAI(prompt);
    // Parse response as array
    return parseArrayResponse(response);
  } catch (error) {
    console.error("AI selling points generation failed:", error);
    return generateFallbackSellingPoints(product);
  }
}

/**
 * Generate SEO title
 * @param {Object} product - Product data
 * @returns {Promise<string>} Generated SEO title
 */
export async function generateSEOTitle(product) {
  if (!isAIConfigured()) {
    return generateFallbackSEOTitle(product);
  }

  const prompt = buildSEOTitlePrompt(product);
  
  try {
    const response = await callAI(prompt);
    return response.trim();
  } catch (error) {
    console.error("AI SEO title generation failed:", error);
    return generateFallbackSEOTitle(product);
  }
}

/**
 * Generate meta description
 * @param {Object} product - Product data
 * @returns {Promise<string>} Generated meta description
 */
export async function generateMetaDescription(product) {
  if (!isAIConfigured()) {
    return generateFallbackMetaDescription(product);
  }

  const prompt = buildMetaDescriptionPrompt(product);
  
  try {
    const response = await callAI(prompt);
    return response.trim();
  } catch (error) {
    console.error("AI meta description generation failed:", error);
    return generateFallbackMetaDescription(product);
  }
}

/**
 * Generate suggested keywords
 * @param {Object} product - Product data
 * @returns {Promise<Array<string>>} Generated keywords
 */
export async function generateKeywords(product) {
  if (!isAIConfigured()) {
    return generateFallbackKeywords(product);
  }

  const prompt = buildKeywordsPrompt(product);
  
  try {
    const response = await callAI(prompt);
    return parseArrayResponse(response);
  } catch (error) {
    console.error("AI keywords generation failed:", error);
    return generateFallbackKeywords(product);
  }
}

/**
 * Generate image alt text
 * @param {Object} product - Product data
 * @returns {Promise<string>} Generated alt text
 */
export async function generateImageAltText(product) {
  if (!isAIConfigured()) {
    return generateFallbackImageAltText(product);
  }

  const prompt = buildImageAltTextPrompt(product);
  
  try {
    const response = await callAI(prompt);
    return response.trim();
  } catch (error) {
    console.error("AI image alt text generation failed:", error);
    return generateFallbackImageAltText(product);
  }
}

/**
 * Enrich product with AI-generated content
 * @param {Object} product - Product data
 * @returns {Promise<Object>} Enriched product
 */
export async function enrichProduct(product) {
  const enriched = { ...product };

  enriched.aiGeneratedTitle = await generateProductTitle(product);
  enriched.aiGeneratedShortDescription = await generateShortDescription(product);
  enriched.aiGeneratedFullDescription = await generateFullDescription(product);
  enriched.aiGeneratedSellingPoints = await generateSellingPoints(product);
  enriched.seoTitle = await generateSEOTitle(product);
  enriched.metaDescription = await generateMetaDescription(product);
  enriched.suggestedKeywords = await generateKeywords(product);
  enriched.imageAltText = await generateImageAltText(product);

  return enriched;
}

// ============================================
// PROMPT BUILDERS
// ============================================

function buildTitlePrompt(product) {
  return `Generate a compelling product title for an electronics product.
Brand: ${product.brand || "Unknown"}
Model: ${product.model || "Unknown"}
Category: ${product.category || "Unknown"}
Specifications: ${JSON.stringify(product.specifications || {})}

Requirements:
- Professional and clear
- Include brand and model if available
- Maximum 60 characters
- Focus on key features

Respond with only the title, no additional text.`;
}

function buildShortDescriptionPrompt(product) {
  return `Generate a short product description (maximum 150 characters) for:
${product.name || "Product"}
Category: ${product.category || "Unknown"}
Brand: ${product.brand || "Unknown"}

Respond with only the description, no additional text.`;
}

function buildFullDescriptionPrompt(product) {
  const specs = Object.entries(product.specifications || {})
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");

  return `You are a professional e-commerce copywriter for electronics. Generate a product description based ONLY on the provided information.

Product: ${product.name || "Unknown"}
Brand: ${product.brand || "Unknown"}
Category: ${product.category || "Unknown"}
Model: ${product.model || "Unknown"}

Available Specifications:
${specs || "No specifications provided"}

Original Description:
${product.fullDescription || product.shortDescription || "No description provided"}

CRITICAL RULES:
1. NEVER invent specifications that are not provided
2. NEVER guess processor generations, RAM capacities, battery sizes, screen resolutions, or any technical details
3. If a specification is missing, do not mention it in the description
4. Focus on the benefits of the SPECIFIED features only
5. If specifications are minimal, write a general description emphasizing quality and reliability without making up details
6. 150-300 words
7. Professional, customer-focused tone
8. Clear and naturally written

Respond with only the description, no additional text.`;
}

function buildSellingPointsPrompt(product) {
  const specs = Object.entries(product.specifications || {})
    .map(([key, value]) => `${key}: ${value}`)
    .join("\n");

  return `Generate 3-5 key selling points based ONLY on available information.

Product: ${product.name || "Unknown"}
Brand: ${product.brand || "Unknown"}
Category: ${product.category || "Unknown"}

Available Specifications:
${specs || "No specifications provided"}

CRITICAL RULES:
1. ONLY mention features that are explicitly provided in the specifications
2. NEVER invent features, capabilities, or specifications
3. Focus on benefits of the SPECIFIED features
4. If specifications are minimal, use general selling points about quality, reliability, and value
5. Each point should be concise (max 15 words)
6. Customer-focused

Respond as a JSON array of strings, no additional text.`;
}

function buildSEOTitlePrompt(product) {
  return `Generate an SEO-optimized title for:
${product.name || "Product"}
Category: ${product.category || "Unknown"}
Brand: ${product.brand || "Unknown"}

Requirements:
- Include main keywords
- Maximum 60 characters
- Natural and readable

Respond with only the title, no additional text.`;
}

function buildMetaDescriptionPrompt(product) {
  return `Generate an SEO meta description for:
${product.name || "Product"}
Category: ${product.category || "Unknown"}

Requirements:
- 150-160 characters
- Include keywords
- Compelling for click-through
- Accurate to product

Respond with only the description, no additional text.`;
}

function buildKeywordsPrompt(product) {
  return `Generate 5-10 relevant search keywords for:
${product.name || "Product"}
Category: ${product.category || "Unknown"}
Brand: ${product.brand || "Unknown"}

Requirements:
- Relevant and commonly searched
- No keyword stuffing
- Specific to product

Respond as a JSON array of strings, no additional text.`;
}

function buildImageAltTextPrompt(product) {
  return `Generate descriptive alt text for a product image of:
${product.name || "Product"}
Brand: ${product.brand || "Unknown"}
Category: ${product.category || "Unknown"}

Requirements:
- Descriptive and accurate
- Include brand and model if available
- Screen reader friendly
- Maximum 125 characters

Respond with only the alt text, no additional text.`;
}

// ============================================
// AI CALL
// ============================================

async function callAI(prompt) {
  if (AI_PROVIDER === "openai") {
    return await callOpenAI(prompt);
  }
  
  // Add other providers as needed
  throw new Error(`Unsupported AI provider: ${AI_PROVIDER}`);
}

async function callOpenAI(prompt) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: AI_MODEL,
      messages: [
        { role: "system", content: "You are a professional e-commerce copywriter for electronics." },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 500,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

// ============================================
// FALLBACK GENERATORS
// ============================================

function generateFallbackTitle(product) {
  const parts = [product.brand, product.model, product.category].filter(Boolean);
  return parts.join(" ") || product.name || "Product";
}

function generateFallbackShortDescription(product) {
  return `${product.name || "Product"} by ${product.brand || "Unknown"}. Quality electronics from Uptora.`.substring(0, 150);
}

function generateFallbackFullDescription(product) {
  const specs = Object.entries(product.specifications || {})
    .map(([key, value]) => `${key}: ${value}`)
    .join(", ");
  
  return `Discover the ${product.name || "product"} by ${product.brand || "Unknown"}. ${
    specs ? `Features include ${specs}.` : ""
  } Quality electronics for a more comfortable life.`;
}

function generateFallbackSellingPoints(product) {
  return [
    `Quality ${product.category || "product"} from ${product.brand || "trusted brand"}`,
    "Reliable performance",
    "Great value for money",
  ];
}

function generateFallbackSEOTitle(product) {
  return generateFallbackTitle(product);
}

function generateFallbackMetaDescription(product) {
  return `Buy ${product.name || "product"} at Uptora Electronics. Quality ${product.category || "electronics"} at great prices.`.substring(0, 160);
}

function generateFallbackKeywords(product) {
  return [
    product.category || "electronics",
    product.brand || "quality",
    product.name?.split(" ")[0] || "product",
    "Nigeria",
    "Uptora Electronics",
  ];
}

function generateFallbackImageAltText(product) {
  return `${product.name || "Product"} by ${product.brand || "Unknown"}`.substring(0, 125);
}

// ============================================
// UTILITIES
// ============================================

function parseArrayResponse(response) {
  try {
    // Try to parse as JSON array
    const parsed = JSON.parse(response);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // Fallback: split by newlines or commas
    return response
      .split(/[\n,]/)
      .map(s => s.trim())
      .filter(Boolean);
  }
  
  return [];
}
