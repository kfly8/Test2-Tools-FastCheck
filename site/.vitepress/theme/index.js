import DefaultTheme from 'vitepress/theme';
import { defineAsyncComponent } from 'vue';
import PerlExample from './components/PerlExample.vue';
import Playground from './components/Playground.vue';
import PlaygroundExample from './components/PlaygroundExample.vue';
import SideBySide from './components/SideBySide.vue';
import './style.css';

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('PerlExample', PerlExample);
    app.component('Playground', Playground);
    app.component('PlaygroundExample', PlaygroundExample);
    app.component('SideBySide', SideBySide);
    // Comes with all the cases of author/parity
    app.component('AllArbitraries', defineAsyncComponent(() => import('./components/AllArbitraries.vue')));
  },
};
