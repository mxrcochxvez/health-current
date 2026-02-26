<template>
  <main :class="$style.pageContainer">
    
    <!-- Optional Auth Header -->
    <div v-if="user" :class="$style.authHeader">
        <span>Logged in as <strong>{{ user.email }}</strong></span>
        <button @click="logout" :class="$style.logoutBtn">Log out</button>
    </div>

    <transition name="scale-fade" mode="out-in">
      
      <!-- LANDING -->
      <div v-if="viewState === 'landing'" :class="$style.landingSection" key="landing">
        <div :class="$style.contentWrapper">
          <h1 :class="$style.welcomeTitle">Health Current</h1>
          <p :class="$style.tagline">Sync with your body.</p>
          <button :class="$style.primaryAction" @click="startForm">
            <span :class="$style.actionText">Discover Your Baseline</span>
            <span :class="$style.actionIcon">→</span>
          </button>
        </div>
      </div>
      
      <!-- FORM -->
      <div v-else-if="viewState === 'form'" :class="$style.formSection" key="form">
        <form @submit.prevent="submitForm" :class="$style.glassCard">
          <div :class="$style.formHeader">
            <h2 :class="$style.formTitle">Your Current Conditions</h2>
            <p :class="$style.formSubtitle">Let's calculate your baseline.</p>
          </div>
          
          <div :class="$style.inputRow">
              <div :class="$style.inputGroup">
                <label for="age">Age</label>
                <input id="age" type="number" min="1" required placeholder="Years" v-model="formData.age" />
              </div>

              <div :class="$style.inputGroup">
                <label for="weight">Current Wt</label>
                <div :class="$style.inputWithUnit">
                  <input id="weight" type="number" min="1" required placeholder="e.g. 150" v-model="formData.weight" />
                  <span :class="$style.unit">lbs</span>
                </div>
              </div>
          </div>

          <div :class="$style.inputGroup">
            <label for="goalWeight">Goal Weight (Optional)</label>
            <div :class="$style.inputWithUnit">
              <input id="goalWeight" type="number" min="1" placeholder="e.g. 140" v-model="formData.goalWeight" />
              <span :class="$style.unit">lbs</span>
            </div>
          </div>

          <div :class="$style.inputGroup">
            <label for="activity">Activity Level</label>
            <div :class="$style.selectWrapper">
              <select id="activity" required v-model="formData.activity">
                <option value="" disabled>Select activity level</option>
                <option value="sedentary">Sedentary</option>
                <option value="light">Lightly Active</option>
                <option value="moderate">Moderately Active</option>
                <option value="very">Very Active</option>
                <option value="extra">Extra Active</option>
              </select>
              <div :class="$style.selectChevron">▼</div>
            </div>
          </div>

          <div :class="$style.formActions">
            <button type="button" :class="$style.cancelAction" @click="cancelForm">Cancel</button>
            <button type="submit" :class="$style.submitAction">Analyze</button>
          </div>
        </form>
      </div>

      <!-- LOADING -->
      <div v-else-if="viewState === 'loading'" :class="$style.loadingSection" key="loading">
        <div :class="$style.pulseRing"></div>
        <h2 :class="$style.loadingText">Syncing via AI...</h2>
        <p :class="$style.loadingSubtext">Calculating your personalized metrics</p>
      </div>

      <!-- RESULTS DASHBOARD -->
      <div v-else :class="$style.resultsSection" key="results">
         <div v-if="errorResult" :class="[$style.glassCard, $style.errorCard]">
            <h2>Oops!</h2>
            <p>{{ errorResult }}</p>
            <button :class="$style.resetAction" @click="resetApp">Start Over</button>
         </div>

         <div v-else-if="analysisResult" :class="$style.dashboardContainer">
            <div :class="$style.dashboardHeader">
                <div :class="$style.dashboardHeaderActions">
                    <h2 :class="$style.resultsTitle">Your Health Dashboard</h2>
                    <button @click="saveProfile" :class="$style.saveBtn" :disabled="isSavingProfile">
                        {{ isSavingProfile ? 'Saving...' : (saveProfileSuccess ? '✅ Saved!' : '💾 Save Dashboard') }}
                    </button>
                </div>
                <p :class="$style.resultsAdvice">{{ analysisResult.calories.advice }}</p>
            </div>

            <!-- Calorie Widgets -->
            <div :class="$style.calorieGrid">
                <div :class="$style.widgetCard">
                    <span :class="$style.widgetLabel">Maintenance</span>
                    <strong :class="$style.widgetValue">{{ analysisResult.calories.maintenance }} <small>kcal</small></strong>
                </div>
                <!-- Highlight Target - Interactive with Simulator -->
                <div :class="[$style.widgetCard, $style.widgetHighlight, simulatedMetrics?.target !== analysisResult.calories.target ? $style.simulatedActive : '']">
                    <span :class="[$style.widgetLabel, $style.labelHighlight]">
                        <span v-if="simulatedMetrics?.target === analysisResult.calories.target">Daily Target</span>
                        <span v-else>Simulated Target!</span>
                    </span>
                    <strong :class="$style.widgetValue">{{ simulatedMetrics?.target }} <small>kcal</small></strong>
                    
                    <div v-if="simulatedMetrics" :class="$style.simProjection">
                        <span :class="$style.simProjectionPill">{{ simulatedMetrics.weeklyLbsStr }} / week</span>
                    </div>
                </div>
            </div>

            <!-- THE WHAT-IF SIMULATOR -->
            <div :class="[$style.sectionCard, $style.simulatorCard]">
                <h3 :class="$style.sectionTitle">🧪 The "What-If" Simulator</h3>
                <p :class="$style.simIntro">Adjust your weekly routines to see how it impacts your timeline dynamically.</p>
                
                <div :class="$style.simControls">
                    <div :class="$style.simControlGroup">
                        <div :class="$style.simControlHeader">
                            <label>Extra Daily Steps <span>(+{{ simSteps }}k)</span></label>
                        </div>
                        <input type="range" v-model.number="simSteps" min="0" max="15" step="1" :class="$style.simSlider" />
                    </div>

                    <div :class="$style.simControlGroup">
                        <div :class="$style.simControlHeader">
                            <label>Extra Gym Sessions/Wk <span>(+{{ simGym }})</span></label>
                        </div>
                        <input type="range" v-model.number="simGym" min="0" max="7" step="1" :class="$style.simSlider" />
                    </div>

                    <div :class="$style.simControlGroup">
                        <div :class="$style.simControlHeader">
                            <label>Cheat Calories/Day <span>(+{{ simCheat }} kcal)</span></label>
                        </div>
                        <input type="range" v-model.number="simCheat" min="0" max="1500" step="50" :class="[$style.simSlider, $style.sliderDanger]" />
                    </div>
                </div>
            </div>

            <!-- Dashboard Grid for Workouts and Meals -->
            <div :class="$style.contentGrid">
                <!-- Workouts Section -->
                <div :class="$style.sectionCard">
                    <h3 :class="$style.sectionTitle">💪 Suggested Workouts</h3>
                    <div :class="$style.itemList">
                        <div v-for="(workout, idx) in analysisResult.workouts" :key="idx" :class="$style.itemRow">
                            <div :class="$style.itemHeader">
                                <strong>{{ workout.name }}</strong>
                                <span :class="$style.itemBadge">{{ workout.duration }}</span>
                            </div>
                            <p :class="$style.itemDesc">{{ workout.description }}</p>
                        </div>
                    </div>
                </div>

                <!-- Meals Section -->
                <div :class="$style.sectionCard">
                    <h3 :class="$style.sectionTitle">🥗 AI Suggested Combos</h3>
                    <div :class="$style.itemList">
                        <div v-for="(meal, idx) in analysisResult.meals" :key="idx" :class="$style.itemRow">
                            <div :class="$style.itemHeader">
                                <strong>{{ meal.name }}</strong>
                                <span :class="[$style.itemBadge, $style.mealBadge]">{{ meal.macros }}</span>
                            </div>
                            <p :class="$style.itemDesc">{{ meal.description }}</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- RECIPE STORE & CART -->
            <div v-if="recipeStore.length > 0" :class="[$style.sectionCard, $style.storeSection]">
                <h3 :class="$style.sectionTitle">🛒 Meal Plan Store (Spoonacular)</h3>
                <p :class="$style.simIntro">Real recipe data mapped to your macro goals. Build your meal plan here.</p>
                
                <div :class="$style.recipeGrid">
                    <div v-for="recipe in recipeStore" :key="recipe.id" :class="$style.recipeCard">
                        <img :src="recipe.image" :alt="recipe.title" :class="$style.recipeImg" />
                        <div :class="$style.recipeContent">
                            <h4 :class="$style.recipeTitle">{{ recipe.title }}</h4>
                            <div :class="$style.recipeMacros">
                                <span>🔥 {{ recipe.calories }}k</span>
                                <span>🥩 {{ recipe.protein }}g</span>
                                <span>🍞 {{ recipe.carbs }}g</span>
                                <span>🥑 {{ recipe.fat }}g</span>
                            </div>
                            <button :class="$style.addToCartBtn" @click="addToCart(recipe)">+ Add to Cart</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- THE CART -->
            <div v-if="mealCart.length > 0" :class="[$style.sectionCard, $style.cartSection]">
                <div :class="$style.cartHeader">
                    <div style="display: flex; align-items: center; gap: 1rem;">
                        <h3 :class="$style.sectionTitle" style="margin: 0; border: none; padding: 0;">🛍️ Your Meal Cart</h3>
                        <button @click="saveCart" :class="$style.saveBtn" :disabled="isSavingCart" style="font-size: 0.8rem; padding: 0.4rem 0.8rem;">
                            {{ isSavingCart ? 'Saving...' : (saveCartSuccess ? '✅ Saved!' : '💾 Save Cart') }}
                        </button>
                    </div>
                    <div :class="$style.cartSum">
                        <strong>Total:</strong> {{ cartTotals.calories }} kcal | {{ cartTotals.protein }}P | {{ cartTotals.carbs }}C | {{ cartTotals.fat }}F
                    </div>
                </div>
                
                <div :class="$style.cartList">
                    <div v-for="(item, idx) in mealCart" :key="idx" :class="$style.cartItem">
                        <span :class="$style.cartItemName">{{ item.title }}</span>
                        <div :class="$style.cartItemActions">
                            <span :class="$style.cartItemCals">{{ item.calories }} kcal</span>
                            <button @click="removeFromCart(idx)" :class="$style.removeBtn">X</button>
                        </div>
                    </div>
                </div>
            </div>

            <button :class="$style.resetAction" @click="resetApp">Recalculate Profile</button>
         </div>
      </div>

    </transition>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

