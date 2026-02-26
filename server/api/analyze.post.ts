export default defineEventHandler(async (event) => {
    const body = await readBody(event);
    const { age, weight, activityLevel, goalWeight } = body;

    if (!age || !weight || !activityLevel) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Missing required fields: age, weight, activityLevel',
        });
    }

    const prompt = `You are a health API that outputs ONLY valid JSON.
A user has provided their current baseline:
- Age: ${age} years
- Current Weight: ${weight} lbs
- Goal Weight: ${goalWeight ? goalWeight + ' lbs' : 'Maintain current weight'}
- Activity Level: ${activityLevel}

Calculate their estimated maintenance calories (using Mifflin-St Jeor), and their target daily calories based on their goal. 
Recommend 3 specific workouts suitable for their activity level.
Recommend 3 specific healthy recipes mapped to their goals.

Respond STRICTLY with the following JSON structure and no markdown formatting or extra text:
{
  "calories": {
    "maintenance": number,
    "target": number,
    "advice": "Short sentence of advice"
  },
  "workouts": [
    { "name": "Workout Name", "duration": "e.g., 30 mins", "description": "Short description" }
  ],
  "meals": [
    { "name": "Meal Name", "macros": "e.g., 400 kcal | 30g P | 40g C | 15g F", "description": "Short recipe idea" }
  ]
}`;

    // Helper to parse potential markdown block json
    const parseJSON = (text: string) => {
        try {
            const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
            return JSON.parse(cleaned);
        } catch (e) {
            console.error("Failed to parse JSON:", text);
            throw e;
        }
    }

    // 1. Try Cloudflare AI Binding First
    const env = process.env;
    // @ts-ignore - Cloudflare bindings are injected into env by Nitro in production
    if (event.context.cloudflare?.env?.AI) {
        try {
            // @ts-ignore
            const ai = event.context.cloudflare.env.AI;
            const response = await ai.run('@cf/meta/llama-3.1-8b-instruct', {
                messages: [{ role: 'user', content: prompt }]
            });
            return {
                provider: 'cloudflare',
                analysis: parseJSON(response.response)
            };
        } catch (error) {
            console.error('Cloudflare AI Error:', error);
            // Fallthrough to GLM if there's an error (e.g. binding exists but fails)
        }
    }

    const mockResponse = {
        provider: 'mock',
        analysis: {
            calories: { maintenance: 2200, target: goalWeight && goalWeight < weight ? 1700 : 2200, advice: "Note: AI bindings are not configured or API key has insufficient balance. Showing mock data." },
            workouts: [
                { name: "Full Body Resistance", duration: "45 mins", description: "Dumbbell compound lifts focusing on form." },
                { name: "Brisk Walk", duration: "30 mins", description: "Steady state zone 2 cardio." },
                { name: "Core & Stretch", duration: "15 mins", description: "Planks, crunches, and mobility work." }
            ],
            meals: [
                { name: "Chicken Quinoa Bowl", macros: "450 kcal | 40g P | 45g C | 12g F", description: "Grilled chicken over quinoa with roasted vegetables." },
                { name: "Greek Yogurt Parfait", macros: "300 kcal | 25g P | 30g C | 5g F", description: "0% fat Greek yogurt with berries and almonds." },
                { name: "Salmon & Asparagus", macros: "400 kcal | 35g P | 10g C | 20g F", description: "Baked salmon with olive oil and lemon." }
            ]
        }
    };

    // 2. Fallback to Zhipu GLM
    const glmKey = process.env.GLM_KEY;
    if (!glmKey) {
        return mockResponse;
    }

    try {
        const response = await fetch('https://api.z.ai/api/paas/v4/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${glmKey}`
            },
            body: JSON.stringify({
                model: 'glm-4-plus',
                messages: [
                    { role: 'user', content: prompt }
                ]
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.warn(`GLM API Error: ${errorText}. Falling back to mock.`);
            return mockResponse;
        }

        const data = await response.json() as any;

        return {
            provider: 'glm',
            analysis: parseJSON(data.choices[0].message.content)
        };
    } catch (error: any) {
        console.warn('Network or Parsing Error with GLM API. Falling back to mock.', error);
        return mockResponse;
    }
});
