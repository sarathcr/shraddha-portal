<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { AppAlert, AppButton, AppToast, PageLayout } from '@/shared/components'
import { useProfile } from '../composables/useProfile'
import { useProfileActions } from '../composables/useProfileActions'
import ChangePasswordDialog from '../components/ChangePasswordDialog.vue'
import EditProfileDialog from '../components/EditProfileDialog.vue'
import PersonalInfoCard from '../components/PersonalInfoCard.vue'
import ProfileSkeleton from '../components/ProfileSkeleton.vue'
import ProfileSummaryCard from '../components/ProfileSummaryCard.vue'
import SecurityCard from '../components/SecurityCard.vue'

const profileState = useProfile()
const {
  profile,
  displayRoles,
  loadStatus,
  isEditProfileOpen,
  isChangePasswordOpen,
  fetchProfile,
  getParsedDOB,
  getParsedJoinedDate,
} = profileState
const { uploadAvatar, saveProfile, savePassword } = useProfileActions(profileState)

const isReady = computed(() => loadStatus.value === 'ready')

onMounted(() => {
  void fetchProfile()
})
</script>

<template>
  <PageLayout title="My Profile">
    <template v-if="isReady" #actions>
      <AppButton label="Edit Profile" icon="pi pi-user-edit" @click="isEditProfileOpen = true" />
    </template>

    <AppToast position="top-right" />

    <div v-if="isReady" class="flex flex-col gap-shr-2xl">
      <ProfileSummaryCard :profile="profile" :roles="displayRoles" @avatar-select="uploadAvatar" />
      <div class="grid grid-cols-1 items-start gap-shr-2xl lg:grid-cols-3">
        <PersonalInfoCard class="lg:col-span-2" :profile="profile" />
        <SecurityCard @update-password="isChangePasswordOpen = true" />
      </div>
    </div>

    <AppAlert
      v-else-if="loadStatus === 'error'"
      tone="error"
      title="Unable to load your profile"
      message="Check your connection and try again."
    >
      <template #actions>
        <AppButton label="Retry" variant="secondary" size="small" @click="fetchProfile(true)" />
      </template>
    </AppAlert>

    <ProfileSkeleton v-else />

    <EditProfileDialog
      v-model:visible="isEditProfileOpen"
      :initialData="{
        name: profile.name,
        phone: profile.phone,
        dob: getParsedDOB(),
        joinedDate: getParsedJoinedDate(),
      }"
      @submit="saveProfile"
    />
    <ChangePasswordDialog v-model:visible="isChangePasswordOpen" @submit="savePassword" />
  </PageLayout>
</template>