interface HealthAnalysis {
  calories: {
    maintenance: number
    target: number
    advice: string
  }
  workouts: Array<{
    name: string
    duration: string
    description: string
  }>
  meals: Array<{
    name: string
    macros: string
    description: string
  }>
}

interface Recipe {
  id: number
  title: string
  image: string
  calories: number
  protein: number
  carbs: number
  fat: number
}

interface HealthProfileRow {
  age: string | null
  weight: string | null
  goal_weight: string | null
  activity_level: string | null
  analysis_json: HealthAnalysis | null
}

interface MealCartRow {
  recipes: Recipe[] | null
}

const supabase = useSupabaseClient()
const user = useSupabaseUser()

const viewState = ref<'landing' | 'form' | 'loading' | 'results'>('landing')
const analysisResult = ref<HealthAnalysis | null>(null)
const errorResult = ref('')

const formData = ref({
  age: '',
  weight: '',
  goalWeight: '',
  activity: ''
})

const simSteps = ref(0)
const simGym = ref(0)
const simCheat = ref(0)

const recipeStore = ref<Recipe[]>([])
const mealCart = ref<Recipe[]>([])

const isSavingProfile = ref(false)
const saveProfileSuccess = ref(false)
const isSavingCart = ref(false)
const saveCartSuccess = ref(false)

