<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getSession } from '../lib/api'
const router = useRouter()
onMounted(() => {
  const { token, rol } = getSession()
  if (!token) router.replace('/login')
  else router.replace(rol === 'admin' ? '/dashboard/admin' : '/dashboard/vendedor')
})
</script>
<template>
  <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f3f4f6">
    <div class="spinner"></div>
  </div>
</template>
