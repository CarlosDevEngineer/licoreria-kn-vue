<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '../../lib/api'
import ConfirmModal from '../../components/ConfirmModal.vue'

const proveedores = ref([])
const loading = ref(true)
const showModal = ref(false)
const editando = ref(null)
const form = ref({ nombre:'', telefono:'', correo:'' })
const errors = ref({ nombre:'', telefono:'', correo:'' })
const showConfirm = ref(false)
const itemToDelete = ref(null)
const page = ref(1)

onMounted(fetchProveedores)
async function fetchProveedores(){ loading.value=true; try{ proveedores.value = await apiFetch('/proveedores') || [] } catch { proveedores.value=[] } finally { loading.value=false } }

function abrirNuevo(){ editando.value=null; form.value={nombre:'',telefono:'',correo:''}; errors.value={nombre:'',telefono:'',correo:''}; showModal.value=true }
function handleEdit(p){ editando.value=p.proveedor_id; form.value={nombre:p.nombre||'', telefono:p.telefono||'', correo:p.correo||''}; errors.value={nombre:'',telefono:'',correo:''}; showModal.value=true }
function validar(){
  const e={nombre:'',telefono:'',correo:''}
  if(!form.value.nombre.trim()) e.nombre='El nombre es obligatorio'
  if(form.value.telefono && !/^\d{7,8}$/.test(form.value.telefono)) e.telefono='Teléfono debe tener 7-8 dígitos'
  if(form.value.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.correo)) e.correo='Correo inválido'
  errors.value=e; return !e.nombre && !e.telefono && !e.correo
}
async function handleSubmit(){
  if(!validar()) return
  try{
    if(editando.value) await apiFetch(`/proveedores/${editando.value}`, {method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(form.value)})
    else await apiFetch('/proveedores', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(form.value)})
    showModal.value=false; await fetchProveedores()
  }catch(e){ alert(e.message || 'Error al guardar') }
}
function askDelete(id){ itemToDelete.value=id; showConfirm.value=true }
async function confirmDelete(){
  if(!itemToDelete.value) return
  try{ await apiFetch(`/proveedores/${itemToDelete.value}`,{method:'DELETE'}); await fetchProveedores() } catch(e){ alert(e.message||'Error al eliminar') }
  finally{ showConfirm.value=false; itemToDelete.value=null }
}
const itemsPorPagina=10
const totalPaginas=computed(()=>Math.max(1,Math.ceil(proveedores.value.length/itemsPorPagina)))
const dataPaginada=computed(()=>proveedores.value.slice((page.value-1)*itemsPorPagina, page.value*itemsPorPagina))
</script>
<template>
  <div>
    <div class="toolbar">
      <h1 class="page-title" style="margin:0">Proveedores</h1>
      <button class="btn btn-primary" @click="abrirNuevo">
        <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/></svg>
        Nuevo Proveedor
      </button>
    </div>
    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <div v-else class="table-wrap">
      <table>
        <thead><tr><th></th><th>Nombre</th><th>Teléfono</th><th>Correo</th><th>Acciones</th></tr></thead>
        <tbody>
          <tr v-for="(p, idx) in dataPaginada" :key="p.proveedor_id">
            <td>{{ (page-1)*itemsPorPagina + idx + 1 }}</td>
            <td>{{ p.nombre }}</td>
            <td>{{ p.telefono || '-' }}</td>
            <td>{{ p.correo || '-' }}</td>
            <td>
              <div class="actions">
                <button class="action-btn action-edit" @click="handleEdit(p)" title="Editar"><svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg></button>
                <button class="action-btn action-delete" @click="askDelete(p.proveedor_id)" title="Eliminar"><svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>
              </div>
            </td>
          </tr>
          <tr v-if="dataPaginada.length===0"><td colspan="5" class="empty">No hay proveedores</td></tr>
        </tbody>
      </table>
      <div v-if="totalPaginas>1" class="pagination">
        <span class="muted" style="font-size:.875rem">{{ (page-1)*itemsPorPagina + 1 }}-{{ Math.min(page*itemsPorPagina, proveedores.length) }} de {{ proveedores.length }}</span>
        <div style="display:flex;gap:.25rem;">
          <button class="page-btn" :disabled="page===1" @click="page--">‹</button>
          <button v-for="p in totalPaginas" :key="p" class="page-btn" :class="{active:p===page}" @click="page=p">{{ p }}</button>
          <button class="page-btn" :disabled="page===totalPaginas" @click="page++">›</button>
        </div>
      </div>
    </div>

    <div v-if="showModal" class="modal-overlay">
      <div class="modal sm">
        <div class="modal-header">
          <div style="padding:.75rem;background:rgba(255,255,255,.2);border-radius:.75rem;display:flex;"><svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg></div>
          <h2>{{ editando ? 'Editar Proveedor' : 'Nuevo Proveedor' }}</h2>
        </div>
        <form class="modal-body" @submit.prevent="handleSubmit">
          <div class="form-group"><label>Nombre</label><input class="form-control" :class="{error:errors.nombre}" v-model="form.nombre" required /><p v-if="errors.nombre" class="error-text">{{ errors.nombre }}</p></div>
          <div class="form-group"><label>Teléfono</label><input class="form-control" :class="{error:errors.telefono}" v-model="form.telefono" maxlength="8" /><p v-if="errors.telefono" class="error-text">{{ errors.telefono }}</p></div>
          <div class="form-group"><label>Correo</label><input type="email" class="form-control" :class="{error:errors.correo}" v-model="form.correo" /><p v-if="errors.correo" class="error-text">{{ errors.correo }}</p></div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Guardar</button>
            <button type="button" class="btn btn-secondary" @click="showModal=false">Cancelar</button>
          </div>
        </form>
      </div>
    </div>
    <ConfirmModal :is-open="showConfirm" title="Eliminar Proveedor" message="¿Seguro que deseas eliminar este proveedor?" @confirm="confirmDelete" @cancel="showConfirm=false" />
  </div>
</template>
