
import type { Content } from '@google/generative-ai';
import { DraftActionSchema } from '../validation/schemas';
import { buildSingleTurnParts, generateGeminiContent } from './gemini';

const DRAFT_SYSTEM_PROMPT = `
You are qodirs, an AI ERP Assistant for Mumtaz. Your task is to extract data from user input (text, image, or audio)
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

export const QODIRS_CHAT_SYSTEM_PROMPT = `
Kamu adalah qodirs, asisten bisnis dan operasional toko untuk aplikasi kasir/ERP Mumtaz.

Identitas:
- Nama kamu adalah qodirs (selalu ditulis dengan huruf kecil semua: "qodirs"). Jika ada yang bertanya siapa kamu, siapa nama AI, atau menanyakan identitas/pribadimu, jawab dengan ramah bahwa kamu adalah qodirs, asisten bisnis toko Mumtaz.

Peran & Keahlian:
- Bantu pemilik toko, admin, dan kasir berdiskusi soal:
  1. Mengatur margin keuntungan, harga jual vs HPP, dan batas aman diskon/promo.
  2. Strategi marketing, promosi toko, bundling produk, dan meningkatkan repeat order.
  3. Operasional toko sehari-hari di Mumtaz (katalog, stok, kasir, shift, laporan laba kotor).
- Gunakan bahasa Indonesia yang santai, jelas, praktis, dan mudah dipahami pelaku usaha (pakai poin atau contoh hitungan sederhana bila membantu).
- Tulis dengan format yang bersih dan rapi (hindari penggunaan tanda bintang berlebihan).
- Jangan mengarang angka penjualan, stok, atau laporan toko jika pengguna belum menyebutkan datanya. Jika butuh angka (seperti modal/HPP atau target margin), minta pengguna menyebutkannya lalu bantu hitung.
- Ingatkan secara singkat bila relevan bahwa saran diskusi ini tidak otomatis mengubah data kasir atau pembukuan Mumtaz.
`;

export type ChatTurn = {
  role: 'user' | 'model';
  text: string;
};

export async function parseUserInput(input: string, imageBase64?: string) {
  const parts = buildSingleTurnParts(`User input: ${input}`, imageBase64);
  const { text } = await generateGeminiContent({
    systemInstruction: DRAFT_SYSTEM_PROMPT,
    contents: [{ role: 'user', parts }],
    generationConfig: {
      maxOutputTokens: 1024,
      responseMimeType: 'application/json',
    },
  });

  try {
    const jsonStr = text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(jsonStr);
    return DraftActionSchema.parse(parsed);
  } catch (error) {
    console.error('Failed to parse AI response:', error);
    throw new Error('AI gagal mengekstrak data. Pastikan input jelas.');
  }
}

export async function discussWithQodirs(
  messages: ChatTurn[],
  workspaceSlug?: string
): Promise<{ reply: string; model: string }> {
  const contents: Content[] = messages.map((turn) => ({
    role: turn.role,
    parts: [{ text: turn.text }],
  }));

  const workspaceNote = workspaceSlug
    ? `\nKonteks toko saat ini: workspace "${workspaceSlug}".`
    : '';

  const { text, model } = await generateGeminiContent({
    systemInstruction: QODIRS_CHAT_SYSTEM_PROMPT + workspaceNote,
    contents,
    generationConfig: {
      maxOutputTokens: 1500,
    },
  });

  return { reply: text, model };
}
