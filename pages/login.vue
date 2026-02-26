<template>
  <main :class="$style.pageContainer">
    <div :class="$style.authSection">
      <div :class="$style.contentWrapper">
        <h1 :class="$style.welcomeTitle">Health Current</h1>
        <p :class="$style.tagline">Sync with your body. Securely.</p>
      </div>

      <form @submit.prevent="handleAuth" :class="$style.glassCard">
        <div :class="$style.formHeader">
          <h2 :class="$style.formTitle">{{ mode === 'login' ? 'Welcome Back' : 'Create Account' }}</h2>
          <p :class="$style.formSubtitle">
            {{ mode === 'login' ? 'Sign in to access your dashboard.' : 'Sign up to build your profile.' }}
          </p>
        </div>

        <div v-if="errorMsg" :class="$style.errorAlert">{{ errorMsg }}</div>
        <div v-if="successMsg" :class="$style.successAlert">{{ successMsg }}</div>

        <div :class="$style.inputGroup">
          <label for="email">Email Address</label>
          <input id="email" type="email" required v-model="email" placeholder="you@example.com" />
        </div>

        <div :class="$style.inputGroup">
          <label for="password">Password</label>
          <input id="password" type="password" required v-model="password" minlength="8" placeholder="••••••••" />
        </div>

        <div :class="$style.formActions">
          <button type="submit" :class="$style.submitAction" :disabled="loading || !canSubmit">
            {{ loading ? 'Processing...' : (mode === 'login' ? 'Sign In' : 'Sign Up') }}
          </button>
        </div>
        
        <div :class="$style.toggleMode">
          <button type="button" @click="mode = mode === 'login' ? 'register' : 'login'" :class="$style.toggleBtn">
            {{ mode === 'login' ? "Don't have an account? Sign up" : "Already have an account? Log in" }}
          </button>
        </div>
      </form>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const supabase = useSupabaseClient()
const user = useSupabaseUser()

const mode = ref<'login' | 'register'>('login')
const email = ref('')
const password = ref('')
const loading = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

const canSubmit = computed(() => {
  return email.value.trim().length > 0 && password.value.length > 0
})

const getErrorMessage = (error: unknown, fallback = 'An error occurred during authentication.') => {
  if (typeof error === 'object' && error && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return fallback
}

watch(
  user,
  async (currentUser) => {
    if (currentUser) {
      await navigateTo('/')
    }
  },
  { immediate: true }
)

const handleAuth = async () => {
  if (!canSubmit.value) return

  loading.value = true
  errorMsg.value = ''
  successMsg.value = ''

  const normalizedEmail = email.value.trim().toLowerCase()

  try {
    if (mode.value === 'register') {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: password.value
      })
      if (error) throw error

      const requiresConfirmation = !data.session
      successMsg.value = requiresConfirmation
        ? 'Account created. Check your email to confirm your account before logging in.'
        : 'Account created and signed in successfully.'

      if (data.session) {
        await navigateTo('/')
        return
      }
      mode.value = 'login'
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password: password.value
      })
      if (error) throw error
      await navigateTo('/')
    }
  } catch (error) {
    errorMsg.value = getErrorMessage(error)
  } finally {
    loading.value = false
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
}

.authSection {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 480px;
}

.contentWrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 2rem;
}

.welcomeTitle {
  font-size: 3rem;
  font-weight: 900;
  letter-spacing: -0.05em;
  margin: 0 0 0.5rem 0;
  color: var(--text-color);
  line-height: 1.1;
  text-align: center;
}

.tagline {
  font-size: 1.25rem;
  color: var(--text-muted);
  margin: 0;
  font-weight: 400;
  letter-spacing: -0.02em;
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

.formHeader {
  margin-bottom: 0.5rem;
}

.formTitle {
  font-size: 1.5rem;
  font-weight: 800;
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
  color: var(--text-muted);
}

.inputGroup input {
  width: 100%;
  padding: 0.875rem 1rem;
  border: 1px solid rgba(0,0,0,0.1);
  border-radius: 12px;
  font-size: 1.1rem;
  font-weight: 500;
  background-color: rgba(255,255,255,0.8);
  color: var(--text-color);
  box-sizing: border-box;
  transition: all 0.2s ease;
}

.inputGroup input:focus {
  outline: none;
  border-color: var(--primary-color);
  background-color: #ffffff;
  box-shadow: 0 0 0 4px rgba(31, 146, 48, 0.1);
}

.formActions {
  margin-top: 1rem;
}

.submitAction {
  width: 100%;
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

.submitAction:hover:not(:disabled) {
  background-color: var(--primary-color);
  transform: translateY(-2px);
  box-shadow: 0 10px 20px rgba(31, 146, 48, 0.2);
}

.submitAction:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.toggleMode {
  text-align: center;
  margin-top: 0.5rem;
}

.toggleBtn {
  background: none;
  border: none;
  color: var(--primary-color);
  font-weight: 600;
  cursor: pointer;
  font-size: 0.95rem;
}

.toggleBtn:hover {
  text-decoration: underline;
}

.errorAlert {
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
  padding: 0.75rem;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  text-align: center;
}

.successAlert {
  background: rgba(31, 146, 48, 0.1);
  color: var(--primary-color);
  padding: 0.75rem;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  text-align: center;
}
</style>
