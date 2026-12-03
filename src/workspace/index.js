import * as disk from './disk.js';
import * as browser from './browser.js';

export const hosted = import.meta.env.MODE === 'hosted';
export const workspace = hosted ? browser : disk;
