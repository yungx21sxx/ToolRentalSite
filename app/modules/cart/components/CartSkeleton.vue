<template>
  <div class="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
    <div class="space-y-4">
      <div
        v-for="index in 3"
        :key="index"
        class="rounded-3xl border border-default bg-default p-5 shadow-sm"
      >
        <div class="animate-pulse space-y-4">
          <div class="h-28 rounded-2xl bg-elevated/50" />
          <div class="h-5 w-2/3 rounded-xl bg-elevated/60" />
          <div class="h-4 w-1/2 rounded-xl bg-elevated/50" />
        </div>
      </div>
    </div>

    <div class="rounded-3xl border border-default bg-default p-5 shadow-sm">
      <div class="animate-pulse space-y-4">
        <div class="h-7 w-1/2 rounded-xl bg-elevated/60" />
        <div class="h-5 rounded-xl bg-elevated/50" />
        <div class="h-5 rounded-xl bg-elevated/50" />
        <div class="h-12 rounded-2xl bg-elevated/60" />
      </div>
    </div>
  </div>
</template>
