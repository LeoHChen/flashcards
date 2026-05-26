import Anthropic from '@anthropic-ai/sdk';

let client;
export function getAnthropic() {
  if (!process.env.ANTHROPIC_API_KEY) {
    const err = new Error('ANTHROPIC_API_KEY is not set on the server.');
    err.status = 500;
    throw err;
  }
  if (!client) client = new Anthropic();
  return client;
}

const DIFFICULTY_GUIDE = {
  beginner:
    'BEGINNER: focus on vocabulary, definitions, and simple recall. Questions like "What is X?" or "Define Y." Keep answers short (1 sentence).',
  intermediate:
    'INTERMEDIATE: focus on conceptual understanding, relationships, and compare/contrast. Questions like "How does X relate to Y?" or "What is the difference between X and Y?" Answers can be 1-3 sentences.',
  advanced:
    'ADVANCED: focus on application, synthesis, and edge cases. Questions like "Why does X imply Y?" or "Given Z, how would X behave?" Answers can be 2-4 sentences with reasoning.',
};

const CARD_SCHEMA = {
  type: 'object',
  properties: {
    cards: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          front: { type: 'string', description: 'The question or prompt side of the flashcard.' },
          back: { type: 'string', description: 'The answer side of the flashcard.' },
        },
        required: ['front', 'back'],
        additionalProperties: false,
      },
    },
  },
  required: ['cards'],
  additionalProperties: false,
};

export async function generateCards({ material, difficulty, count }) {
  const guide = DIFFICULTY_GUIDE[difficulty] || DIFFICULTY_GUIDE.intermediate;
  const n = Math.max(5, Math.min(50, Number(count) || 20));

  const anthropic = getAnthropic();
  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 8000,
    system: [
      {
        type: 'text',
        text: 'You are a study coach who creates high-quality flashcards from source material. Each flashcard has a "front" (question/prompt) and "back" (answer). Generate cards that test understanding, not trivia. Avoid duplicates and avoid copying source text verbatim into the question.',
      },
      {
        type: 'text',
        text: `SOURCE MATERIAL:\n\n${material}`,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [
      {
        role: 'user',
        content: `Generate exactly ${n} flashcards from the source material above.\n\nDifficulty:\n${guide}\n\nReturn ONLY the JSON object matching the schema. Do not include any preamble or explanation.`,
      },
    ],
    output_config: {
      format: { type: 'json_schema', schema: CARD_SCHEMA },
    },
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock) throw new Error('Model returned no text content.');
  let parsed;
  try {
    parsed = JSON.parse(textBlock.text);
  } catch {
    throw new Error('Model returned invalid JSON.');
  }
  if (!Array.isArray(parsed.cards)) throw new Error('Model response missing "cards" array.');
  return {
    cards: parsed.cards.filter((c) => c?.front && c?.back),
    usage: response.usage,
  };
}
