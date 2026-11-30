<template>
  <div class="location-picker-container">
    <div class="location-toolbar row items-center justify-between q-mb-sm q-gutter-y-xs">
      <div class="location-status row items-center q-gutter-x-sm">
        <q-icon name="place" color="primary" size="20px" />
        <span class="text-caption text-weight-medium">
          <template v-if="hasCoordinates">
            Koordinat: <strong>{{ formattedLat }}</strong>, <strong>{{ formattedLng }}</strong>
          </template>
          <template v-else>
            Titik koordinat belum ditentukan
          </template>
        </span>
      </div>

      <div class="location-actions row items-center q-gutter-x-sm">
        <q-btn
          v-if="editable"
          outline
          dense
          no-caps
          color="primary"
          icon="my_location"
          label="Gunakan Lokasi Saat Ini"
          :loading="locating"
          @click="getCurrentLocation"
        >
          <q-tooltip>Ambil titik koordinat dari GPS perangkat</q-tooltip>
        </q-btn>

        <q-btn
          v-if="editable && hasCoordinates"
          flat
          dense
          no-caps
          color="negative"
          icon="clear"
          label="Hapus Titik"
          @click="clearCoordinates"
        >
          <q-tooltip>Hapus koordinat lokasi warung</q-tooltip>
        </q-btn>
      </div>
    </div>

    <q-banner
      v-if="mapLoadError"
      dense
      rounded
      class="q-mb-sm bg-amber-1 text-brown-9"
    >
      <template #avatar>
        <q-icon name="warning" color="warning" />
      </template>
      Peta tidak dapat memuat tile dari OpenFreeMap (koneksi terputus atau server tidak merespons). Anda tetap dapat mengisi alamat atau koordinat secara manual.
    </q-banner>

    <div
      ref="mapContainerRef"
      class="location-map"
      :class="{ 'map-disabled': !editable }"
    ></div>

    <div class="map-hint text-caption text-grey-7 q-mt-xs">
      <template v-if="editable">
        Klik peta atau geser penanda untuk menentukan lokasi warung.
      </template>
      <template v-else>
        Titik koordinat warung pada peta.
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl'
import maplibreglWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'

setWorkerUrl(maplibreglWorkerUrl)