const getErrorMessage = (error: unknown, fallback = 'Unexpected error') => {
  if (typeof error === 'object' && error && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return fallback
}

const resetFormData = () => {
  formData.value = { age: '', weight: '', goalWeight: '', activity: '' }
}

const resetApp = () => {
  viewState.value = 'landing'
  resetFormData()
  analysisResult.value = null
  errorResult.value = ''
  simSteps.value = 0
  simGym.value = 0
  simCheat.value = 0
  recipeStore.value = []
  mealCart.value = []
}

const addToCart = (recipe: Recipe) => {
  mealCart.value.push(recipe)
}

const removeFromCart = (index: number) => {
  mealCart.value.splice(index, 1)
}

const cartTotals = computed(() => {
  return mealCart.value.reduce(
    (acc, curr) => {
      return {
        calories: acc.calories + curr.calories,
        protein: acc.protein + curr.protein,
        carbs: acc.carbs + curr.carbs,
        fat: acc.fat + curr.fat
      }
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  )
})

const simulatedMetrics = computed(() => {
  if (!analysisResult.value) return null

  const baseMaintenance = analysisResult.value.calories.maintenance
  const baseTarget = analysisResult.value.calories.target
  const baseDeficit = baseMaintenance - baseTarget

  const stepsBurn = simSteps.value * 45
  const gymBurn = (simGym.value * 300) / 7
  const cheatSurplus = simCheat.value

  const newDeficit = baseDeficit + stepsBurn + gymBurn - cheatSurplus
  const newTarget = Math.round(baseMaintenance - newDeficit)
  const weeklyProjectionLbs = (newDeficit * 7) / 3500

  return {
    target: newTarget,
    weeklyLbsStr:
      weeklyProjectionLbs > 0
        ? `Losing ${weeklyProjectionLbs.toFixed(2)} lbs`
        : weeklyProjectionLbs < 0
          ? `Gaining ${Math.abs(weeklyProjectionLbs).toFixed(2)} lbs`
          : 'Maintaining weight',
    deficitStatus: newDeficit > 0 ? 'Deficit' : 'Surplus'
  }
})

const restoreSavedData = async (userId: string) => {
  viewState.value = 'loading'
  errorResult.value = ''

  try {
    const [{ data: profile, error: profileError }, { data: cart, error: cartError }] = await Promise.all([
      supabase
        .from('health_profiles')
        .select('age,weight,goal_weight,activity_level,analysis_json')
        .eq('user_id', userId)
        .maybeSingle<HealthProfileRow>(),
      supabase.from('meal_carts').select('recipes').eq('user_id', userId).maybeSingle<MealCartRow>()
    ])

    if (profileError) throw profileError
    if (cartError) throw cartError

    if (profile?.analysis_json) {
      formData.value.age = profile.age ?? ''
      formData.value.weight = profile.weight ?? ''
      formData.value.goalWeight = profile.goal_weight ?? ''
      formData.value.activity = profile.activity_level ?? ''
      analysisResult.value = profile.analysis_json
    } else {
      analysisResult.value = null
      resetFormData()
    }

    mealCart.value = Array.isArray(cart?.recipes) ? cart.recipes : []
    viewState.value = analysisResult.value ? 'results' : 'landing'
  } catch (error) {
    console.error('Failed to restore profile/cart:', error)
    errorResult.value = getErrorMessage(error, 'Could not load your saved profile.')
    viewState.value = 'landing'
  }
}

watch(
  user,
  async (currentUser) => {
    if (!currentUser) {
      resetApp()
      return
    }
    await restoreSavedData(currentUser.id)
  },
  { immediate: true }
)

const startForm = async () => {
  if (!user.value) {
    await navigateTo('/login')
    return
  }
  viewState.value = 'form'
}

const cancelForm = () => {
  viewState.value = 'landing'
  resetFormData()
}

const logout = async () => {
  await supabase.auth.signOut()
  resetApp()
  await navigateTo('/')
}

const submitForm = async () => {
  viewState.value = 'loading'
  errorResult.value = ''

  try {
    const response = await $fetch<{ analysis: HealthAnalysis; provider: string }>('/api/analyze', {
      method: 'POST',
      body: {
        age: formData.value.age,
        weight: formData.value.weight,
        goalWeight: formData.value.goalWeight,
        activityLevel: formData.value.activity
      }
    })
    analysisResult.value = response.analysis

    simSteps.value = 0
    simGym.value = 0
    simCheat.value = 0
    mealCart.value = []

    try {
      const recipeData = await $fetch<{ results: Recipe[] }>('/api/recipes', {
        params: { calories: analysisResult.value.calories.target }
      })
      recipeStore.value = recipeData.results ?? []
    } catch (error) {
      console.error('Failed to fetch recipes:', error)
      recipeStore.value = []
    }

    viewState.value = 'results'
  } catch (error) {
    console.error(error)
    errorResult.value = 'Something went wrong while syncing with your body. Please try again later.'
    viewState.value = 'results'
  }
}

const saveProfile = async () => {
  if (!user.value || !analysisResult.value) return

  isSavingProfile.value = true
  saveProfileSuccess.value = false

  try {
    const { error } = await supabase.from('health_profiles').upsert(
      {
        user_id: user.value.id,
        age: formData.value.age,
        weight: formData.value.weight,
        goal_weight: formData.value.goalWeight,
        activity_level: formData.value.activity,
        analysis_json: analysisResult.value
      },
      { onConflict: 'user_id' }
    )
    if (error) throw error

    saveProfileSuccess.value = true
    setTimeout(() => {
      saveProfileSuccess.value = false
    }, 3000)
  } catch (error) {
    const message = getErrorMessage(error, 'Failed to save profile.')
    console.error('Error saving profile:', error)
    alert(message)
  } finally {
    isSavingProfile.value = false
  }
}

const saveCart = async () => {
  if (!user.value) return

  isSavingCart.value = true
  saveCartSuccess.value = false

  try {
    const { error } = await supabase.from('meal_carts').upsert(
      {
        user_id: user.value.id,
        recipes: mealCart.value
      },
      { onConflict: 'user_id' }
    )
    if (error) throw error

    saveCartSuccess.value = true
    setTimeout(() => {
      saveCartSuccess.value = false
    }, 3000)
  } catch (error) {
    const message = getErrorMessage(error, 'Failed to save cart.')
    console.error('Error saving cart:', error)
    alert(message)
  } finally {
    isSavingCart.value = false
  }
}
</script>

<style module>
.pageContainer {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  padding: 2rem 1rem;
  box-sizing: border-box;
  overflow-x: hidden;
}

.landingSection, .formSection, .loadingSection, .resultsSection {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  /* Adjust layout positioning dynamically based on content */
  width: 100%;
  max-width: 480px;
}

/* Dashboard requires wider viewport */
.resultsSection {
  max-width: 800px;
  align-items: stretch;
}

.contentWrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.welcomeTitle {
  font-size: 3.5rem;
  font-weight: 900;
  letter-spacing: -0.05em;
  margin: 0 0 0.5rem 0;
  color: var(--text-color);
  line-height: 1.1;
  text-align: center;
}

.tagline {
  font-size: 1.5rem;
  color: var(--text-muted);
  margin: 0 0 3rem 0;
  font-weight: 400;
  letter-spacing: -0.02em;
}

.primaryAction {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: var(--text-color);
  color: #ffffff;
  border: none;
  padding: 1.2rem 2rem;
  border-radius: 999px;
  cursor: pointer;
  width: 100%;
  max-width: 400px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  overflow: hidden;
  position: relative;
}

.primaryAction::after {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background-color: var(--primary-color);
  transform: scaleY(0);
  transform-origin: bottom;
  transition: transform 0.4s cubic-bezier(0.86, 0, 0.07, 1);
  z-index: 1;
}

.primaryAction:hover::after {
  transform: scaleY(1);
}

.actionText, .actionIcon {
  position: relative;
  z-index: 2;
  font-size: 1.1rem;
  font-weight: 500;
}

.actionIcon {
  font-size: 1.4rem;
  margin-left: 1rem;
  transition: transform 0.3s ease;
}

.primaryAction:hover .actionIcon {
  transform: translateX(5px);
}

.glassCard {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
  background: var(--card-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--card-border);
  padding: 2.25rem;
  border-radius: 24px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.05);
  box-sizing: border-box;
}

.inputRow {
  display: flex;
  gap: 1rem;
}

.inputRow > div {
  flex: 1;
}

.formHeader {
  margin-bottom: 0.5rem;
}

.formTitle {
  font-size: 1.5rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  margin: 0;
  color: var(--text-color);
}

.formSubtitle {
  font-size: 1rem;
  color: var(--text-muted);
  margin: 0.2rem 0 0 0;
}

.inputGroup {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.inputGroup label {
  font-size: 0.85rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted);
}

.inputGroup input,
.inputGroup select {
  width: 100%;
  padding: 0.875rem 1rem;
  border: 1px solid rgba(0,0,0,0.1);
  border-radius: 12px;
  font-size: 1.1rem;
  font-weight: 500;
  background-color: rgba(255,255,255,0.8);
  color: var(--text-color);
  font-family: inherit;
  transition: all 0.2s ease;
  box-sizing: border-box;
}

.inputGroup input:focus,
.inputGroup select:focus {
  outline: none;
  border-color: var(--primary-color);
  background-color: #ffffff;
  box-shadow: 0 0 0 4px rgba(31, 146, 48, 0.1);
}

.inputWithUnit, .selectWrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.unit {
  position: absolute;
  right: 1.2rem;
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-muted);
  pointer-events: none;
}

