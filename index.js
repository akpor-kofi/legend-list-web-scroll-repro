import React from 'react';
import { registerRootComponent } from 'expo';
import { Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { AnimatedLegendList } from '@legendapp/list/reanimated';
import { LegendList } from '@legendapp/list/react-native';
import { AnimatedLegendList as Patched } from './patched.web';

const rows = Array.from({ length: 1000 }, (_, i) => String(i + 1));
const modes = {
  default: [AnimatedLegendList, {}],
  explicit: [AnimatedLegendList, { scrollEventThrottle: 16 }],
  custom: [AnimatedLegendList, {
    scrollEventThrottle: 16,
    renderScrollComponent: props => <Animated.ScrollView {...props} scrollEventThrottle={1} />,
  }],
  plain: [LegendList, { scrollEventThrottle: 16 }],
  patched: [Patched, { scrollEventThrottle: 16 }],
  throttled: [Patched, { scrollEventThrottle: 100 }],
};
const mode = new URLSearchParams(location.search).get('mode') || 'default';
const [List, props] = modes[mode];
const events = window.events = { browser: [], list: [] };
function record(key, offset) {
  events[key].push(offset);
  const counter = document.getElementById(key);
  if (counter) counter.textContent = key + ' ' + events[key].length + ' · ' + Math.round(offset) + ' px';
}
document.addEventListener('scroll', event => {
  if (event.target instanceof HTMLElement) record('browser', event.target.scrollTop);
}, { capture: true, passive: true });

function App() {
  return (
    <main style={{ maxWidth: 560, margin: 'auto', display: 'flex', flexDirection: 'column', height: '100dvh', font: '15px system-ui' }}>
      <header style={{ padding: 14 }}>
        <label>Scroll path <select value={mode} onChange={e => location.search = '?mode=' + e.target.value}>
          {Object.keys(modes).map(key => <option key={key}>{key}</option>)}
        </select></label>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontVariantNumeric: 'tabular-nums', marginTop: 12 }}>
          <output id="browser">browser 0</output>
          <output id="list">list 0</output>
        </div>
      </header>
      <View style={{ flex: 1 }}>
        <List
          {...props}
          data={rows}
          keyExtractor={item => item}
          getFixedItemSize={() => 75}
          estimatedItemSize={75}
          drawDistance={450}
          recycleItems
          onScroll={event => record('list', event.nativeEvent.contentOffset.y)}
          renderItem={({ item }) => (
            <View style={{ height: 75, justifyContent: 'center', paddingLeft: 16, backgroundColor: '#edf5f2', borderBottomWidth: 1, borderColor: '#ceddd8' }}>
              <Text>Row {item}</Text>
            </View>
          )}
        />
      </View>
    </main>
  );
}
registerRootComponent(App);
