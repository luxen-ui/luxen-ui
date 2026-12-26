<script setup>
// The sign-in screen on its own page, `/showcase/sign-in/demo`: the whole
// window, no docs around it.
import SignIn from './SignIn.vue';
</script>

<template>
  <div class="vp-raw h-dvh">
    <!-- The elements complete their own markup: they start in the browser. -->
    <ClientOnly>
      <SignIn />
    </ClientOnly>
  </div>
</template>