.selectWrapper select {
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  padding-right: 3rem;
  cursor: pointer;
  width: 100%;
}

.selectChevron {
  position: absolute;
  right: 1.2rem;
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.8rem;
  color: var(--text-muted);
  pointer-events: none;
}

.formActions {
  display: flex;
  gap: 1rem;
  margin-top: 1rem;
}

.submitAction, .resetAction {
  flex: 2;
  background-color: var(--text-color);
  color: #ffffff;
  border: none;
  padding: 1rem;
  font-size: 1.1rem;
  font-weight: 600;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.submitAction:hover, .resetAction:hover {
  background-color: var(--primary-color);
  transform: translateY(-2px);
  box-shadow: 0 10px 20px rgba(31, 146, 48, 0.2);
}

.cancelAction {
  flex: 1;
  background-color: transparent;
  color: var(--text-muted);
  border: 1px solid rgba(0,0,0,0.1);
  padding: 1rem;
  font-size: 1rem;
  font-weight: 600;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.cancelAction:hover {
  background-color: rgba(0,0,0,0.05);
  color: var(--text-color);
}

/* Loading state */
.pulseRing {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background-color: rgba(31, 146, 48, 0.2);
  position: relative;
  animation: pulse 2s infinite cubic-bezier(0.4, 0, 0.2, 1);
  margin-bottom: 2rem;
}
.pulseRing::after {
  content: '';
  position: absolute;
  top: 15px; left: 15px; right: 15px; bottom: 15px;
  background-color: var(--primary-color);
  border-radius: 50%;
  box-shadow: 0 0 20px rgba(31, 146, 48, 0.6);
}
@keyframes pulse {
  0% { transform: scale(0.8); opacity: 0.8; }
  50% { transform: scale(1.2); opacity: 0.2; }
  100% { transform: scale(0.8); opacity: 0.8; }
}
.loadingText { font-size: 1.5rem; font-weight: 700; color: var(--text-color); margin: 0 0 0.5rem 0; }
.loadingSubtext { color: var(--text-muted); margin: 0; }


/* Dashboard Result Layout */
.dashboardContainer {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
    width: 100%;
}

.dashboardHeader {
    text-align: center;
    margin-bottom: 0.5rem;
}

.resultsTitle {
    font-size: 2.2rem;
    font-weight: 900;
    letter-spacing: -0.04em;
    margin: 0 0 0.5rem 0;
    color: var(--text-color);
}

.resultsAdvice {
    font-size: 1.1rem;
    color: var(--text-muted);
    margin: 0;
}

.calorieGrid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 1rem;
}

.widgetCard {
    background: var(--card-bg);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid var(--card-border);
    border-radius: 20px;
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    box-shadow: 0 10px 30px -10px rgba(0,0,0,0.05);
    position: relative;
    transition: all 0.3s ease;
}

.widgetHighlight {
    background: var(--primary-color);
    border: none;
    color: white;
    box-shadow: 0 15px 35px -5px rgba(31, 146, 48, 0.3);
}

.simulatedActive {
    background: #0ea5e9; /* Light blue when simulating */
    box-shadow: 0 15px 35px -5px rgba(14, 165, 233, 0.4);
    transform: scale(1.02);
}

.widgetLabel {
    font-size: 0.9rem;
    text-transform: uppercase;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--text-muted);
    margin-bottom: 0.5rem;
}

