<script setup>
defineProps({
  isOpen: Boolean,
  title: { type: String, default: '' },
  message: { type: String, default: '' }
})
const emit = defineEmits(['confirm', 'cancel'])
</script>
<template>
  <div v-if="isOpen" class="modal-overlay">
    <div class="modal sm">
      <div class="modal-header">
        <div style="padding:.75rem;background:rgba(255,255,255,.2);border-radius:.75rem;display:flex;">
          <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
        </div>
        <div>
          <h2 style="font-size:1.25rem;">{{ title }}</h2>
          <p style="margin:.25rem 0 0;font-size:.875rem;opacity:.9">{{ message }}</p>
        </div>
      </div>
      <div style="padding:1.5rem; display:flex; gap:.75rem;">
        <button class="btn btn-secondary" style="flex:1;justify-content:center;padding:.75rem;border-radius:.75rem;font-weight:600;" @click="emit('cancel')">Cancelar</button>
        <button class="btn btn-primary" style="flex:1;justify-content:center;padding:.75rem;border-radius:.75rem;font-weight:600;" @click="emit('confirm')">Eliminar</button>
      </div>
    </div>
  </div>
</template>
