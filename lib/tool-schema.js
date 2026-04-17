export const analysisTool = {
  name: 'record_analysis',
  description: 'Record a structured investment analysis of a founder submission.',
  input_schema: {
    type: 'object',
    required: ['score', 'sector', 'businessModel', 'marketSize', 'tags', 'strengths', 'risks', 'founderAnalysis', 'memo'],
    properties: {
      score: { type: 'integer', minimum: 0, maximum: 100, description: 'Deal score 0-100. Weigh technical defensibility, market size, founder fit, traction.' },
      sector: { type: 'string', description: 'Canonicalized sector (e.g., "B2B SaaS", "Fintech", "ClimateTech").' },
      businessModel: { type: 'string', description: 'Business model in 2-4 words (e.g., "Subscription", "Transaction fee", "Marketplace take-rate").' },
      marketSize: { type: 'string', description: 'Rough TAM estimate with currency (e.g., "$2.4B", "$18B globally").' },
      tags: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 4, description: '2-4 short tags describing the deal (e.g., "Technical founder", "Early revenue", "Nordic B2B").' },
      strengths: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 4, description: '2-4 concise strengths (each 3-6 words).' },
      risks: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 4, description: '2-4 concise risks (each 3-6 words).' },
      founderAnalysis: { type: 'string', description: '1-2 sentence assessment of founder-market fit.' },
      memo: { type: 'string', description: 'Investment memo, 150-220 words, third person, confident-but-measured VC tone. Reference the company\'s specifics. Do NOT invent concrete numbers that were not provided.' },
    },
  },
};