.labelHighlight {
    color: rgba(255,255,255,0.8);
}

.widgetValue {
    font-size: 2.5rem;
    font-weight: 900;
    letter-spacing: -0.02em;
}

.widgetValue small {
    font-size: 1rem;
    font-weight: 600;
    opacity: 0.8;
}

.simProjection {
    margin-top: 0.75rem;
}

.simProjectionPill {
    background: rgba(255,255,255,0.2);
    padding: 0.3rem 0.75rem;
    border-radius: 99px;
    font-size: 0.85rem;
    font-weight: 600;
}

/* SIMULATOR STYLES */
.simulatorCard {
    border: 2px dashed rgba(14, 165, 233, 0.3) !important;
    background: linear-gradient(135deg, rgba(255,255,255,0.8), rgba(255,255,255,0.4)) !important;
}

.simIntro {
    font-size: 0.95rem;
    color: var(--text-muted);
    margin-top: -0.5rem;
    margin-bottom: 1.5rem;
}

.simControls {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.simControlGroup {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.simControlHeader {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.simControlHeader label {
    font-weight: 600;
    color: var(--text-color);
    font-size: 0.95rem;
}

.simControlHeader span {
    color: var(--primary-color);
    font-weight: 700;
    background: rgba(31, 146, 48, 0.1);
    padding: 0.1rem 0.5rem;
    border-radius: 4px;
    font-size: 0.85rem;
}

.simSlider {
    -webkit-appearance: none;
    appearance: none;
    width: 100%;
    height: 8px;
    border-radius: 4px;
    background: rgba(0,0,0,0.1);
    outline: none;
}

.simSlider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #0ea5e9;
    cursor: pointer;
    box-shadow: 0 2px 5px rgba(0,0,0,0.2);
    transition: transform 0.1s;
}

.simSlider::-webkit-slider-thumb:hover {
    transform: scale(1.2);
}

.sliderDanger::-webkit-slider-thumb {
    background: #ef4444;
}
.simControlGroup:last-child .simControlHeader span {
    color: #ef4444;
    background: rgba(239, 68, 68, 0.1);
}

.contentGrid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
}

@media (max-width: 768px) {
    .contentGrid {
        grid-template-columns: 1fr;
    }
}

.sectionCard {
    background: var(--card-bg);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 1px solid var(--card-border);
    border-radius: 20px;
    padding: 1.5rem;
    box-shadow: 0 10px 30px -10px rgba(0,0,0,0.05);
}

.sectionTitle {
    margin: 0 0 1rem 0;
    font-size: 1.25rem;
    font-weight: 800;
    color: var(--text-color);
    border-bottom: 1px solid rgba(0,0,0,0.05);
    padding-bottom: 0.75rem;
}

.itemList {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
}

.itemRow {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
}

.itemHeader {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 1.05rem;
    color: var(--text-color);
}

.itemBadge {
    background: rgba(31, 146, 48, 0.1);
    color: var(--primary-color);
    padding: 0.2rem 0.5rem;
    border-radius: 6px;
    font-size: 0.8rem;
    font-weight: 700;
}

.mealBadge {
    background: rgba(0,0,0,0.05);
    color: var(--text-muted);
}

.itemDesc {
    margin: 0;
    font-size: 0.95rem;
    color: var(--text-muted);
    line-height: 1.4;
}

/* RECIPE STORE STYLES */
.storeSection {
    background: linear-gradient(135deg, rgba(255,255,255,0.9), rgba(255,255,255,0.6));
}

.recipeGrid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 1.25rem;
}

