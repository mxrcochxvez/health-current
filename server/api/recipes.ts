export default defineEventHandler(async (event) => {
    const query = getQuery(event);
    const targetCalories = Number(query.calories) || 2000;

    // For a single meal, calculate approx 1/3 of the daily target, maxing at 800 per meal.
    const maxMealCalories = Math.min(Math.round(targetCalories / 3) + 100, 800);

    const spoonacularKey = process.env.SPOONACULAR_API_KEY;

    // Use Mock Data if no API key is provided
    if (!spoonacularKey) {
        console.warn('No SPOONACULAR_API_KEY found. Returning mock recipe data.');
        return {
            results: [
                {
                    id: 715495,
                    title: "Turkey Tomato Cheese Pizza",
                    image: "https://spoonacular.com/recipeImages/715495-312x231.jpg",
                    calories: 420,
                    protein: 29,
                    carbs: 45,
                    fat: 15
                },
                {
                    id: 715497,
                    title: "Berry Banana Breakfast Smoothie",
                    image: "https://spoonacular.com/recipeImages/715497-312x231.jpg",
                    calories: 250,
                    protein: 10,
                    carbs: 52,
                    fat: 3
                },
                {
                    id: 715415,
                    title: "Red Lentil Soup with Saffron",
                    image: "https://spoonacular.com/recipeImages/715415-312x231.jpg",
                    calories: 320,
                    protein: 18,
                    carbs: 48,
                    fat: 8
                },
                {
                    id: 715392,
                    title: "Chicken Breast with Vegetables",
                    image: "https://spoonacular.com/recipeImages/715392-312x231.jpg",
                    calories: 480,
                    protein: 42,
                    carbs: 22,
                    fat: 18
                }
            ]
        };
    }

    try {
        const url = `https://api.spoonacular.com/recipes/complexSearch?apiKey=${spoonacularKey}&query=healthy&addRecipeNutrition=true&maxCalories=${maxMealCalories}&number=6`;
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Spoonacular API Error: ${response.status}`);
        }

        const data = await response.json();

        // Map the complex data structure down to a simpler array for our frontend
        const mappedResults = data.results.map((r: any) => {
            const nutrients = r.nutrition?.nutrients || [];

            const getNutrient = (name: string) => {
                const n = nutrients.find((ni: any) => ni.name === name);
                return n ? Math.round(n.amount) : 0;
            };

            return {
                id: r.id,
                title: r.title,
                image: r.image,
                calories: getNutrient("Calories"),
                protein: getNutrient("Protein"),
                carbs: getNutrient("Carbohydrates"),
                fat: getNutrient("Fat")
            };
        });

        return {
            results: mappedResults
        };

    } catch (e: any) {
        console.error("Recipe Fetch Error:", e);
        throw createError({
            statusCode: 500,
            statusMessage: 'Failed to fetch recipes: ' + e.message,
        });
    }
});
