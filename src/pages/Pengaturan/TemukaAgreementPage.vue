<template>
  <section class="settings-tab-page temuka-settings-tab" data-ui="temuka-agreement">
    <div class="page-heading settings-section-heading">
      <h2 class="page-title">Integrasi Temuka</h2>
      <p class="page-subtitle">
        Kelola izin publikasi menu dan informasi warung ke platform pencarian Temuka.
      </p>
    </div>

    <q-banner v-if="loadError" rounded class="q-mb-lg bg-red-1 text-negative">
      {{ loadError }}
      <template #action>
        <q-btn flat dense no-caps label="Coba lagi" color="negative" @click="loadAgreement" />
      </template>
    </q-banner>

    <q-card flat bordered class="panel-card temuka-card" :aria-busy="loading">
      <q-inner-loading :showing="loading">
        <q-spinner color="primary" size="36px" />
      </q-inner-loading>

      <!-- Status Header -->
      <q-card-section class="temuka-status-header">
        <div class="row items-center justify-between q-gutter-sm">
          <div class="row items-center q-gutter-md">
            <q-avatar size="52px" color="primary" text-color="white" icon="hub" />
            <div>
              <div class="text-h6 text-weight-bold">Status Publikasi Temuka</div>
              <div class="text-caption text-grey-7">
                Persetujuan pemilik warung untuk katalog pencarian Temuka
              </div>
            </div>
          </div>
          <div>
            <q-badge
              v-if="agreement.status === 'aktif'"
              color="positive"
              class="q-px-sm q-py-xs text-weight-bold text-caption"
            >
              <q-icon name="check_circle" size="14px" class="q-mr-xs" />
              Aktif (Disetujui)
            </q-badge>
            <q-badge
              v-else-if="agreement.status === 'kebijakan_usang'"
              color="warning"
              text-color="dark"
              class="q-px-sm q-py-xs text-weight-bold text-caption"
            >
              <q-icon name="warning" size="14px" class="q-mr-xs" />
              Kebijakan Diperbarui (Perlu Persetujuan Ulang)
            </q-badge>
            <q-badge
              v-else-if="agreement.status === 'sudah_dicabut'"
              color="negative"
              class="q-px-sm q-py-xs text-weight-bold text-caption"
            >
              <q-icon name="cancel" size="14px" class="q-mr-xs" />
              Persetujuan Dicabut
            </q-badge>
            <q-badge v-else color="grey-7" class="q-px-sm q-py-xs text-weight-bold text-caption">
              <q-icon name="radio_button_unchecked" size="14px" class="q-mr-xs" />
              Belum Disetujui
            </q-badge>
          </div>
        </div>
      </q-card-section>

      <q-separator />

      <!-- Metadata Info Grid -->
      <q-card-section>
        <div class="temuka-meta-grid">
          <div class="temuka-meta">
            <span>Status Publikasi</span>
            <strong :class="agreement.publikasi_temuka ? 'text-positive' : 'text-grey-8'">
              {{ agreement.publikasi_temuka ? 'Dipublikasikan' : 'Tidak Dipublikasikan' }}
            </strong>
          </div>
          <div class="temuka-meta">
            <span>Versi Kebijakan Aktif</span>
            <strong>{{ agreement.policy_version || '—' }}</strong>
          </div>
          <div class="temuka-meta">
            <span>Versi Disetujui</span>
            <strong>{{ agreement.temuka_policy_version || '—' }}</strong>
          </div>
          <div class="temuka-meta">
            <span>Waktu Persetujuan</span>
            <strong>{{ formatTimestamp(agreement.persetujuan_temuka_pada) }}</strong>
          </div>
          <div class="temuka-meta">
            <span>Waktu Pencabutan</span>
            <strong>{{ formatTimestamp(agreement.pencabutan_temuka_pada) }}</strong>
          </div>
        </div>
      </q-card-section>

      <q-separator />

      <!-- Ketentuan & Penjelasan Integrasi -->
      <q-card-section>
        <div class="text-subtitle1 text-weight-bold q-mb-sm">Ketentuan & Alur Integrasi Temuka</div>
        <div class="temuka-info-list">
          <div class="temuka-info-item">
            <q-icon name="travel_explore" color="primary" size="22px" class="q-mt-xs" />
            <div>
              <div class="text-weight-bold text-body2">Tujuan Integrasi</div>
              <div class="text-body2 text-grey-8">
                Menghubungkan katalog menu warung ke platform pencarian Temuka agar pelanggan di
                sekitar lokasi warung dapat menemukan hidangan dan minuman yang Anda tawarkan secara
                langsung.
              </div>
            </div>
          </div>

          <div class="temuka-info-item">
            <q-icon name="dataset" color="primary" size="22px" class="q-mt-xs" />
            <div>
              <div class="text-weight-bold text-body2">Data yang Digunakan</div>
              <div class="text-body2 text-grey-8">
                Nama warung, alamat dan koordinat lokasi warung, nama menu, harga, kategori menu,
                dan status ketersediaan item menu. Data keuangan, laporan transaksi kasir, dan data
                pribadi pelanggan tidak dibagikan ke Temuka.
              </div>
            </div>
          </div>

          <div class="temuka-info-item">
            <q-icon name="storefront" color="primary" size="22px" class="q-mt-xs" />
            <div>
              <div class="text-weight-bold text-body2">Penampilan Data pada Temuka</div>
              <div class="text-body2 text-grey-8">
                Menu ditampilkan sebagai kartu pencarian publik di aplikasi Temuka beserta estimasi
                jarak, lokasi warung, dan tautan atau kontak pemesanan langsung ke warung Anda.
              </div>
            </div>
          </div>

          <div class="temuka-info-item">
            <q-icon name="verified_user" color="primary" size="22px" class="q-mt-xs" />
            <div>
              <div class="text-weight-bold text-body2">Tanggung Jawab Pemilik Warung</div>
              <div class="text-body2 text-grey-8">
                Pemilik warung bertanggung jawab penuh atas kebenaran menu, kepatuhan harga yang
                ditampilkan, ketersediaan hidangan, serta kelayakan dan kebersihan makanan/minuman
                yang disediakan.
              </div>
            </div>
          </div>

          <div class="temuka-info-item">
            <q-icon name="lock_open" color="primary" size="22px" class="q-mt-xs" />
            <div>
              <div class="text-weight-bold text-body2">Hak Pencabutan Sewaktu-waktu</div>
              <div class="text-body2 text-grey-8">
                Pemilik berhak mencabut persetujuan publikasi kapan saja secara mandiri melalui
                halaman ini tanpa dikenakan biaya atau penalti apa pun.
              </div>
            </div>
          </div>

          <div class="temuka-info-item">
            <q-icon name="sync_disabled" color="primary" size="22px" class="q-mt-xs" />
            <div>
              <div class="text-weight-bold text-body2">Dampak Pencabutan Persetujuan</div>
              <div class="text-body2 text-grey-8">
                Setelah dicabut, seluruh menu warung Anda seketika tidak akan lagi muncul dalam
                hasil pencarian Temuka. Aplikasi POS dan operasional kasir harian di Larissama tetap
                berfungsi normal.
              </div>
            </div>
          </div>
        </div>
      </q-card-section>

      <q-separator />

      <!-- Action Section -->
      <q-card-section class="temuka-action-section">
        <!-- Notice if non-owner -->
        <div v-if="!canManage" class="text-body2 text-grey-7 italic">
          <q-icon name="info" size="18px" class="q-mr-xs" />
          Hanya Pemilik Warung (Owner) yang berwenang memberikan atau mencabut persetujuan integrasi
          Temuka.
        </div>

        <!-- If Active: Revoke Button -->
        <template v-else-if="agreement.status === 'aktif'">
          <div
            class="bg-green-1 text-positive q-pa-md rounded-borders q-mb-md row items-center justify-between"
          >
            <div class="row items-center q-gutter-sm">
              <q-icon name="check_circle" size="24px" />
              <div class="text-body2">
                Katalog menu warung Anda saat ini aktif dipublikasikan ke Temuka sesuai kebijakan
                <strong>{{ agreement.temuka_policy_version }}</strong
                >.
              </div>
            </div>
          </div>

          <div class="row justify-end">
            <q-btn
              outline
              no-caps
              color="negative"
              icon="do_not_disturb_on"
              label="Cabut Persetujuan Publikasi"
              :loading="revoking"
              @click="confirmRevokeOpen = true"
            />
          </div>
        </template>

        <!-- If Inactive or Outdated Policy: Agreement Form -->
        <template v-else>
          <div
            v-if="agreement.status === 'kebijakan_usang'"
            class="bg-amber-1 text-orange-9 q-pa-md rounded-borders q-mb-md row items-center q-gutter-sm"
          >
            <q-icon name="warning" size="24px" />
            <div class="text-body2">
              Kebijakan publikasi Temuka telah diperbarui ke versi
              <strong>{{ agreement.policy_version }}</strong> (versi disetujui sebelumnya:
              <strong>{{ agreement.temuka_policy_version || '—' }}</strong
              >). Berikan persetujuan ulang agar warung kembali tampil di Temuka.
            </div>
          </div>

          <div class="q-gutter-y-md">
            <q-checkbox
              v-model="agreed"
              color="primary"
              data-ui="agree-checkbox"
              class="temuka-agreement-checkbox"
            >
              <span class="text-body2">
                Saya menyatakan bahwa saya adalah pemilik sah warung ini, telah membaca, memahami,
                dan menyetujui seluruh ketentuan publikasi data katalog warung ke platform Temuka
                (Kebijakan {{ agreement.policy_version || 'v1.0' }}).
              </span>
            </q-checkbox>

            <div class="row justify-end q-gutter-sm">
              <q-btn
                v-if="agreement.publikasi_temuka || agreement.status === 'kebijakan_usang'"
                flat
                no-caps
                color="negative"
                icon="do_not_disturb_on"
                label="Cabut Persetujuan"
                :loading="revoking"
                @click="confirmRevokeOpen = true"
              />
              <q-btn
                unelevated
                no-caps
                color="primary"
                icon="verified"
                label="Simpan Persetujuan & Publikasikan"
                :disable="!agreed || saving"
                :loading="saving"
                data-ui="submit-agreement-btn"
                @click="handleGrantAgreement"
              />
            </div>
          </div>
        </template>
      </q-card-section>
    </q-card>

    <!-- Modal Konfirmasi Pencabutan -->
    <q-dialog v-model="confirmRevokeOpen" persistent>
      <q-card class="product-form-dialog">
        <q-card-section class="dialog-header">
          <div class="dialog-header-copy">
            <div class="dialog-eyebrow text-negative">KONFIRMASI PENCABUTAN</div>
            <div class="text-h6 dialog-title">Cabut Publikasi Temuka?</div>
            <div class="dialog-subtitle">
              Katalog menu warung Anda akan segera dihentikan dari pencarian Temuka.
            </div>
          </div>
          <q-btn
            v-close-popup
            class="dialog-header-close"
            flat
            round
            dense
            icon="close"
            aria-label="Tutup"
          />
        </q-card-section>

        <q-card-section class="q-pt-none text-body2 text-grey-8">
          Setelah persetujuan dicabut, calon pelanggan tidak dapat lagi menemukan menu warung Anda
          di aplikasi Temuka. Anda dapat mengaktifkannya kembali sewaktu-waktu dengan menyetujui
          kebijakan baru.
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn v-close-popup flat no-caps label="Batal" :disable="revoking" />
          <q-btn
            unelevated
            no-caps
            color="negative"
            label="Ya, Cabut Persetujuan"
            :loading="revoking"
            @click="handleRevokeAgreement"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useQuasar } from 'quasar'