.recipeCard {
    background: rgba(255,255,255,0.8);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 4px 15px rgba(0,0,0,0.05);
    border: 1px solid rgba(0,0,0,0.05);
    display: flex;
    flex-direction: column;
}

.recipeImg {
    width: 100%;
    height: 140px;
    object-fit: cover;
}

.recipeContent {
    padding: 1rem;
    display: flex;
    flex-direction: column;
    flex-grow: 1;
}

.recipeTitle {
    margin: 0 0 0.75rem 0;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.2;
    color: var(--text-color);
}

.recipeMacros {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-bottom: 1rem;
    margin-top: auto;
}

.recipeMacros span {
    font-size: 0.75rem;
    background: rgba(0,0,0,0.05);
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
    font-weight: 600;
}

.addToCartBtn {
    background: var(--primary-color);
    color: white;
    border: none;
    padding: 0.6rem;
    border-radius: 8px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s;
}

.addToCartBtn:hover {
    background: #197a26;
    transform: translateY(-2px);
}

/* CART STYLES */
.cartSection {
    border-color: var(--primary-color);
    box-shadow: 0 10px 25px rgba(31, 146, 48, 0.1);
}

.cartHeader {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid rgba(0,0,0,0.05);
    padding-bottom: 1rem;
    margin-bottom: 1rem;
}

