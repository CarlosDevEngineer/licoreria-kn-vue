<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { API_BASE, setSession, decodeRoleFromToken } from '../lib/api'

const router = useRouter()
const username = ref('')
const password = ref('')
const showPassword = ref(false)
const error = ref('')
const loading = ref(false)

async function handleLogin() {
  error.value = ''
  loading.value = true
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: username.value, password: password.value })
    })
    const data = await res.json()
    if (!res.ok) {
      error.value = data.error || 'Error al iniciar sesión'
      return
    }
    const decoded = decodeRoleFromToken(data.token)
    setSession({ token: data.token, rol: decoded.rol, username: decoded.username })
    router.replace(decoded.rol === 'admin' ? '/dashboard/admin' : '/dashboard/vendedor')
  } catch (e) {
    error.value = 'Error de conexión'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-bg"></div>
    <div class="login-wrap">
      <div class="login-card">
        <div style="text-align:center; margin-bottom:2.5rem;">
          <div class="login-logo">
            <img src="/LogoLicoreria.png" alt="Logo" />
          </div>
          <h1 class="login-title">Drew Grand Reserve</h1>
          <p class="login-sub">Bienvenido al sistema</p>
        </div>

        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label>Usuario</label>
            <div class="input-icon-wrap">
              <span class="input-icon">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
              </span>
              <input v-model="username" type="text" class="form-control input-pad-left" placeholder="Tu nombre de usuario" required />
            </div>
          </div>

          <div class="form-group">
            <label>Contraseña</label>
            <div class="input-icon-wrap">
              <span class="input-icon">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
              </span>
              <input v-model="password" :type="showPassword ? 'text' : 'password'" class="form-control input-pad-left input-pad-right" placeholder="••••••••" required />
              <button type="button" class="toggle-pass" @click="showPassword = !showPassword">
                <svg v-if="showPassword" fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                <svg v-else fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
              </button>
            </div>
          </div>

          <div v-if="error" class="alert-error">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" width="20" height="20" style="flex-shrink:0"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            <span>{{ error }}</span>
          </div>

          <button type="submit" class="btn-login" :disabled="loading">
            {{ loading ? 'Iniciando...' : 'Iniciar Sesión' }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
