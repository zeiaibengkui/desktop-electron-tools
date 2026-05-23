import 'bootstrap/dist/css/bootstrap.css'
import 'virtual:uno.css'
import { createApp } from 'vue'
import App from './App.vue'
import { createBootstrap } from 'bootstrap-vue-next'

/* FontAwesome */
import { library } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
  faGear,
  faCircleInfo,
  faTh,
  faMountain,
  faDownload,
  faDesktop
} from '@fortawesome/free-solid-svg-icons'

library.add(faGear, faCircleInfo, faTh, faMountain, faDownload, faDesktop)

const app = createApp(App)
app.use(createBootstrap())
app.component('font-awesome-icon', FontAwesomeIcon)
app.mount('#app')
