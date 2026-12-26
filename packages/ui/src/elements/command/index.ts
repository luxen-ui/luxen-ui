import { define } from '../../define.js';
import { watchLastInput } from '../../shared/last-input.js';
import { Command } from './command.js';
export * from './command.js';
define('command', Command);
watchLastInput();
