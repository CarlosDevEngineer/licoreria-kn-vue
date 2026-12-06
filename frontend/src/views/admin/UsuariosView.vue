<script setup>
import { ref, computed, onMounted } from 'vue'
import { apiFetch } from '../../lib/api'
import ConfirmModal from '../../components/ConfirmModal.vue'

const usuarios = ref([])
const loading = ref(true)
const showModal = ref(false)
const editando = ref(null)
const form = ref({ nombre:'', username:'', password:'', rol:'vendedor', activo:true })
const error = ref('')
const showConfirm = ref(false)
const itemToDelete = ref(null)

onMounted(fetchUsuarios)
async function fetchUsuarios(){ loading.value=true; try{ usuarios.value = await apiFetch('/auth/users') || [] } catch { usuarios.value=[] } finally { loading.value=false } }
function abrirNuevo(){ editando.value=null; form.value={nombre:'',username:'',password:'',rol:'vendedor',activo:true}; error.value=''; showModal.value=true }
function handleEdit(u){ editando.value=u.usuario_id; form.value={nombre:u.nombre||'', username:u.username||'', password:'', rol:u.rol||'vendedor', activo:!!u.activo}; error.value=''; showModal.value=true }
async function handleSubmit(){
  error.value=''
  try{
    const payload = { ...form.value }
    if(editando.value && !payload.password) delete payload.password
    if(editando.value) await apiFetch(`/auth/users/${editando.value}`, {method:'PUT', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)})
    else await apiFetch('/auth/register', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload)})
    showModal.value=false; await fetchUsuarios()
  }catch(e){ error.value = e.message || 'Error al guardar' }
}
function askDelete(id){ itemToDelete.value=id; showConfirm.value=true }
async function confirmDelete(){
  if(!itemToDelete.value) return
  try{ await apiFetch(`/auth/users/${itemToDelete.value}`,{method:'DELETE'}); await fetchUsuarios() } catch(e){ alert(e.message||'Error al eliminar') }
  finally{ showConfirm.value=false; itemToDelete.value=null }
}
</script>
<template>
  <div>
    <div class="toolbar">
      <h1 class="page-title" style="margin:0">Usuarios</h1>
      <button class="btn btn-primary" @click="abrirNuevo">Nuevo Usuario</button>
    </div>
    <div v-if="loading" class="spinner-wrap"><div class="spinner"></div></div>
    <div v-else class="table-wrap">
      <table>
        <thead><tr><th>Nombre</th><th>Usuario</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
        <tbody>
          <tr v-for="u in usuarios" :key="u.usuario_id">
            <td>{{ u.nombre }}</td>
            <td>{{ u.username }}</td>
            <td style="text-transform:capitalize">{{ u.rol }}</td>
            <td><span class="badge" :class="u.activo ? 'badge-green':'badge-gray'">{{ u.activo ? 'Activo':'Inactivo' }}</span></td>
            <td><div class="actions">
              <button class="action-btn action-edit" @click="handleEdit(u)">Editar</button>
              <button class="action-btn action-delete" @click="askDelete(u.usuario_id)">Eliminar</button>
            </div></td>
          </tr>
          <tr v-if="usuarios.length===0"><td colspan="5" class="empty">No hay usuarios</td></tr>
        </tbody>
      </table>
    </div>
    <div v-if="showModal" class="modal-overlay">
      <div class="modal sm">
        <div class="modal-header"><h2>{{ editando ? 'Editar Usuario' : 'Nuevo Usuario' }}</h2></div>
        <form class="modal-body" @submit.prevent="handleSubmit">
          <div v-if="error" class="alert-error" style="margin-bottom:1rem;">{{ error }}</div>
          <div class="form-group"><label>Nombre</label><input class="form-control" v-model="form.nombre" required /></div>
          <div class="form-group"><label>Usuario</label><input class="form-control" v-model="form.username" required /></div>
          <div class="form-group"><label>Contraseña {{ editando ? '(dejar vacío para no cambiar)' : '' }}</label><input type="password" class="form-control" v-model="form.password" :required="!editando" /></div>
          <div class="form-group"><label>Rol</label><select class="form-control" v-model="form.rol"><option value="admin">Administrador</option><option value="vendedor">Vendedor</option></select></div>
          <label class="check-row"><input type="checkbox" v-model="form.activo" /><span style="font-weight:600;">Usuario activo</span></label>
          <div class="form-actions"><button type="submit" class="btn btn-primary">Guardar</button><button type="button" class="btn btn-secondary" @click="showModal=false">Cancelar</button></div>
        </form>
      </div>
    </div>
    <ConfirmModal :is-open="showConfirm" title="Eliminar Usuario" message="¿Seguro que deseas eliminar este usuario?" @confirm="confirmDelete" @cancel="showConfirm=false" />
  </div>
</template>
