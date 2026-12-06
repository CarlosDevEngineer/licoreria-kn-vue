<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { clearSession } from '../lib/api'

const props = defineProps({
  role: { type: String, required: true },
  menuItems: { type: Array, required: true }
})

const route = useRoute()
const router = useRouter()
const sidebarOpen = ref(true)
const mobileSidebarOpen = ref(false)

const panelLabel = computed(() => props.role === 'admin' ? 'Panel Admin' : 'Panel Vendedor')

function handleLogout() {
  clearSession()
  router.replace('/login')
}
function isActive(href) {
  return route.path === href
}
</script>

<template>
  <div class="app-shell">
    <button class="mobile-menu-btn" @click="mobileSidebarOpen = true" aria-label="Abrir menú">
      <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="color:#4b5563"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
    </button>

    <div v-if="mobileSidebarOpen" class="mobile-overlay" @click="mobileSidebarOpen = false"></div>

    <aside class="sidebar desktop" :class="sidebarOpen ? 'open' : 'closed'">
      <div class="sidebar-header">
        <button class="icon-btn" @click="sidebarOpen = !sidebarOpen" aria-label="Toggle sidebar">
          <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24" :style="{transform: sidebarOpen ? 'none' : 'rotate(180deg)', transition:'transform .3s'}"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
        <div class="brand" v-if="sidebarOpen">
          <div class="brand-logo"><img src="/LogoLicoreria.png" alt="Logo" /></div>
          <div class="brand-text">
            <div class="brand-title">Drew Grand Reserve</div>
            <div class="brand-sub">{{ panelLabel }}</div>
          </div>
        </div>
        <div v-else class="brand-logo" style="margin:0 auto;"><img src="/LogoLicoreria.png" alt="Logo" /></div>
      </div>

      <nav class="nav">
        <router-link v-for="item in menuItems" :key="item.href" :to="item.href" class="nav-link" :class="{active: isActive(item.href)}" @click="mobileSidebarOpen = false">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="item.icon"/></svg>
          <span class="nav-label">{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <button class="logout" @click="handleLogout">
          <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="flex-shrink:0"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
          <span class="nav-label">Cerrar Sesión</span>
        </button>
      </div>
    </aside>

    <aside class="sidebar mobile" :class="{open: mobileSidebarOpen}">
      <div class="sidebar-header" style="justify-content:space-between;">
        <div class="brand">
          <div class="brand-logo"><img src="/LogoLicoreria.png" alt="Logo" /></div>
          <div class="brand-text">
            <div class="brand-title">Drew Grand Reserve</div>
            <div class="brand-sub">{{ panelLabel }}</div>
          </div>
        </div>
        <button class="icon-btn" @click="mobileSidebarOpen = false" aria-label="Cerrar">
          <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>
      <nav class="nav">
        <router-link v-for="item in menuItems" :key="item.href" :to="item.href" class="nav-link" :class="{active: isActive(item.href)}" @click="mobileSidebarOpen = false">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="item.icon"/></svg>
          <span>{{ item.label }}</span>
        </router-link>
      </nav>
      <div class="sidebar-footer">
        <button class="logout" @click="handleLogout">
          <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="flex-shrink:0"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </aside>

    <main class="main">
      <router-view />
    </main>
  </div>
</template>
