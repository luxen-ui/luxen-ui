<template>
  <!-- A section break that runs rail to rail, with a cross where it meets each
       rail (the page frame, from md up). Its negative margins match the
       container's padding in LandingTerminal. -->
  <div
    aria-hidden="true"
    class="relative -mx-5 h-px bg-[var(--ln-line)] md:-mx-8 xl:-mx-14 md:before:absolute md:before:-top-[9px] md:before:-left-[9px] md:before:w-[18px] md:before:text-center md:before:font-mono md:before:text-[15px] md:before:leading-[18px] md:before:text-[var(--ln-dim)] md:before:content-['+'] md:after:absolute md:after:-top-[9px] md:after:-right-[9px] md:after:w-[18px] md:after:text-center md:after:font-mono md:after:text-[15px] md:after:leading-[18px] md:after:text-[var(--ln-dim)] md:after:content-['+']"
  />
</template>
