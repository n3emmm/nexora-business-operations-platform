import {defineConfig} from '@playwright/test'
export default defineConfig({
 testDir:'./e2e',timeout:90000,workers:1,retries:0,reporter:'list',outputDir:'.test-artifacts',
 use:{browserName:'chromium',channel:process.env.CI?undefined:'chrome',headless:true,
 launchOptions:{chromiumSandbox:!process.env.CI},viewport:{width:1440,height:950},actionTimeout:6000,trace:'off',screenshot:'off'}
})