import { authSession } from '@/stores/auth-session.js'
import { displayApiError, larisamaApi } from '@/services/larisama-api.js'

const $q = useQuasar()

const loading = ref(false)
const saving = ref(false)
const revoking = ref(false)
const loadError = ref('')
const agreed = ref(false)
const confirmRevokeOpen = ref(false)

const agreement = reactive({
  policy_version: 'v1.0',
  publikasi_temuka: false,
  temuka_policy_version: null,
  persetujuan_temuka_pada: null,
  pencabutan_temuka_pada: null,
  status: 'belum_disetujui',
  can_manage: false,
})

const canManage = computed(() => {
  return authSession.user?.role === 'owner' && Boolean(agreement.can_manage)
})

function formatTimestamp(value) {
  if (!value) return '—'
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  } catch {
    return value
  }
}

function updateState(data) {
  if (!data) return
  agreement.policy_version = data.policy_version || 'v1.0'
  agreement.publikasi_temuka = Boolean(data.publikasi_temuka)
  agreement.temuka_policy_version = data.temuka_policy_version || null
  agreement.persetujuan_temuka_pada = data.persetujuan_temuka_pada || null
  agreement.pencabutan_temuka_pada = data.pencabutan_temuka_pada || null
  agreement.status = data.status || 'belum_disetujui'
  agreement.can_manage = Boolean(data.can_manage)
}

