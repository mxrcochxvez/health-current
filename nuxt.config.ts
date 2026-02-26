// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    supabaseServiceKey: process.env.SUPABASE_SERVICE_KEY,
    public: {
      supabase: {
        url: process.env.SUPABASE_URL,
        key: process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY
      }
    }
  },
  modules: [
    '@nuxt/fonts',
    '@nuxtjs/supabase'
  ],
  supabase: {
    redirectOptions: {
      login: '/login',
      callback: '/confirm',
      include: [],
      exclude: ['/'], // Only the landing page '/' is completely public by default, wait no, index.vue is the whole app. Let's exclude everything and manually protect.
    }
  },
  nitro: {
    preset: 'cloudflare-pages'
  }
})
