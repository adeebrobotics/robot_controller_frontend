<template>
    <div class="form-group">
        <label for="group-z_min">Z Min (mm): </label>
        <InputNumber v-model.number="cfgWL.z_min" id="group-z_min" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-z_max">Z Max (mm): </label>
        <InputNumber v-model.number="cfgWL.z_max" id="group-z_max" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
    <div class="form-group">
        <label for="group-r_xy_max">R XY Max (mm): </label>
        <InputNumber v-model.number="cfgWL.r_xy_max" id="group-r_xy_max" mode="decimal" :step="0.1" :disabled="!editEnabled" />
    </div>
</template>

<script setup lang="ts">
import { ref, defineProps, watch, onMounted } from 'vue';
import type { CylindricalZ } from '@/stores/controller';
import InputNumber from 'primevue/inputnumber';

const props = defineProps<{
  cylindricalZType: CylindricalZ;
  editEnabled: boolean;
}>();

const cfgWL = ref<CylindricalZ>(props.cylindricalZType);

watch(() => props.cylindricalZType, (newVal) => {
    cfgWL.value = newVal;
});
onMounted(() => { cfgWL.value = props.cylindricalZType; });

</script>

<style scoped>
.form-group {
  display: flex;
  flex-direction: column; /* Stack label and input vertically */
}
</style>