async function loadAgreement() {
  loading.value = true
  loadError.value = ''
  try {
    const data = await larisamaApi.getWarungTemukaAgreement()
    updateState(data)
  } catch (error) {
    loadError.value = displayApiError(error)
  } finally {
    loading.value = false
  }
}

async function handleGrantAgreement() {
  if (!agreed.value) return
  saving.value = true
  try {
    const response = await larisamaApi.grantWarungTemukaAgreement({ setuju: true })
    if (response?.data) {
      updateState(response.data)
    }
    agreed.value = false
    $q.notify({
      type: 'positive',
      message: response?.message || 'Persetujuan publikasi Temuka berhasil disimpan.',
    })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: displayApiError(error),
    })
  } finally {
    saving.value = false
  }
}

async function handleRevokeAgreement() {
  revoking.value = true
  try {
    const response = await larisamaApi.revokeWarungTemukaAgreement()
    if (response?.data) {
      updateState(response.data)
    } else {
      await loadAgreement()
    }
    confirmRevokeOpen.value = false
    agreed.value = false
    $q.notify({
      type: 'positive',
      message: response?.message || 'Persetujuan publikasi Temuka berhasil dicabut.',
    })
  } catch (error) {
    $q.notify({
      type: 'negative',
      message: displayApiError(error),
    })
  } finally {
    revoking.value = false
  }
}

