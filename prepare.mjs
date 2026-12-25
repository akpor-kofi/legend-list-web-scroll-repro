import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

// Copy only the published bridge module, leaving the package intact.
const source = readFileSync('node_modules/@legendapp/list/reanimated.mjs', 'utf8');
const needle = 'ScrollComponent, { ...props, ref: combinedRef }';
assert.equal(source.split(needle).length, 2);
writeFileSync('patched.web.js', "import { Platform } from 'react-native';\n" +
  source.replace(needle, 'ScrollComponent, { ...props, ref: combinedRef, scrollEventThrottle: Platform.OS === "web" && !renderScrollComponent ? 1 : props.scrollEventThrottle }'));
