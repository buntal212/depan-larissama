<template>
  <q-dialog :model-value="modelValue" @update:model-value="$emit('update:modelValue', $event)">
    <q-card class="product-form-dialog">
      <q-card-section class="dialog-header">
        <div class="dialog-header-copy">
          <div class="dialog-eyebrow">KATALOG MENU</div>
          <div class="text-h6 dialog-title">{{ isEditing ? 'Edit menu' : 'Tambah menu' }}</div>
          <div class="dialog-subtitle">
            {{
              isEditing
                ? 'Perbarui kode, kategori, nama, dan harga jual menu.'
                : 'Kode menu dibuat otomatis setelah menu disimpan.'
            }}
          </div>
        </div>
        <q-btn
          class="dialog-header-close"
          flat
          round
          dense
          icon="close"
          aria-label="Tutup"
          @click="close"
        />
      </q-card-section>

      <q-separator />

      <q-form class="q-pa-lg" @submit.prevent="submitForm">
        <q-input
          v-if="isEditing"
          v-model.trim="form.code"
          outlined
          autofocus
          label="Kode menu"
          placeholder="Kode menu"
          :rules="[
            (value) => !!value || 'Kode menu perlu diisi',
            (value) => value.length <= 30 || 'Maksimal 30 karakter',
          ]"
        />
        <q-input
          v-model.trim="form.name"
          outlined
          :autofocus="!isEditing"
          label="Nama menu"
          placeholder="Contoh: Nasi Goreng Spesial"
          :rules="[
            (value) => !!value || 'Nama menu perlu diisi',
            (value) => value.length <= 150 || 'Maksimal 150 karakter',
          ]"
        />

        <div class="product-photo-section q-mb-md">
          <div class="text-caption text-weight-medium q-mb-xs">Foto Menu (Opsional)</div>
          <div class="row items-center q-gutter-md">
            <div class="product-photo-preview">
              <img
                v-if="currentPhotoUrl"
                :src="currentPhotoUrl"
                alt="Preview foto menu"
                class="photo-thumbnail"
              />
              <div v-else class="photo-placeholder">
                <q-icon name="restaurant" size="28px" color="grey-5" />
              </div>
            </div>
            <div class="col">
              <q-file
                v-model="photoFile"
                outlined
                dense
                clearable
                accept="image/png,image/jpeg,image/webp"
                label="Pilih foto (PNG/JPG/WebP, maks. 2 MiB)"
                @update:model-value="onPhotoSelected"
              >
                <template #prepend><q-icon name="add_a_photo" /></template>
              </q-file>
              <div v-if="currentPhotoUrl" class="q-mt-xs">
                <q-btn
                  flat
                  dense
                  no-caps
                  color="negative"
                  icon="delete_outline"
                  label="Hapus foto"
                  @click="handleRemovePhoto"
                />
              </div>
            </div>
          </div>
        </div>
        <div class="row q-col-gutter-md">
          <div class="col-12 col-sm-6">
            <q-select
              v-model="form.categoryId"
              outlined
              emit-value
              map-options
              label="Kategori"
              :options="categoryOptions"
              :rules="[(value) => !!value || 'Pilih kategori']"
            />
          </div>
          <div class="col-12 col-sm-6">
            <CurrencyInput
              v-model="form.price"
              label="Harga jual"
              min="0.01"
              :rules="[(value) => Number(form.price) > 0 || 'Harga harus lebih dari nol']"
            />
          </div>
        </div>
        <q-input
          v-model.trim="form.description"
          outlined
          type="textarea"
          autogrow
          label="Deskripsi (opsional)"
        />
        <q-toggle v-model="form.available" color="secondary" label="Menu aktif" />

        <div class="row justify-end q-gutter-sm q-mt-lg">
          <q-btn outline no-caps color="grey-8" label="Batal" @click="close" />
          <q-btn
            unelevated
            no-caps
            color="primary"
            :label="isEditing ? 'Simpan perubahan' : 'Tambah menu'"
            type="submit"
            :loading="saving"
          />
        </div>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import CurrencyInput from '@/components/CurrencyInput.vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  product: { type: Object, default: null },
  categories: { type: Array, default: () => [] },
  saving: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'save'])
const $q = useQuasar()

const blankForm = () => ({
  code: '',
  name: '',
  categoryId: '',
  category: '',
  price: null,
  description: '',
  available: true,
  icon: 'restaurant',
  color: 'mint',
  popular: false,
  gambar: null,
  image: null,
  removePhoto: false,
})
const form = reactive(blankForm())
const isEditing = computed(() => Boolean(props.product))
const categoryOptions = computed(() =>
  props.categories
    .filter((category) => category.active)
    .map((category) => ({ label: category.name, value: category.id })),
)

const photoFile = ref(null)
const photoPreviewUrl = ref('')

const currentPhotoUrl = computed(() => {
  if (photoPreviewUrl.value) return photoPreviewUrl.value
  if (!form.removePhoto && (form.gambar || form.image)) {
    return form.gambar || form.image
  }
  return null
})

function onPhotoSelected(file) {
  if (photoPreviewUrl.value) {
    URL.revokeObjectURL(photoPreviewUrl.value)
    photoPreviewUrl.value = ''
  }

  if (!file) return

  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp']
  if (!allowedTypes.includes(file.type)) {
    $q.notify({
      type: 'warning',
      message: 'Format file tidak didukung. Harap pilih gambar JPEG, PNG, atau WebP.',
    })
    photoFile.value = null
    return
  }

  if (file.size > 2 * 1024 * 1024) {
    $q.notify({
      type: 'warning',
      message: 'Ukuran file melebihi 2 MiB. Harap pilih gambar dengan ukuran lebih kecil.',
    })
    photoFile.value = null
    return
  }

  photoPreviewUrl.value = URL.createObjectURL(file)
  form.removePhoto = false
}

function handleRemovePhoto() {
  if (!window.confirm('Apakah Anda yakin ingin menghapus foto menu ini?')) return

  if (photoPreviewUrl.value) {
    URL.revokeObjectURL(photoPreviewUrl.value)
    photoPreviewUrl.value = ''
  }
  photoFile.value = null
  form.gambar = null
  form.image = null
  form.removePhoto = true
}

watch(
  () => [props.modelValue, props.product],
  ([isOpen, product]) => {
    if (isOpen) {
      if (photoPreviewUrl.value) {
        URL.revokeObjectURL(photoPreviewUrl.value)
        photoPreviewUrl.value = ''
      }
      photoFile.value = null

      Object.assign(
        form,
        product
          ? { ...blankForm(), ...product, price: Number(product.price) }
          : {
              ...blankForm(),
              categoryId: categoryOptions.value[0]?.value || '',
            },
      )
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (photoPreviewUrl.value) {
    URL.revokeObjectURL(photoPreviewUrl.value)
  }
})

function close() {
  emit('update:modelValue', false)
}

function submitForm() {
  const category = props.categories.find((item) => item.id === form.categoryId)
  emit('save', {
    ...form,
    code: form.code.trim(),
    name: form.name.trim(),
    category: category?.name || form.category,
    price: Number(form.price),
    description: form.description.trim(),
    photoFile: photoFile.value,
    removePhoto: Boolean(form.removePhoto),
  })
}
</script>

<style scoped>
.product-photo-preview {
  width: 72px;
  height: 72px;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #e0e0e0;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fafafa;
}

.photo-thumbnail {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
