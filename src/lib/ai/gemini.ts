import { GoogleGenerativeAI, type Content, type GenerationConfig, type Part } from '@google/generative-ai';

export const DEFAULT_GEMINI_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
] as const;

const MODEL_PATTERN = /^gemini-[a-z0-9._-]+$/i;
const ATTEMPT_TIMEOUT_MS = 12_000;

export function resolveModelLadder(rawEnv?: string): string[] {
  if (!rawEnv) return [...DEFAULT_GEMINI_MODELS];
  const parsed = rawEnv
    .split(',')
    .map((item) => item.trim())
    .filter((item) => MODEL_PATTERN.test(item));
  return parsed.length > 0 ? parsed : [...DEFAULT_GEMINI_MODELS];
}

function getHttpStatus(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const maybeStatus = (error as { status?: unknown }).status;
  if (typeof maybeStatus === 'number') return maybeStatus;
  const msg = (error as { message?: unknown }).message;
  if (typeof msg === 'string') {
    const match = msg.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
    if (match) return Number(match[1]);
  }
  return null;
}

function isAbortError(status: number | null): boolean {
  return status === 400 || status === 401 || status === 403;
}

export async function runWithLadder<T>(
  ladder: string[],
  runner: (modelName: string) => Promise<T>,
  timeoutMs = ATTEMPT_TIMEOUT_MS
): Promise<{ result: T; model: string }> {
  let lastError: unknown;

  for (const modelName of ladder) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        runner(modelName),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('AI timeout')), timeoutMs);
        }),
      ]);
      return { result, model: modelName };
    } catch (error) {
      lastError = error;
      const status = getHttpStatus(error);
      if (isAbortError(status)) {
        throw error;
      }
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Semua model AI sedang sibuk.');
}

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey) {
    throw new Error('Tim AI belum aktif. Pemilik toko perlu mengisi GEMINI_API_KEY di server.');
  }
  return new GoogleGenerativeAI(apiKey);
}

export async function generateGeminiContent(options: {
  systemInstruction: string;
  contents: Content[];
  generationConfig?: GenerationConfig;
}): Promise<{ text: string; model: string }> {
  const client = getClient();
  const ladder = resolveModelLadder(process.env.GEMINI_MODELS);

  const { result, model } = await runWithLadder(ladder, async (modelName) => {
    const generativeModel = client.getGenerativeModel({
      model: modelName,
      systemInstruction: options.systemInstruction,
      generationConfig: options.generationConfig,
    });
    const response = await generativeModel.generateContent({ contents: options.contents });
    const text = response.response.text().trim();
    if (!text) {
      throw new Error('Empty response from Gemini');
    }
    return text;
  });

  return { text: result, model };
}

export function buildSingleTurnParts(text: string, imageBase64?: string): Part[] {
  const parts: Part[] = [{ text }];
  if (imageBase64) {
    parts.push({
      inlineData: {
        data: imageBase64.split(',')[1] || imageBase64,
        mimeType: 'image/jpeg',
      },
    });
  }
  return parts;
}
