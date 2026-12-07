<script setup lang="ts">
import FooterSection from '~/common/ui/FooterSection.vue'
import JivoChatButton from '~/common/ui/JivoChatButton.vue'
import { NavigationMenu } from '~/common/ui/menu'
import AuthModal from '~/modules/auth/components/AuthModal.vue'
</script>

<template>
  <NuxtLoadingIndicator color="#ef6e07" />
  <UApp>
    <NavigationMenu />
    <AuthModal />
    <UMain>
      <slot />
    </UMain>
    <FooterSection />
  </UApp>
  <ClientOnly>
    <JivoChatButton />
  </ClientOnly>
</template>