onMounted(loadAgreement)
</script>

<style scoped>
.temuka-card {
  max-width: 900px;
  border-radius: 14px;
}

.temuka-status-header {
  padding: 20px 24px;
}

.temuka-meta-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 12px;
}

.temuka-meta {
  display: grid;
  gap: 4px;
  min-width: 0;
  padding: 12px;
  border-radius: 10px;
  background: #f4f7f5;
}

.temuka-meta span {
  color: #6a7770;
  font-size: 12px;
}

.temuka-meta strong {
  overflow-wrap: anywhere;
  font-size: 14px;
}

.temuka-info-list {
  display: grid;
  gap: 16px;
}

.temuka-info-item {
  display: grid;
  grid-template-columns: 28px 1fr;
  column-gap: 12px;
  align-items: start;
}

.temuka-action-section {
  padding: 20px 24px;
  background-color: #fafbfc;
}

.temuka-agreement-checkbox {
  align-items: flex-start;
}

.product-form-dialog {
  width: min(100%, 480px);
  border-radius: 12px;
}

.dialog-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 20px 24px 12px;
}

.dialog-header-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dialog-eyebrow {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.dialog-title {
  font-size: 18px;
  font-weight: 700;
}

.dialog-subtitle {
  font-size: 13px;
  color: #617169;
}
</style>
