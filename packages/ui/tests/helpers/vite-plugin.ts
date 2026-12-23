import type { Plugin, UserConfig } from 'vite';

type ConfigHook = (this: unknown, config: UserConfig) => Promise<UserConfig | undefined>;

/** The function behind the plugin's `config` hook, to call as Vite would. */
export function configHook(plugin: Plugin): ConfigHook {
  return (plugin.config as unknown as { handler: ConfigHook }).handler;
}
