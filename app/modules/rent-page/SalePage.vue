<script lang="ts" setup>
import AdvantagesWidget from '~/modules/rent-page/AdvantagesWidget.vue'
import HeroWidget from '~/modules/rent-page/HeroWidget.vue'
import RulesWidget from '~/modules/rent-page/RulesWidget.vue'
import SaleShelfWidget from '~/modules/rent-page/SaleShelfWidget.vue'
import ShopFaqSection from '~/modules/rent-page/ShopFaqSection.vue'
import ShopSeoText from '~/modules/rent-page/ShopSeoText.vue'
import CategoriesWidget from '~/common/ui/CategoriesWidget.vue'
import ContactsSection from '~/common/ui/ContactsSection.vue'
</script>

<template>
  <HeroWidget />
  <CategoriesWidget />
  <SaleShelfWidget />
  <AdvantagesWidget />
  <RulesWidget />
  <ShopFaqSection />
  <ContactsSection />
</template>
