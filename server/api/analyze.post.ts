export default defineEventHandler(async (event) => {
    const body = await readBody(event);
    const { age, weight, activityLevel } = body;

    if (!age || !weight || !activityLevel) {
        throw createError({
            statusCode: 400,
            statusMessage: 'Missing required fields: age, weight, activityLevel',
        });
    }

    const prompt = `You are an empathetic, knowledgeable health expert.
A user has provided their current baseline:
- Age: ${age} years
- Weight: ${weight} lbs
- Activity Level: ${activityLevel}

Please provide a concise, personalized health analysis. 
Include:
1. A rough estimate of their maintenance calories based on general formulas (Mifflin-St Jeor).
2. 3 highly actionable, realistic lifestyle or nutrition tips to help them optimize their health based on this profile.
3. Keep the tone encouraging, modern, and easy to read. Use markdown for formatting. Keep it under 250 words.`;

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
                analysis: response.response
            };
        } catch (error) {
            console.error('Cloudflare AI Error:', error);
            // Fallthrough to GLM if there's an error (e.g. binding exists but fails)
        }
    }

    // 2. Fallback to Zhipu GLM
    const glmKey = process.env.GLM_KEY;
    if (!glmKey) {
        // If no GLM key and no CF binding, return a helpful mock response for dev
        return {
            provider: 'mock',
            analysis: `### Your Health Baseline\n\n*(Note: AI bindings are not configured. This is a mock response.)*\n\nBased on your profile (Age: ${age}, Weight: ${weight}lbs, Activity: ${activityLevel}), your estimated maintenance calories are around **2,200 kcal/day**.\n\n#### Actionable Tips\n1. **Hydration is Key:** Aim for at least 80oz of water daily.\n2. **Protein Pacing:** Include 20-30g of protein in each meal to support your activity level.\n3. **Sleep Hygiene:** Prioritize 7-8 hours of quality sleep to aid recovery.`
        };
    }

    try {
        const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${glmKey}`
            },
            body: JSON.stringify({
                model: 'glm-4',
                messages: [
                    { role: 'user', content: prompt }
                ]
            })
        });

        if (!response.ok) {
            throw new Error(`GLM API responded with status ${response.status}`);
        }

        const data = await response.json() as any;

        return {
            provider: 'glm',
            analysis: data.choices[0].message.content
        };
    } catch (error) {
        console.error('GLM API Error:', error);
        throw createError({
            statusCode: 500,
            statusMessage: 'Failed to generate health analysis.',
        });
    }
});
