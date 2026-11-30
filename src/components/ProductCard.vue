<template>
  <q-card flat bordered class="product-card">
    <div
      class="product-art"
      :class="[`art-${product.color || 'mint'}`, { 'product-art-unavailable': !product.available }]"
    >
      <img
        v-if="hasImage"
        :src="imageUrl"
        :alt="product.name"
        class="product-art-image"
        @error="imageFailed = true"
      />
      <q-icon v-if="!hasImage" :name="product.icon || 'restaurant'" />
      <q-badge v-if="product.popular" class="popular-badge" rounded>
        <q-icon name="local_fire_department" size="13px" /> Favorit
      </q-badge>
      <q-badge v-if="!product.available" class="stock-badge stock-empty">Nonaktif</q-badge>
    </div>
    <q-card-section class="product-card-body">
      <div class="product-category">{{ product.category }}</div>
      <div class="product-name">{{ product.name }}</div>
      <div class="product-card-bottom">
        <div class="product-price">{{ formatPrice(product.price) }}</div>
        <q-btn
          v-if="canManage"
          flat
          round
          dense
          icon="more_horiz"
          color="grey-7"
          aria-label="Aksi barang"
        >
          <q-menu anchor="bottom right" self="top right">
            <q-list dense style="min-width: 160px">
              <q-item clickable v-close-popup @click="$emit('edit', product)">
                <q-item-section avatar><q-icon name="edit" /></q-item-section>
                <q-item-section>Edit barang</q-item-section>
              </q-item>
              <q-item clickable v-close-popup @click="$emit('toggle', product)">
                <q-item-section avatar>
                  <q-icon :name="product.available ? 'visibility_off' : 'visibility'" />
                </q-item-section>
                <q-item-section>{{
                  product.available ? 'Nonaktifkan menu' : 'Aktifkan menu'
                }}</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>
    </q-card-section>
    <div v-if="!product.available" class="product-unavailable">Tidak tersedia</div>
  </q-card>
</template>

<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  product: { type: Object, required: true },
  canManage: { type: Boolean, default: true },
})
defineEmits(['edit', 'toggle'])

const imageFailed = ref(false)
const imageUrl = computed(() => props.product.image || props.product.gambar || null)
const hasImage = computed(() => Boolean(imageUrl.value) && !imageFailed.value)

watch(
  () => imageUrl.value,
  () => {
    imageFailed.value = false
  },
)

function formatPrice(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}
</script>

<style scoped>
.product-art-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 1;
}
</style>
