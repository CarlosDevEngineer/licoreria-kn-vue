<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '../../lib/api'
import ConfirmModal from '../../components/ConfirmModal.vue'

const clientes = ref([])
const loading = ref(true)
const showModal = ref(false)
const editando = ref(null)
const form = ref({ nit_ci: '', nombre: '', celular: '' })
const errors = ref({ nombre: '', nit_ci: '', celular: '' })
const backendError = ref('')
const duplicados = ref([])
const showConfirm = ref(false)
const itemToDelete = ref(null)
const page = ref(1)
const busqueda = ref('')

const SOLO_LETRAS = /^[a-zA-ZÁÉÍÓÚáéíóúÑñ\s]*$/
const SOLO_DIGITOS = /^\d*$/

onMounted(fetchClientes)

async function fetchClientes() {
  loading.value = true
  try { clientes.value = await apiFetch('/clientes') || [] } catch { clientes.value = [] } finally { loading.value = false }
}
function validarCampo(name, value) {
  let error = ''
  if (name === 'nombre' && !SOLO_LETRAS.test(value)) error = 'El nombre solo puede contener letras'
  if (name === 'nit_ci') {
    if (!SOLO_DIGITOS.test(value)) error = 'El NIT/CI solo puede contener números'
    else if (value.length < 7 || value.length > 12) error = 'El NIT/CI debe tener entre 7 y 12 dígitos'
  }
  if (name === 'celular' && value) {
    if (!SOLO_DIGITOS.test(value)) error = 'El celular solo puede contener números'
    else if (value.length !== 8) error = 'El celular debe tener 8 dígitos'
  }
  errors.value[name] = error
  return error
}
function onInput(name, value) {
  form.value[name] = value
  backendError.value = ''
  duplicados.value = duplicados.value.filter(c => c !== name)
  validarCampo(name, value)
}
function abrirNuevo() {
  showModal.value = true; editando.value = null
  form.value = { nit_ci: '', nombre: '', celular: '' }
  errors.value = { nombre: '', nit_ci: '', celular: '' }
  duplicados.value = []; backendError.value = ''
}
function handleEdit(c) {
  editando.value = c.cliente_id
  form.value = { nit_ci: c.nit_ci, nombre: c.nombre, celular: c.celular || '' }
  errors.value = { nombre: '', nit_ci: '', celular: '' }
  duplicados.value = []; backendError.value = ''; showModal.value = true
}
async function handleSubmit() {
  const e1 = validarCampo('nombre', form.value.nombre)
  const e2 = validarCampo('nit_ci', form.value.nit_ci)
  const e3 = validarCampo('celular', form.value.celular)
  if (e1 || e2 || e3) return
  backendError.value = ''
  try {
    if (editando.value) await apiFetch(`/clientes/${editando.value}`, { method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify(form.value) })
    else await apiFetch('/clientes', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(form.value) })
    showModal.value = false; await fetchClientes()
  } catch (e) {
    backendError.value = e.message || 'Error al guardar'
    if (e.data?.campos) duplicados.value = e.data.campos
  }
}
function askDelete(id) { itemToDelete.value = id; showConfirm.value = true }
async function confirmDelete() {
  if (!itemToDelete.value) return
  try { await apiFetch(`/clientes/${itemToDelete.value}`, { method:'DELETE' }); await fetchClientes() }
  catch (e) { alert('Error al eliminar: ' + (e.message || 'Error desconocido')) }
  finally { showConfirm.value = false; itemToDelete.value = null }
}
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
    <div class="toolbar">
      <h1 class="page-title" style="margin:0">Clientes</h1>
      <button class="btn btn-primary" @click="abrirNuevo">
        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
        Nuevo Cliente
      </button>
    </div>

    <div style="margin-bottom:1rem;">
      <input class="search" v-model="busqueda" @input="page=1" placeholder="Buscar cliente por nombre o NIT/CI..." />
    </div>

    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <div v-else class="table-wrap">
      <table>
        <thead><tr><th></th><th>NIT/CI</th><th>Nombre</th><th>Celular</th><th>Acciones</th></tr></thead>
        <tbody>
          <tr v-for="(c, idx) in dataPaginada" :key="c.cliente_id">
            <td>{{ (page-1)*itemsPorPagina + idx + 1 }}</td>
            <td>{{ c.nit_ci }}</td>
            <td>{{ c.nombre }}</td>
            <td>{{ c.celular || '-' }}</td>
            <td>
              <div class="actions">
                <button class="action-btn action-edit" @click="handleEdit(c)" title="Editar">
                  <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                </button>
                <button class="action-btn action-delete" @click="askDelete(c.cliente_id)" title="Eliminar">
                  <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="dataPaginada.length===0"><td colspan="5" class="empty">No se encontraron clientes</td></tr>
        </tbody>
      </table>
      <div v-if="totalPaginas > 1" class="pagination">
        <span class="muted" style="font-size:.875rem">{{ (page-1)*itemsPorPagina + 1 }}-{{ Math.min(page*itemsPorPagina, filtrados.length) }} de {{ filtrados.length }}</span>
        <div style="display:flex;gap:.25rem;">
          <button class="page-btn" :disabled="page===1" @click="page--">‹</button>
          <button v-for="p in totalPaginas" :key="p" class="page-btn" :class="{active:p===page}" @click="page=p" v-show="totalPaginas<=5 || Math.abs(p-page)<=2 || p===1 || p===totalPaginas">{{ p }}</button>
          <button class="page-btn" :disabled="page===totalPaginas" @click="page++">›</button>
        </div>
      </div>
    </div>

    <div v-if="showModal" class="modal-overlay">
      <div class="modal sm">
        <div class="modal-header">
          <div style="padding:.75rem;background:rgba(255,255,255,.2);border-radius:.75rem;display:flex;">
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          </div>
          <h2>{{ editando ? 'Editar Cliente' : 'Nuevo Cliente' }}</h2>
        </div>
        <form class="modal-body" @submit.prevent="handleSubmit">
          <div v-if="backendError" class="alert-error" style="margin-bottom:1rem;">{{ backendError }}</div>
          <div class="form-group">
            <label>NIT/CI</label>
            <input class="form-control" :class="{error: errors.nit_ci || duplicados.includes('nit_ci')}" :value="form.nit_ci" @input="onInput('nit_ci', $event.target.value)" placeholder="Ingrese NIT o CI (7-12 dígitos)" required />
            <p v-if="errors.nit_ci" class="error-text">{{ errors.nit_ci }}</p>
          </div>
          <div class="form-group">
            <label>Nombre</label>
            <input class="form-control" :class="{error: errors.nombre || duplicados.includes('nombre')}" :value="form.nombre" @input="onInput('nombre', $event.target.value)" placeholder="Nombre completo" required />
            <p v-if="errors.nombre" class="error-text">{{ errors.nombre }}</p>
          </div>
          <div class="form-group">
            <label>Celular</label>
            <input class="form-control" :class="{error: errors.celular || duplicados.includes('celular')}" :value="form.celular" @input="onInput('celular', $event.target.value)" maxlength="8" />
            <p v-if="errors.celular" class="error-text">{{ errors.celular }}</p>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Guardar</button>
            <button type="button" class="btn btn-secondary" @click="showModal=false">Cancelar</button>
          </div>
        </form>
      </div>
    </div>

    <ConfirmModal :is-open="showConfirm" title="Eliminar Cliente" message="¿Estás seguro de que deseas eliminar este cliente? Esta acción no se puede deshacer." @confirm="confirmDelete" @cancel="showConfirm=false" />
  </div>
</template>
