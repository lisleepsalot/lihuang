import {defineCliConfig} from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: '91e2aldw',
    dataset: 'production'
  },
  deployment: {
    appId: 'vtoav4hzfx11jha3b2y37ky4', // li-huang-website.sanity.studio, so deploy doesn't ask
    /**
     * Enable auto-updates for studios.
     * Learn more at https://www.sanity.io/docs/studio/latest-version-of-sanity#k47faf43faf56
     */
    autoUpdates: true,
  }
})
