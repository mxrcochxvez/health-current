<script setup lang="ts">
import { ref } from 'vue'

const viewState = ref<'landing' | 'form' | 'loading' | 'results'>('landing')
const analysisResult = ref('')

const formData = ref({
  age: '',
  weight: '',
  activity: ''
})

const startForm = () => {
    viewState.value = 'form'
}

const cancelForm = () => {
    viewState.value = 'landing'
    // Optional: reset form
    formData.value = { age: '', weight: '', activity: '' }
}

const resetApp = () => {
    viewState.value = 'landing'
    formData.value = { age: '', weight: '', activity: '' }
    analysisResult.value = ''
}

const submitForm = async () => {
    viewState.value = 'loading'
    try {
        const response = await $fetch<{ analysis: string, provider: string }>('/api/analyze', {
            method: 'POST',
            body: {
                age: formData.value.age,
                weight: formData.value.weight,
                activityLevel: formData.value.activity
            }
        })
        analysisResult.value = response.analysis
        viewState.value = 'results'
    } catch (e) {
        console.error(e)
        // Fallback or error state handling gracefully
        analysisResult.value = "### Oops\n\nSomething went wrong while syncing with your body. Please try again later."
        viewState.value = 'results'
    }
}
</script>

<template>
  <main :class="$style.pageContainer">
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
          
          <div :class="$style.inputGroup">
            <label for="age">Age</label>
            <input id="age" type="number" min="1" required placeholder="Years" v-model="formData.age" />
          </div>

          <div :class="$style.inputGroup">
            <label for="weight">Weight</label>
            <div :class="$style.inputWithUnit">
              <input id="weight" type="number" min="1" required placeholder="e.g. 150" v-model="formData.weight" />
              <span :class="$style.unit">lbs</span>
            </div>
          </div>

          <div :class="$style.inputGroup">
            <label for="activity">Activity Level</label>
            <div :class="$style.selectWrapper">
              <select id="activity" required v-model="formData.activity">
                <option value="" disabled selected>Select activity level</option>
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

      <!-- RESULTS -->
      <div v-else :class="$style.resultsSection" key="results">
         <div :class="[$style.glassCard, $style.resultsCard]">
             <h2 :class="$style.resultsTitle">Your Health Profile</h2>
             <!-- In a full app we would use a markdown parser component. For MVP, we render raw text with basic whitespace preservation -->
             <div :class="$style.markdownRender">
                 <pre :class="$style.preText">{{ analysisResult }}</pre>
             </div>
             <button :class="$style.resetAction" @click="resetApp">Start Over</button>
         </div>
      </div>

    </transition>
  </main>
</template>

<style module>
.pageContainer {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  padding: 1rem;
  box-sizing: border-box;
  overflow: hidden;
}

.landingSection, .formSection, .loadingSection, .resultsSection {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  width: 100%;
  max-width: 480px;
}

/* Specific wide width for results to read easier */
.resultsSection {
  max-width: 540px;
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
  gap: 1.5rem;
  background: var(--card-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--card-border);
  padding: 2.5rem;
  border-radius: 24px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.05);
  box-sizing: border-box;
  text-align: left;
}

.resultsCard {
  gap: 1rem;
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

.resultsTitle {
  font-size: 1.75rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  margin: 0 0 1rem 0;
  color: var(--primary-color);
  text-align: center;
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

.inputWithUnit {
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

.selectWrapper {
  position: relative;
}

.selectWrapper select {
  appearance: none;
  -webkit-appearance: none;
  padding-right: 3rem;
  cursor: pointer;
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

.resetAction {
  margin-top: 1rem;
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

/* Loading state animations */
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

.loadingText {
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--text-color);
  margin: 0 0 0.5rem 0;
}

.loadingSubtext {
  color: var(--text-muted);
  margin: 0;
}

.markdownRender {
  background: rgba(255, 255, 255, 0.5);
  padding: 1.5rem;
  border-radius: 16px;
  border: 1px solid rgba(0,0,0,0.05);
  max-height: 50vh;
  overflow-y: auto;
}

.preText {
  white-space: pre-wrap;
  font-family: inherit;
  font-size: 1rem;
  line-height: 1.6;
  color: var(--text-color);
  margin: 0;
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

