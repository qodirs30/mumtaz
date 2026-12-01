
import { GoogleGenerativeAI } from '@google/generative-ai';
import { DraftActionSchema } from '../validation/schemas';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const SYSTEM_PROMPT = `
You are an AI ERP Assistant for KasirGue. Your task is to extract data from user input (text, image, or audio) 
and convert it into a structured DraftAction JSON.

Action Types:
1. POS_TRANSACTION: Customer buying items.
2. EXPENSE: Recording costs/expenses.
3. JOURNAL_MANUAL: Direct accounting adjustments.
4. STOCK_ADJUSTMENT: Manual stock correction.

Rules:
- DO NOT perform calculations. Just extract IDs, names, quantities, and raw amounts.
- Return ONLY valid JSON.
- If data is missing, use empty strings or null.
- For items, try to extract SKU or name accurately.

Example output:
{
  "action_type": "POS_TRANSACTION",
  "idempotency_key": "unique-uuid-here",
  "payload": {
    "items": [{"item_id": "uuid", "qty": 1, "unit_price": 50000}],
    "payment_method": "cash"
  }
}
`;

export async function parseUserInput(input: string, imageBase64?: string) {
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' }); // Default to stable flash, can use gemini-3-flash-preview if available in env

  const parts: any[] = [{ text: SYSTEM_PROMPT }, { text: `User input: ${input}` }];
  
  if (imageBase64) {
    parts.push({
      inlineData: {
        data: imageBase64.split(',')[1] || imageBase64,
        mimeType: 'image/jpeg'
      }
    });
  }

  const result = await model.generateContent(parts);
  const response = await result.response;
  const text = response.text();

  try {
    // Clean JSON if LLM adds markdown
    const jsonStr = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(jsonStr);
    
    // Validate with Zod
    return DraftActionSchema.parse(parsed);
  } catch (error) {
    console.error('Failed to parse AI response:', error);
    throw new Error('AI gagal mengekstrak data. Pastikan input jelas.');
  }
}
