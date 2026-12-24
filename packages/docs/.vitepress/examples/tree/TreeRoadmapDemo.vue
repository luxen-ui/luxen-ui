<template>
  <div class="vp-raw component-wrapper flex-col items-stretch bg-surface-sunken px-4 py-5">
    <l-tree
      aria-label="Project roadmap"
      class="mx-auto w-full max-w-180 [--indent-size:1.5rem] [--row-height:2rem]"
      selection="none"
    >
      <l-tree-item expanded>
        <l-icon
          slot="prefix"
          name="lucide:compass"
          class="text-lg text-blue-500"
        ></l-icon>

        <span class="font-semibold">Phase 1 — Discovery</span>

        <p
          slot="content"
          class="m-0 pt-1 pb-2 text-sm leading-[1.55] text-secondary"
        >
          Map stakeholders, constraints, and success criteria before any design work begins.
        </p>

        <l-tree-item>
          <l-icon
            slot="prefix"
            name="lucide:square-check-big"
            class="text-base text-secondary"
          ></l-icon>
          <span>Stakeholder interviews</span>
          <p
            slot="content"
            class="m-0 pt-1 pb-2 text-xs leading-[1.55] text-secondary"
          >
            Schedule 30-min calls with each domain owner. Capture pain points and existing
            workflows.
          </p>
        </l-tree-item>

        <l-tree-item>
          <l-icon
            slot="prefix"
            name="lucide:square-check-big"
            class="text-base text-secondary"
          ></l-icon>
          <span>Existing system audit</span>
          <p
            slot="content"
            class="m-0 pt-1 pb-2 text-xs leading-[1.55] text-secondary"
          >
            Inventory the current stack. Note hard dependencies and pieces that block any migration.
          </p>
        </l-tree-item>
      </l-tree-item>

      <l-tree-item>
        <l-icon
          slot="prefix"
          name="lucide:pencil-ruler"
          class="text-lg text-yellow-600"
        ></l-icon>

        <span class="font-semibold">Phase 2 — Design</span>

        <p
          slot="content"
          class="m-0 pt-1 pb-2 text-sm leading-[1.55] text-secondary"
        >
          Turn discovery insights into wireframes, a component inventory, and design tokens.
        </p>

        <l-tree-item>
          <l-icon
            slot="prefix"
            name="lucide:square"
            class="text-base text-secondary"
          ></l-icon>
          <span>Low-fidelity wireframes</span>
        </l-tree-item>

        <l-tree-item>
          <l-icon
            slot="prefix"
            name="lucide:square"
            class="text-base text-secondary"
          ></l-icon>
          <span>Design tokens</span>
        </l-tree-item>
      </l-tree-item>

      <l-tree-item>
        <l-icon
          slot="prefix"
          name="lucide:hammer"
          class="text-lg text-green-600"
        ></l-icon>

        <span class="font-semibold">Phase 3 — Implementation</span>

        <p
          slot="content"
          class="m-0 pt-1 pb-2 text-sm leading-[1.55] text-secondary"
        >
          Ship in two-week increments behind feature flags. Each increment is independently
          shippable.
        </p>
      </l-tree-item>
    </l-tree>
  </div>
</template>
