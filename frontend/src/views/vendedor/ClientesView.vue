<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '../../lib/api'

const clientes = ref([])
const loading = ref(true)
const busqueda = ref('')
const page = ref(1)

onMounted(async () => {
  try { clientes.value = await apiFetch('/clientes') || [] } catch { clientes.value = [] } finally { loading.value = false }
})

const filtrados = computed(() => {
  const q = busqueda.value.toLowerCase().trim()
  if (!q) return clientes.value
  return clientes.value.filter(c => (c.nombre||'').toLowerCase().includes(q) || (c.nit_ci||'').includes(q))
})
const itemsPorPagina = 10
const totalPaginas = computed(() => Math.max(1, Math.ceil(filtrados.value.length / itemsPorPagina)))
const dataPaginada = computed(() => filtrados.value.slice((page.value-1)*itemsPorPagina, page.value*itemsPorPagina))
</script>
<template>
  <div>
    <div class="toolbar"><h1 class="page-title" style="margin:0">Clientes</h1></div>
    <div style="margin-bottom:1rem;"><input class="search" v-model="busqueda" @input="page=1" placeholder="Buscar cliente por nombre o NIT/CI..." /></div>
    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <div v-else class="table-wrap">
      <table>
        <thead><tr><th></th><th>NIT/CI</th><th>Nombre</th><th>Celular</th></tr></thead>
        <tbody>
          <tr v-for="(c, idx) in dataPaginada" :key="c.cliente_id">
            <td>{{ (page-1)*itemsPorPagina + idx + 1 }}</td>
            <td>{{ c.nit_ci }}</td>
            <td>{{ c.nombre }}</td>
            <td>{{ c.celular || '-' }}</td>
          </tr>
          <tr v-if="dataPaginada.length===0"><td colspan="4" class="empty">No se encontraron clientes</td></tr>
        </tbody>
      </table>
      <div v-if="totalPaginas>1" class="pagination">
        <span class="muted" style="font-size:.875rem">{{ (page-1)*itemsPorPagina + 1 }}-{{ Math.min(page*itemsPorPagina, filtrados.length) }} de {{ filtrados.length }}</span>
        <div style="display:flex;gap:.25rem;">
          <button class="page-btn" :disabled="page===1" @click="page--">‹</button>
          <button class="page-btn" :disabled="page===totalPaginas" @click="page++">›</button>
        </div>
      </div>
    </div>
  </div>
</template>