.cartSum {
    background: var(--text-color);
    color: white;
    padding: 0.5rem 1rem;
    border-radius: 99px;
    font-size: 0.9rem;
    letter-spacing: 0.05em;
}

.cartList {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.cartItem {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: rgba(255,255,255,0.6);
    padding: 0.75rem 1rem;
    border-radius: 12px;
}

.cartItemName {
    font-weight: 600;
    color: var(--text-color);
}

.cartItemActions {
    display: flex;
    align-items: center;
    gap: 1rem;
}

.cartItemCals {
    font-size: 0.9rem;
    color: var(--text-muted);
    font-weight: 600;
}

.removeBtn {
    background: #ef4444;
    color: white;
    border: none;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    cursor: pointer;
    font-weight: bold;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.2s;
}

.removeBtn:hover {
    transform: scale(1.1);
}

.errorCard {
    text-align: center;
}

/* Auth Header */
.authHeader {
    position: absolute;
    top: 1rem;
    right: 1.5rem;
    display: flex;
    align-items: center;
    gap: 1rem;
    background: rgba(255,255,255,0.7);
    padding: 0.5rem 1rem;
    border-radius: 99px;
    font-size: 0.9rem;
    color: var(--text-color);
    box-shadow: 0 4px 10px rgba(0,0,0,0.05);
    z-index: 100;
}

.logoutBtn {
    background: none;
    border: none;
    color: var(--text-muted);
    font-weight: 600;
    cursor: pointer;
    font-size: 0.85rem;
    transition: color 0.2s;
}

.logoutBtn:hover {
    color: #ef4444;
}

.dashboardHeaderActions {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1.5rem;
    margin-bottom: 0.5rem;
}

.saveBtn {
    background: #10b981;
    color: white;
    border: none;
    padding: 0.6rem 1.2rem;
    border-radius: 8px;
    font-weight: 700;
    font-size: 0.95rem;
    cursor: pointer;
    box-shadow: 0 4px 10px rgba(16, 185, 129, 0.2);
    transition: all 0.2s;
}

.saveBtn:hover:not(:disabled) {
    background: #059669;
    transform: translateY(-2px);
    box-shadow: 0 6px 15px rgba(16, 185, 129, 0.3);
}

.saveBtn:disabled {
    opacity: 0.8;
    cursor: default;
}

</style>

<style>
/* Modern Scale-Fade Transition */
.scale-fade-enter-active,
.scale-fade-leave-active {
  transition: all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.scale-fade-enter-from {
  opacity: 0;
  transform: scale(0.95) translateY(10px);
}

.scale-fade-leave-to {
  opacity: 0;
  transform: scale(1.05) translateY(-10px);
}
</style>