const props = defineProps({
  latitude: {
    type: [Number, String, null],
    default: null
  },
  longitude: {
    type: [Number, String, null],
    default: null
  },
  editable: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['update:latitude', 'update:longitude'])
const $q = useQuasar()

const mapContainerRef = ref(null)
const locating = ref(false)
const mapLoadError = ref(false)
let mapInstance = null
let markerInstance = null

// OpenFreeMap style endpoint (Liberty vector tiles style)
const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty'
const DEFAULT_CENTER = [110.370529, -7.797068] // [lng, lat] (Yogyakarta)
const DEFAULT_ZOOM = 12
const ACTIVE_ZOOM = 15

const numericLat = computed(() => {
  if (props.latitude === null || props.latitude === '' || props.latitude === undefined) return null
  const num = Number(props.latitude)
  return Number.isFinite(num) ? num : null
})

const numericLng = computed(() => {
  if (props.longitude === null || props.longitude === '' || props.longitude === undefined) return null
  const num = Number(props.longitude)
  return Number.isFinite(num) ? num : null
})

const hasCoordinates = computed(() => numericLat.value !== null && numericLng.value !== null)

const formattedLat = computed(() =>
  numericLat.value !== null ? numericLat.value.toFixed(6) : ''
)
const formattedLng = computed(() =>
  numericLng.value !== null ? numericLng.value.toFixed(6) : ''
)

function updateCoordinates(lat, lng) {
  const roundedLat = Number(Number(lat).toFixed(7))
  const roundedLng = Number(Number(lng).toFixed(7))
  emit('update:latitude', roundedLat)
  emit('update:longitude', roundedLng)
}

function clearCoordinates() {
  emit('update:latitude', null)
  emit('update:longitude', null)
  if (markerInstance) {
    markerInstance.remove()
    markerInstance = null
  }
}

function setMarkerPosition(lat, lng, pan = false) {
  if (!mapInstance) return

  if (!markerInstance) {
    markerInstance = new Marker({
      draggable: props.editable,
      color: '#176142'
    })
      .setLngLat([lng, lat])
      .addTo(mapInstance)

    markerInstance.on('dragend', () => {
      const lngLat = markerInstance.getLngLat()
      updateCoordinates(lngLat.lat, lngLat.lng)
    })
  } else {
    markerInstance.setLngLat([lng, lat])
    markerInstance.setDraggable(props.editable)
  }

  if (pan) {
    mapInstance.flyTo({
      center: [lng, lat],
      zoom: Math.max(mapInstance.getZoom(), ACTIVE_ZOOM)
    })
  }
}

function initMap() {
  if (!mapContainerRef.value || mapInstance) return

  const initialCenter = hasCoordinates.value
    ? [numericLng.value, numericLat.value]
    : DEFAULT_CENTER
  const initialZoom = hasCoordinates.value ? ACTIVE_ZOOM : DEFAULT_ZOOM

  try {
    mapInstance = new MapLibreMap({
      container: mapContainerRef.value,
      style: OPENFREEMAP_STYLE,
      center: initialCenter,
      zoom: initialZoom,
      attributionControl: true
    })

    mapInstance.addControl(new NavigationControl({ showCompass: false }), 'top-right')

    mapInstance.on('error', e => {
      // Catch tile / style load failures gracefully
      if (e?.error?.status === 404 || e?.error?.message?.includes('Failed to fetch') || e?.error?.message?.includes('NetworkError')) {
        mapLoadError.value = true
      }
    })

    mapInstance.on('load', () => {
      mapLoadError.value = false
      if (hasCoordinates.value) {
        setMarkerPosition(numericLat.value, numericLng.value, false)
      }
    })

    mapInstance.on('click', e => {
      if (!props.editable) return
      const { lng, lat } = e.lngLat
      setMarkerPosition(lat, lng, false)
      updateCoordinates(lat, lng)
    })

    nextTick(() => {
      mapInstance?.resize()
    })
  } catch {
    mapLoadError.value = true
  }
}

function getCurrentLocation() {
  if (!navigator.geolocation) {
    $q.notify({
      type: 'warning',
      message: 'Perangkat atau browser tidak mendukung fitur lokasi GPS.'
    })
    return
  }

  locating.value = true
  navigator.geolocation.getCurrentPosition(
    position => {
      locating.value = false
      const { latitude, longitude } = position.coords
      setMarkerPosition(latitude, longitude, true)
      updateCoordinates(latitude, longitude)
      $q.notify({
        type: 'positive',
        message: 'Lokasi berhasil diperbarui dari GPS perangkat.'
      })
    },
    error => {
      locating.value = false
      let msg = 'Gagal mengambil lokasi perangkat.'
      if (error.code === error.PERMISSION_DENIED) {
        msg = 'Izin akses lokasi ditolak oleh browser/perangkat.'
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        msg = 'Informasi lokasi perangkat tidak tersedia.'
      } else if (error.code === error.TIMEOUT) {
        msg = 'Permintaan lokasi perangkat melampaui batas waktu.'
      }
      $q.notify({
        type: 'negative',
        message: msg
      })
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }
  )
}

watch(
  () => [numericLat.value, numericLng.value],
  ([lat, lng]) => {
    if (!mapInstance) return
    if (lat !== null && lng !== null) {
      setMarkerPosition(lat, lng, false)
    } else if (markerInstance) {
      markerInstance.remove()
      markerInstance = null
    }
  }
)

watch(
  () => props.editable,
  newEditable => {
    if (markerInstance) {
      markerInstance.setDraggable(newEditable)
    }
  }
)

onMounted(() => {
  initMap()
})

onBeforeUnmount(() => {
  if (mapInstance) {
    mapInstance.remove()
    mapInstance = null
    markerInstance = null
  }
})
</script>

<style scoped>
.location-picker-container {
  width: 100%;
}

.location-map {
  width: 100%;
  height: 320px;
  border-radius: 8px;
  border: 1px solid #dcdfe4;
  position: relative;
  overflow: hidden;
}

.map-disabled {
  pointer-events: auto;
}
</style>
