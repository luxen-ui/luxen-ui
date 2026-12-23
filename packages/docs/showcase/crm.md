---
description: 'A live sales CRM built only with Luxen elements and Tailwind: a pipeline board, organizations, a quote editor with live totals and a command palette.'
sidebar: false
aside: false
---

<nav
  aria-label="Breadcrumb"
  class="l-breadcrumb vp-raw mb-4 text-sm"
>
  <ol>
    <li><a href="/showcase/">Showcase</a></li>
    <li>
      <a
        href="/showcase/crm"
        aria-current="page"
      >
        CRM
      </a>
    </li>
  </ol>
</nav>

# CRM

A sales CRM for a company that leases printers and print services. The data is invented and lives in memory: a reload starts over.

Move between the screens from the app's sidebar. Inside the app, press <l-kbd shortcut="Mod+K"></l-kbd> to search or run an action.

<CrmShowcase />

## Built with

- **Pipeline**: [dropdown](/elements/dropdown), [period picker](/elements/period-picker), [segmented control](/elements/segmented-control), [avatar](/elements/avatar).
- **Organizations**: [data table](/elements/data-table), [drawer](/elements/drawer), [tabs](/elements/tabs), [badge](/elements/badge).
- **Quote**: [table](/elements/table), [select](/elements/select), [prose editor](/elements/prose-editor), [dialog](/elements/dialog).
- **Everywhere**: [command](/elements/command), [button](/elements/button), [input](/elements/input), [toast](/elements/toast).

## Source

Vue single-file components, as a Nuxt app would write them. The markup is `<l-*>` tags and Tailwind classes.

::: code-group
<<< @/.vitepress/components/crm/CrmApp.vue [CrmApp.vue]
<<< @/.vitepress/components/crm/CrmShell.vue [CrmShell.vue]
<<< @/.vitepress/components/crm/CrmSidebar.vue [CrmSidebar.vue]
<<< @/.vitepress/components/crm/CrmPipeline.vue [CrmPipeline.vue]
<<< @/.vitepress/components/crm/CrmOrganizations.vue [CrmOrganizations.vue]
<<< @/.vitepress/components/crm/CrmOrgPreview.vue [CrmOrgPreview.vue]
<<< @/.vitepress/components/crm/CrmOrganization.vue [CrmOrganization.vue]
<<< @/.vitepress/components/crm/CrmQuote.vue [CrmQuote.vue]
<<< @/.vitepress/components/crm/CrmCommandPalette.vue [CrmCommandPalette.vue]
<<< @/.vitepress/components/crm/CrmDealDialog.vue [CrmDealDialog.vue]
<<< @/.vitepress/components/crm/store.js [store.js]
<<< @/.vitepress/components/crm/data.js [data.js]
:::
